"""House mode, return date and evening, owned by the integration (no helpers to create).

Created on demand by the `set_modes` service (settings of the orchestrator card): one
device with a select (mode), a date (return to the typical week) and a switch (evening). The
typical week is read from the orchestrator automation using this select, so it is set in one
place only.
Evening on: the stop hours of the chosen instances are postponed to the hour of the settings
(23:59 by default, up to the next morning); off (by hand, or by itself after this stop): back to
their normal hours, kept in the options meanwhile. After midnight, the day goes on until this
stop: the mode changes only then.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import date
import logging
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.components.automation import EVENT_AUTOMATION_RELOADED, automations_with_blueprint
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.event import async_track_point_in_time, async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from . import house_logic
from .const import (
    DOMAIN,
    EVENT_NIGHT,
    HOUSE_ID,
    ORCHESTRATOR_PATH,
    SMARTHRT_DOMAIN,
    SMARTHRT_UID_STOP_HOUR,
    SMARTHRT_UID_TARGET_HOUR,
)
from .room_link import RoomLinks, blueprint_inputs

_LOGGER = logging.getLogger(__name__)


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    if not hass.data.get(f"{DOMAIN}_websocket"):
        hass.data[f"{DOMAIN}_websocket"] = True
        websocket_api.async_register_command(hass, ws_orchestrators)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/orchestrators"})
@callback
def ws_orchestrators(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Orchestrators and their entities, for the card: any user (only administrators can read
    an automation)."""
    result = []
    for auto in sorted(automations_with_blueprint(hass, ORCHESTRATOR_PATH)):
        inputs = blueprint_inputs(hass, auto)
        state = hass.states.get(auto)
        result.append({
            "entity_id": auto, "name": state.name if state else auto,
            "mode_entity": inputs.get("mode_entity"), "return_date": inputs.get("return_date") or None,
            "week": week_of(inputs),
        })
    connection.send_result(msg["id"], result)


WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")


def week_of(inputs: dict[str, Any]) -> house_logic.Week:
    """Usual mode of each weekday in an orchestrator (first mode, as in the blueprint)."""
    slots = [(inputs.get(f"mode_{i}_name"), inputs.get(f"mode_{i}_days") or []) for i in range(1, 5)]
    return [next((name for name, days in slots if name and day in days), None) for day in WEEKDAYS]


