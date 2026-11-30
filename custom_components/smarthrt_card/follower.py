"""Alarm follower: keeps one SmartHRT instance's target hour on a phone's next alarm.

One AlarmFollower per SmartHRT config entry. It owns the runtime state (enabled,
alarm source) that the switch / select entities expose and restore.

Re-evaluation happens:
- when the chosen next_alarm sensor changes (e.g. the alarm for tomorrow is edited);
- one minute after the target hour is reached, i.e. after each recovery cycle: the
  phone has then published its following alarm (e.g. Monday's alarm on Sunday);
- when the follower is enabled, the source changes, or Home Assistant has started.

Writes go through the public ``time.set_value`` service of SmartHRT, so SmartHRT keeps
full control of its own recalculation and triggers.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import datetime
import logging
from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_point_in_time, async_track_state_change_event
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from .alarm_logic import compute_target_time, is_calendar_reminder, next_occurrence, parse_time
from .const import (
    RECHECK_AFTER_TARGET,
    SMARTHRT_BUSY_STATES,
    SMARTHRT_DOMAIN,
    SMARTHRT_UID_MACHINE_STATE,
    SMARTHRT_UID_TARGET_HOUR,
    SOURCE_NONE,
)

_LOGGER = logging.getLogger(__name__)


class AlarmFollower:
    """Target hour follows the next alarm of one phone, for one SmartHRT instance."""

    def __init__(
        self,
        hass: HomeAssistant,
        smarthrt_entry_id: str,
        name: str,
        enabled: bool,
        source: str | None,
        persist: Callable[[AlarmFollower], None],
    ) -> None:
        self.hass = hass
        self.smarthrt_entry_id = smarthrt_entry_id
        self.name = name
        self.enabled = enabled
        self.source: str | None = source
        self._persist = persist  # saves enabled/source in the config entry options
        self.status: dict[str, Any] = {}
        self._lock = asyncio.Lock()
        self._started = False
        self._unsubs: list[CALLBACK_TYPE] = []
        self._unsub_source: CALLBACK_TYPE | None = None
        self._unsub_timer: CALLBACK_TYPE | None = None
        self._listeners: list[Callable[[], None]] = []

    # ── Entity plumbing ──────────────────────────────────────────────────
    @callback
    def add_listener(self, update_cb: Callable[[], None]) -> CALLBACK_TYPE:
        """Register an entity refresh callback; returns its remover."""
        self._listeners.append(update_cb)
        return lambda: self._listeners.remove(update_cb)

    @callback
    def _notify(self) -> None:
        for update_cb in list(self._listeners):
            update_cb()

    def _resolve(self, domain: str, uid_suffix: str) -> str | None:
        return er.async_get(self.hass).async_get_entity_id(
            domain, SMARTHRT_DOMAIN, f"{self.smarthrt_entry_id}_{uid_suffix}"
        )

    @property
    def target_entity_id(self) -> str | None:
        return self._resolve("time", SMARTHRT_UID_TARGET_HOUR)

    @property
    def machine_entity_id(self) -> str | None:
        return self._resolve("sensor", SMARTHRT_UID_MACHINE_STATE)

    # ── Lifecycle ────────────────────────────────────────────────────────
    @callback
    def async_start(self) -> None:
        """Start tracking once Home Assistant is running (entities restored first)."""
        self._unsubs.append(async_at_started(self.hass, self._async_on_started))

    async def _async_on_started(self, _hass: HomeAssistant) -> None:
        self._started = True
        target = self.target_entity_id
        if target is None:
            _LOGGER.warning("%s: SmartHRT target hour entity not found", self.name)
        else:
            self._unsubs.append(
                async_track_state_change_event(self.hass, [target], self._on_target_changed)
            )
        self._track_source()
        self._schedule_after_target()
        await self.async_evaluate("startup")

    @callback
    def async_stop(self) -> None:
        for unsub in (*self._unsubs, self._unsub_source, self._unsub_timer):
            if unsub:
                unsub()
        self._unsubs.clear()
        self._unsub_source = self._unsub_timer = None

    # ── Settings (from entities) ─────────────────────────────────────────
    async def async_set_enabled(self, enabled: bool) -> None:
        self.enabled = enabled
        self._persist(self)
        self._notify()
        if enabled and self._started:
            await self.async_evaluate("enabled")

    async def async_set_source(self, source: str | None) -> None:
        self.source = None if source in (None, "", SOURCE_NONE) else source
        self._persist(self)
        if self._started:
            self._track_source()
        self._notify()
        if self._started:
            await self.async_evaluate("source_changed")

    # ── Triggers ─────────────────────────────────────────────────────────
    @callback
    def _track_source(self) -> None:
        if self._unsub_source:
            self._unsub_source()
            self._unsub_source = None
        if self.source:
            self._unsub_source = async_track_state_change_event(
                self.hass, [self.source], self._on_alarm_changed
            )

    async def _on_alarm_changed(self, _event: Event[EventStateChangedData]) -> None:
        await self.async_evaluate("alarm_changed")

    @callback
    def _on_target_changed(self, _event: Event[EventStateChangedData]) -> None:
        self._schedule_after_target()

    @callback
    def _schedule_after_target(self) -> None:
        """(Re)arm the after-cycle re-check: next target hour + RECHECK_AFTER_TARGET."""
        if self._unsub_timer:
            self._unsub_timer()
            self._unsub_timer = None
        target_id = self.target_entity_id
        state = self.hass.states.get(target_id) if target_id else None
        target = parse_time(state.state if state else None)
        if target is None:
            return
        when = next_occurrence(target, dt_util.now()) + RECHECK_AFTER_TARGET
        self._unsub_timer = async_track_point_in_time(self.hass, self._on_after_target, when)

    async def _on_after_target(self, _now: datetime) -> None:
        self._unsub_timer = None
        await self.async_evaluate("after_cycle")
        self._schedule_after_target()

    # ── Decision ─────────────────────────────────────────────────────────
    async def async_evaluate(self, reason: str) -> None:
        """Apply the next alarm to the SmartHRT target hour if the rules allow it."""
        async with self._lock:
            result, applied, alarm_raw = await self._evaluate_locked()
            self.status = {
                "last_check": dt_util.now().isoformat(timespec="seconds"),
                "last_reason": reason,
                "last_alarm": alarm_raw,
                "last_result": result,
            }
            if applied:
                self.status["last_applied"] = applied
            _LOGGER.debug("%s: evaluate(%s) -> %s", self.name, reason, result)
            self._notify()

    async def _evaluate_locked(self) -> tuple[str, str | None, str | None]:
        if not self.enabled:
            return "disabled", None, None
        if not self.source:
            return "no_source", None, None
        alarm_state = self.hass.states.get(self.source)
        if alarm_state is None or alarm_state.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
            return "alarm_unavailable", None, None
        alarm_raw = alarm_state.state
        if is_calendar_reminder(alarm_state.attributes.get("Package")):
            return "kept_calendar_reminder", None, alarm_raw
        alarm_dt = dt_util.parse_datetime(alarm_raw)
        if alarm_dt is None:
            return "alarm_invalid", None, alarm_raw
        new_time = compute_target_time(alarm_dt, dt_util.now())
        if new_time is None:
            return "kept_no_alarm_today_or_tomorrow", None, alarm_raw
        machine_id = self.machine_entity_id
        machine = self.hass.states.get(machine_id) if machine_id else None
        if machine and machine.state in SMARTHRT_BUSY_STATES:
            return f"kept_busy_{machine.state}", None, alarm_raw
        target_id = self.target_entity_id
        if target_id is None:
            return "target_entity_missing", None, alarm_raw
        current = self.hass.states.get(target_id)
        new_str = new_time.strftime("%H:%M:%S")
        if current and parse_time(current.state) == new_time:
            return "unchanged", None, alarm_raw
        await self.hass.services.async_call(
            "time", "set_value", {"entity_id": target_id, "time": new_str}, blocking=True
        )
        _LOGGER.info(
            "%s: target hour %s -> %s (alarm %s from %s)",
            self.name, current.state if current else None, new_str, alarm_raw, self.source,
        )
        return "applied", new_str, alarm_raw
