"""Fixed-duration recovery: a heater without learning nor temperature (e.g. water heater).

One recovery = one config subentry (heater, target hour, duration, on/off): it heats from
(target hour - duration) to the target hour, without any automation. Its switch is used by
the orchestrator like the smart heating switch of a SmartHRT instance.

- Switch on during the heating period: heats at once. Switch off: heating stops.
- Heater switched off meanwhile (radio, plug, by hand): switched on again, RETRY_DELAYS.
  To stop this heating only, slide "Stop" on the card (the next one takes place as usual);
  to stop them all, switch the recovery off. Not the heater.
- At the target hour the heater is always switched off, even if the recovery is off: a
  heater switched on by hand does not stay on for days.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, time
import logging
from typing import Any

from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.event import (
    async_call_later,
    async_track_point_in_time,
    async_track_state_change_event,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from .const import (
    CONF_DURATION,
    CONF_ENABLED,
    CONF_HEATER,
    CONF_HEATING,
    CONF_SKIP,
    CONF_TARGET_HOUR,
    DOMAIN,
    EVENT_NIGHT,
)
from .fixed_logic import RETRY_DELAYS, next_window

_LOGGER = logging.getLogger(__name__)


class FixedRecovery:
    def __init__(
        self, hass: HomeAssistant, sid: str, name: str, data: dict[str, Any], persist: Callable[[dict], None]
    ) -> None:
        self.hass = hass
        self.sid = sid
        self.name = name
        self.heater: str = data[CONF_HEATER]
        self.target: time = dt_util.parse_time(data[CONF_TARGET_HOUR])
        self.minutes: int = int(data[CONF_DURATION])
        self.enabled: bool = data.get(CONF_ENABLED, True)
        # The heater was switched on here (or has to be stopped): kept across a restart
        self.heating: bool = data.get(CONF_HEATING, False)
        # Heating stopped by the user: its target hour, kept across a restart
        self.skip: datetime | None = dt_util.parse_datetime(data.get(CONF_SKIP) or "")
        self.attempts = 0  # commands sent since the last time the heater was asked to change
        self.fault = False  # the heater does not follow
        self.switch_id: str | None = None  # set by the switch entity
        self._persist = persist
        self._listeners: list[Callable[[], None]] = []
        self._unsubs: list[CALLBACK_TYPE] = []
        self._unsub_time: CALLBACK_TYPE | None = None
        self._unsub_check: CALLBACK_TYPE | None = None
        self.start, self.end = next_window(dt_util.now(), self.target, self.minutes)

    # ── Lifecycle ──
    @callback
    def async_start(self) -> None:
        self._unsubs += [
            async_track_state_change_event(self.hass, [self.heater], self._on_heater),
            async_at_started(self.hass, self._on_time),
        ]

    @callback
    def async_stop(self) -> None:
        for unsub in (*self._unsubs, self._unsub_time, self._unsub_check):
            if unsub:
                unsub()
        self._unsubs.clear()
        self._unsub_time = self._unsub_check = None

    @callback
    def add_listener(self, update: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.append(update)
        return lambda: self._listeners.remove(update)

    @callback
    def _save(self) -> None:
        self._persist({
            CONF_HEATER: self.heater, CONF_TARGET_HOUR: self.target.isoformat(), CONF_DURATION: self.minutes,
            CONF_ENABLED: self.enabled, CONF_HEATING: self.heating,
            CONF_SKIP: self.skip.isoformat() if self.skip else None,
        })
        self._notify()

    @callback
    def _notify(self) -> None:
        for update in list(self._listeners):
            update()

    # ── Changes ──
    @property
    def active(self) -> bool:
        """Now in the heating period, recovery on and not stopped by the user."""
        return self.enabled and self.start <= dt_util.now() < self.end and self.skip != self.end

    async def async_set(
        self, *, enabled: bool | None = None, target: time | None = None, minutes: int | None = None
    ) -> None:
        was = self.active
        if enabled is not None:
            if enabled and not self.enabled:
                self.skip = None  # switched off then on: heats again
            self.enabled = enabled
        if target is not None:
            self.target = target.replace(microsecond=0)
        if minutes is not None:
            self.minutes = minutes
        self._schedule()
        self._save()
        if self.active != was:
            await self._async_apply()

    async def async_stop_heater(self) -> None:
        """Heater off now, even if it was switched on by hand (departure). While heating, the
        recovery has to be switched off instead."""
        if not self.active and self._state() == STATE_ON:
            self.heating = True
            await self._async_apply()

    async def async_stop_recovery(self) -> None:
        """Stop the heating running now; the next one takes place as usual."""
        if self.active:
            self.skip = self.end
            self._save()
            await self._async_apply()

    def next_day(self) -> str:
        """Day (YYYY-MM-DD) of the next target hour: the day this recovery works for."""
        return next_window(dt_util.now(), self.target, self.minutes)[1].strftime("%Y-%m-%d")

    # ── Time ──
    @callback
    def _schedule(self) -> None:
        if self._unsub_time:
            self._unsub_time()
        now = dt_util.now()
        self.start, self.end = next_window(now, self.target, self.minutes)
        point = self.start if now < self.start else self.end
        self._unsub_time = async_track_point_in_time(
            self.hass, self._on_time if now < self.start else self._on_target, point
        )

    async def _on_time(self, _now: Any) -> None:
        """Start of the heating period, or Home Assistant started."""
        self._schedule()
        await self._async_apply()

    async def _on_target(self, _now: datetime) -> None:
        self._schedule()
        self.heating = self.heating or self._state() == STATE_ON
        await self._async_apply()
        if self.switch_id:  # the orchestrator decides for the day of the next target hour
            self.hass.bus.async_fire(EVENT_NIGHT, {"smart_switch": self.switch_id})

    # ── Heater ──
    def _state(self) -> str | None:
        state = self.hass.states.get(self.heater)
        return state.state if state else None

    async def _async_apply(self) -> None:
        """The wanted state changed: ask the heater, then check it."""
        self.attempts, self.fault = 0, False
        if self.active and not self.heating:
            self.heating = True
            self._save()
        await self._async_check()

    async def _async_check(self, _now: Any = None) -> None:
        if self._unsub_check:
            self._unsub_check()
            self._unsub_check = None
        wanted = STATE_ON if self.active else STATE_OFF
        state = self._state()
        if not self.heating:
            self._notify()
            return
        if state == wanted:
            self.fault = False
            if wanted == STATE_OFF:  # done: the heater is left alone until the next period
                self.heating = False
                self._save()
            self._notify()
            return
        if state not in (STATE_ON, STATE_OFF):
            self._notify()  # unavailable: checked when it comes back
            return
        if self.attempts > len(RETRY_DELAYS) and not self.fault:
            self.fault = True
            _LOGGER.warning("%s: %s stays %s after %s attempts", self.name, self.heater, state, self.attempts)
        self.attempts += 1
        if self.attempts > 1:
            _LOGGER.info("%s: %s is %s, attempt %s", self.name, self.heater, state, self.attempts)
        self._check_later()
        try:
            await self.hass.services.async_call(
                "homeassistant", f"turn_{wanted}", {"entity_id": self.heater}, blocking=True
            )
        except HomeAssistantError as err:
            _LOGGER.warning("%s: %s not switched %s: %s", self.name, self.heater, wanted, err)
        self._notify()

    @callback
    def _check_later(self) -> None:
        if self._unsub_check:
            self._unsub_check()
        delay = RETRY_DELAYS[min(max(self.attempts, 1), len(RETRY_DELAYS)) - 1]
        self._unsub_check = async_call_later(self.hass, delay, self._async_check)

    @callback
    def _on_heater(self, event: Event[EventStateChangedData]) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if not self.heating or new is None or new.state not in (STATE_ON, STATE_OFF):
            return
        if old is not None and old.state == new.state:
            return
        if (new.state == STATE_ON) == self.active:
            self.hass.async_create_task(self._async_check())  # as asked
        elif self._unsub_check is None:
            self._check_later()


class FixedEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_entity_registry_visible_default = False  # shown by the card and the climate entity

    def __init__(self, recovery: FixedRecovery, key: str) -> None:
        self.recovery = recovery
        self._attr_translation_key = f"fixed_{key}"
        self._attr_unique_id = f"{DOMAIN}_{recovery.sid}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, recovery.sid)}, entry_type=DeviceEntryType.SERVICE,
            manufacturer="SmartHRT Card", model="Fixed-duration recovery", name=recovery.name,
        )

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.recovery.add_listener(self.async_write_ha_state))