class House:
    """Mode, return date and evening; state kept in the entry options."""

    def __init__(self, hass: HomeAssistant, data: dict[str, Any], persist: Callable[[dict], None]) -> None:
        self.hass = hass
        self.modes: list[str] = list(data["modes"])
        self.mode: str = data["mode"]
        self.back: date | None = dt_util.parse_date(data.get("return_date") or "")
        # True = date computed by the rules (follows a change of the typical week)
        self.auto: bool = data.get("auto", True)
        # Absence modes: until the return date, never in the typical week. None = not sorted yet
        self.away: list[str] | None = data.get("away")
        self.evening_enabled: bool = data.get("evening_enabled", True)
        self.evening_rooms: list[str] = list(data.get("evening", []))  # SmartHRT entry_ids
        self.evening_hours: dict[str, str] = dict(data.get("evening_hours", {}))  # not empty = on
        self.evening_end = dt_util.parse_datetime(data.get("evening_end") or "")
        self.evening_stop: str = data.get("evening_stop") or house_logic.EVENING_STOP
        self._unsub_evening: CALLBACK_TYPE | None = None
        self._evening_lock = asyncio.Lock()
        self._persist = persist
        self._unsubs: list[CALLBACK_TYPE] = []
        self._listeners: list[Callable[[], None]] = []

    # ── Lifecycle ──
    @callback
    def async_start(self) -> None:
        self._unsubs += [
            async_track_time_change(self.hass, self._on_new_day, hour=0, minute=0, second=0),
            self.hass.bus.async_listen(EVENT_AUTOMATION_RELOADED, self._on_week_changed),
            async_at_started(self.hass, self._on_new_day),  # stopped at midnight: catch up
            async_at_started(self.hass, self._on_evening_end),
        ]

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        self._cancel_evening_end()

    @callback
    def add_listener(self, update: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.append(update)
        return lambda: self._listeners.remove(update)

    # ── Typical week ──
    def week(self) -> house_logic.Week:
        """Usual mode of each weekday, from the orchestrator."""
        select = er.async_get(self.hass).async_get_entity_id("select", DOMAIN, f"{DOMAIN}_house_mode")
        for auto in sorted(automations_with_blueprint(self.hass, ORCHESTRATOR_PATH)):
            inputs = blueprint_inputs(self.hass, auto)
            if select is None or inputs.get("mode_entity") != select:
                continue
            return week_of(inputs)
        return [None] * 7

    # ── Changes ──
    @callback
    def _set(self, mode: str, back: date | None, auto: bool) -> None:
        if (mode, back, auto) == (self.mode, self.back, self.auto):
            return
        self.mode, self.back, self.auto = mode, back, auto
        self._save()

    @callback
    def _save(self) -> None:
        self._persist({
            "modes": self.modes, "mode": self.mode,
            "return_date": self.back.isoformat() if self.back else None, "auto": self.auto,
            "evening": self.evening_rooms, "evening_hours": self.evening_hours,
            "evening_end": self.evening_end.isoformat() if self.evening_end else None,
            "evening_enabled": self.evening_enabled, "evening_stop": self.evening_stop, "away": self.away,
        })
        for update in list(self._listeners):
            update()

    @callback
    def _on_new_day(self, _now: Any) -> None:
        today = dt_util.now().date()
        if self.in_evening:
            return  # rooms still heated for the evening: called again when it ends
        if self.back is not None and self.back > today:
            return
        mode, back = house_logic.new_day(self.week(), today, self.mode, self.back)
        if mode != self.mode:
            _LOGGER.info("Return date reached: mode %s", mode)
        self._set(mode, back, True)

    @callback
    def _on_week_changed(self, _event: Any) -> None:
        """Typical week possibly changed: refresh a date that nobody chose."""
        today = dt_util.now().date()
        week = self.week()
        if not any(week) or not (self.auto or self.back is None):
            return
        if self.back is None or self.mode == week[today.weekday()]:
            self._set(self.mode, house_logic.chosen(week, today, None, self.mode, None), True)

    @callback
    def choose_mode(self, mode: str) -> None:
        if mode == self.mode:
            return
        back = house_logic.chosen(self.week(), dt_util.now().date(), self.mode, mode, self.back)
        self._set(mode, back, self.auto or back != self.back)

    @callback
    def choose_date(self, back: date) -> None:
        self._set(self.mode, back, False)

    @callback
    def update_modes(
        self, modes: list[str], mode: str, evening: list[str] | None = None,
        evening_enabled: bool | None = None, away: list[str] | None = None,
    ) -> None:
        self.modes, self.mode = list(modes), mode
        if away is not None:
            self.away = list(away)
        if evening_enabled is not None:
            self.evening_enabled = evening_enabled
        if evening is not None:
            self.evening_rooms = list(evening)
        self._save()

    # ── Evening ──
    @property
    def in_evening(self) -> bool:
        """Evening on, postponed stop still to come."""
        return bool(self.evening_hours and self.evening_end) and dt_util.now() < self.evening_end - house_logic.EVENING_MARGIN

    @property
    def _links(self) -> RoomLinks:
        return self.hass.data[f"{DOMAIN}_room_links"]

    async def _async_set_stop(self, sid: str, hour: str) -> None:
        entity = er.async_get(self.hass).async_get_entity_id(
            "time", SMARTHRT_DOMAIN, f"{sid}_{SMARTHRT_UID_STOP_HOUR}"
        )
        await self.hass.services.async_call(
            "time", "set_value", {"entity_id": entity, "time": hour}, blocking=True
        )

    async def async_evening_on(self) -> None:
        async with self._evening_lock:
            if self.evening_hours:
                return
            now, links, until = dt_util.now(), self._links, self.evening_stop
            hours = {}
            for sid in self.evening_rooms if self.evening_enabled else ():
                stop = links.time_of(sid, SMARTHRT_UID_STOP_HOUR)
                target = links.time_of(sid, SMARTHRT_UID_TARGET_HOUR)
                if house_logic.can_postpone(now.strftime("%H:%M:%S"), target, stop, until):
                    hours[sid] = stop
            if not hours:
                raise ServiceValidationError(
                    translation_domain=DOMAIN, translation_key="no_evening"
                )
            self.evening_end = house_logic.evening_end(now, until)
            self.evening_hours = hours
            self._save()  # normal hours kept before being replaced
            self._plan_evening_end()
            for sid in hours:
                await self._async_set_stop(sid, until)

    @property
    def _postponed(self) -> str:
        """Stop hour applied by the evening in progress."""
        end = self.evening_end
        return (dt_util.as_local(end) - house_logic.EVENING_MARGIN).strftime("%H:%M:%S") if end else self.evening_stop

    async def async_set_evening_stop(self, until: str) -> None:
        """Other hour chosen in the settings: the evening in progress follows it."""
        async with self._evening_lock:
            old, now, links = self._postponed, dt_util.now(), self._links
            self.evening_stop = until
            rooms = [sid for sid in self.evening_hours if links.time_of(sid, SMARTHRT_UID_STOP_HOUR) == old]
            if old != until and rooms and all(
                house_logic.before_target(now.strftime("%H:%M:%S"), links.time_of(sid, SMARTHRT_UID_TARGET_HOUR), until)
                for sid in rooms
            ):
                self.evening_end = house_logic.evening_end(now, until)
                self._plan_evening_end()
                for sid in rooms:
                    await self._async_set_stop(sid, until)
            self._save()

    async def async_evening_off(self) -> None:
        async with self._evening_lock:
            links, now, until = self._links, dt_util.now().strftime("%H:%M:%S"), self._postponed
            self._cancel_evening_end()
            for sid, hour in self.evening_hours.items():
                if links.time_of(sid, SMARTHRT_UID_STOP_HOUR) != until:
                    continue  # changed by hand meanwhile, or instance removed
                await self._async_set_stop(sid, hour)
                switch = links.smart_switch(sid)
                if switch is None or not house_logic.missed_stop(now, hour, until):
                    continue
                # The normal stop hour is over: same steps as at this hour, now
                if self.hass.states.is_state(switch, "on"):
                    await links.async_command(switch, "stop")
                    await links.async_command(switch, "start_night")
                self.hass.bus.async_fire(EVENT_NIGHT, {"smart_switch": switch})
            self.evening_hours, self.evening_end = {}, None
            self._save()
        self._on_new_day(None)  # held back since midnight

    @callback
    def _cancel_evening_end(self) -> None:
        if self._unsub_evening:
            self._unsub_evening()
            self._unsub_evening = None

    @callback
    def _plan_evening_end(self) -> None:
        self._cancel_evening_end()
        self._unsub_evening = async_track_point_in_time(self.hass, self._on_evening_end, self.evening_end)

    async def _on_evening_end(self, _now: Any) -> None:
        if not self.evening_hours:
            return
        if self.evening_end is None or self.evening_end <= dt_util.now():
            await self.async_evening_off()
        else:  # Home Assistant restarted during the evening
            self._plan_evening_end()


class HouseEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_entity_registry_visible_default = False  # shown by the card and the climate entity

    def __init__(self, house: House, key: str) -> None:
        self.house = house
        self._attr_translation_key = f"house_{key}"
        self._attr_unique_id = f"{DOMAIN}_house_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, HOUSE_ID)}, entry_type=DeviceEntryType.SERVICE,
            manufacturer="SmartHRT Card", model="Orchestrator", translation_key="house",
        )

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.house.add_listener(self.async_write_ha_state))
