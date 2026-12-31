"""Room link: one SmartHRT instance <-> its heating automation.

Contract (see docs/heating-automation.md):
- SmartHRT on/off = smart heating switch of the instance. When it changes, the room
  heating automation is enabled / disabled with it (disabled with stop_actions), so
  "SmartHRT off" means nothing heats nor stops the room, whatever switched it off
  (card, scripts, voice, a presence mode...).
- The room automation is the one linked by the card (option `automation:`, stored by
  the `link_automation` service), else the automation created from the bundled
  blueprint whose smart switch input is this instance's switch.
- `heating_now` asks the room automation to apply a step at once (stop or heat) by
  firing the `smarthrt_card_command` event; the bundled blueprint handles it, custom
  automations may listen to it.
- `heating_now: start_night` starts a new SmartHRT night cycle for an instance switched on
  after its stop hour: SmartHRT enters the night only at the stop hour and only if it is
  on at that time, otherwise it would schedule no recovery. Done by itself when the switch is
  switched on at night, by anything (card, schedule, calendar...): no automation needed.
- Fixed-duration recoveries (fixed.py) answer `cycle_days` and `heating_now: stop` themselves:
  they need no automation, and their switch alone starts or stops them.
- `heating_status` tells the cards what is missing between an instance and its heaters
  (attributes `heating` and `automation` of its climate entity). "No automation" chosen on
  purpose is stored like a link ("none").
- `cycle_days` and the `smarthrt_card_night` event (30 s after each stop hour) let the
  orchestrator ask, per instance, whether the day of its next target hour needs it.
- `pause_learning` switches the adaptive mode off for a disturbed night only (e.g. window left
  open). It comes back on when the recovery starts, once the skewed RCth is computed: RPth only
  depends on the temperature at that moment. Window still open (or unknown: automation of the
  user), or opened during the recovery: when SmartHRT enters `heating_on`. Nothing is done if it
  was already off.
- `report_heating` is how the room automation says that it has just heated or stopped. During
  the day SmartHRT stays in `heating_on`, heaters on or off: the card and the climate entity
  then show this instead. SmartHRT itself is told nothing.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import datetime, timedelta
import logging

from homeassistant.components.automation import EVENT_AUTOMATION_RELOADED, automations_with_blueprint
from homeassistant.config_entries import SIGNAL_CONFIG_ENTRY_CHANGED, ConfigEntry, ConfigEntryChange, ConfigEntryState
from homeassistant.const import EVENT_STATE_CHANGED, STATE_OFF, STATE_ON
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import (
    async_track_state_change_event,
    async_track_time_change,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from .const import (
    BLUEPRINT_PATH,
    DATA_FIXED,
    DOMAIN,
    EVENT_COMMAND,
    EVENT_NIGHT,
    SIGNAL_ROOM_LINKS,
    SMARTHRT_DOMAIN,
    SMARTHRT_UID_ADAPTIVE_SWITCH,
    SMARTHRT_UID_MACHINE_STATE,
    SMARTHRT_UID_SMART_SWITCH,
    SMARTHRT_UID_STOP_HOUR,
    SMARTHRT_UID_TARGET_HOUR,
)
from .fixed import FixedRecovery

_LOGGER = logging.getLogger(__name__)

# Wait for the automation to finish a command before returning (callers may disable it next).
COMMAND_TIMEOUT = 10.0

# Seconds after the stop hour: the room automation has stopped its heaters.
NIGHT_EVENT_SECOND = 30

NO_AUTOMATION = "none"  # chosen on purpose: the heaters are driven elsewhere

# SmartHRT state at the end of a cycle: RCth and RPth are already computed.
CYCLE_END_STATE = "heating_on"
NIGHT_STATES = ("detecting_lag", "monitoring", "recovery", "heating_process")
RECOVERY_STATES = ("recovery", "heating_process")

# The orchestrator also asks for the night just after switching an instance on: done once.
NIGHT_REPEAT = timedelta(seconds=60)


def blueprint_inputs(hass: HomeAssistant, automation: str) -> dict:
    """Inputs of an automation created from a blueprint."""
    component = hass.data.get("automation")
    entity = component.get_entity(automation) if component else None
    # Private name in older Home Assistant versions (2026.2)
    raw = getattr(entity, "raw_blueprint_inputs", None) or getattr(entity, "_blueprint_inputs", None) or {}
    use = raw.get("use_blueprint", raw) if isinstance(raw, dict) else {}
    return use.get("input") or {}


class RoomLinks:
    """Keeps each SmartHRT instance and its heating automation on/off together."""

    def __init__(
        self,
        hass: HomeAssistant,
        explicit: dict[str, str],
        persist: Callable[[dict[str, str]], None],
        paused: list[str],
        persist_paused: Callable[[list[str]], None],
        reported: dict[str, bool],
        persist_reported: Callable[[dict[str, bool]], None],
    ) -> None:
        self.hass = hass
        self.explicit = dict(explicit)  # SmartHRT entry_id -> automation entity_id (card option)
        self._persist = persist
        self.paused = set(paused)  # SmartHRT entry_ids whose adaptive mode we switched off
        self._persist_paused = persist_paused
        self._reported = dict(reported)  # SmartHRT entry_id -> heating or not, said by its automation
        self._persist_reported = persist_reported
        self._nights: dict[str, datetime] = {}  # last night cycle started here
        self._known: set[str] = set()  # SmartHRT instances already followed
        self._started = False
        self._unsubs: list[CALLBACK_TYPE] = []
        self._unsub_switches: CALLBACK_TYPE | None = None
        self._unsub_stops: list[CALLBACK_TYPE] = []
        self._unsub_learning: CALLBACK_TYPE | None = None

    # ── Resolution ───────────────────────────────────────────────────────
    def smart_switch(self, smarthrt_entry_id: str) -> str | None:
        return er.async_get(self.hass).async_get_entity_id(
            "switch", SMARTHRT_DOMAIN, f"{smarthrt_entry_id}_{SMARTHRT_UID_SMART_SWITCH}"
        )

    def _entity(self, domain: str, smarthrt_entry_id: str, suffix: str) -> str | None:
        return er.async_get(self.hass).async_get_entity_id(
            domain, SMARTHRT_DOMAIN, f"{smarthrt_entry_id}_{suffix}"
        )

    def automation(self, smarthrt_entry_id: str) -> str | None:
        """Room automation: explicit link, else the bundled blueprint one using this switch."""
        linked = self.explicit.get(smarthrt_entry_id)
        if linked == NO_AUTOMATION:
            return None
        if linked:
            return linked if self.hass.states.get(linked) else None
        switch = self.smart_switch(smarthrt_entry_id)
        if switch is None:
            return None
        # The switch is only used in templates / event data, so it is not a
        # "referenced entity": read the blueprint input instead.
        found = sorted(
            auto for auto in automations_with_blueprint(self.hass, BLUEPRINT_PATH)
            if self._blueprint_input(auto, "smart_switch") == switch
        )
        return found[0] if found else None

    def _blueprint_input(self, automation: str, name: str) -> str | None:
        value = blueprint_inputs(self.hass, automation).get(name)
        return value if isinstance(value, str) else None

    def heating_status(self, smarthrt_entry_id: str) -> str | None:
        """ok, none (on purpose), no_automation, no_heater or automation_off; None: not known yet."""
        if not self._started:
            return None
        if self.explicit.get(smarthrt_entry_id) == NO_AUTOMATION:
            return NO_AUTOMATION
        auto = self.automation(smarthrt_entry_id)
        if auto is None:
            return "no_automation"
        inputs = blueprint_inputs(self.hass, auto)
        if "smart_switch" in inputs and not inputs.get("heater"):
            return "no_heater"
        switch = self.smart_switch(smarthrt_entry_id)
        if self.hass.states.is_state(auto, STATE_OFF) and switch and self.hass.states.is_state(switch, STATE_ON):
            return "automation_off"
        return "ok"

    def heating_reported(self, smarthrt_entry_id: str) -> bool | None:
        """What the room automation did last; None: it never said, or there is none."""
        return self._reported.get(smarthrt_entry_id) if self.automation(smarthrt_entry_id) else None

    def time_of(self, smarthrt_entry_id: str, suffix: str) -> str | None:
        eid = er.async_get(self.hass).async_get_entity_id(
            "time", SMARTHRT_DOMAIN, f"{smarthrt_entry_id}_{suffix}"
        )
        state = self.hass.states.get(eid) if eid else None
        return state.state if state and len(state.state) >= 5 and state.state[2] == ":" else None

    def in_day(self, smarthrt_entry_id: str) -> bool:
        """Now between the target hour and the stop hour (the heated part of the day)."""
        start = self.time_of(smarthrt_entry_id, SMARTHRT_UID_TARGET_HOUR)
        end = self.time_of(smarthrt_entry_id, SMARTHRT_UID_STOP_HOUR)
        if start is None or end is None:
            return False
        now = dt_util.now().strftime("%H:%M:%S")
        return start <= now < end if start <= end else (now >= start or now < end)

    def in_night(self, smarthrt_entry_id: str) -> bool:
        """Now between the stop hour and the target hour (False if an hour is unknown)."""
        hours = (SMARTHRT_UID_TARGET_HOUR, SMARTHRT_UID_STOP_HOUR)
        if any(self.time_of(smarthrt_entry_id, uid) is None for uid in hours):
            return False
        return not self.in_day(smarthrt_entry_id)

    def fixed_of(self, entity_id: str) -> FixedRecovery | None:
        """Fixed-duration recovery of any of its entities."""
        reg = er.async_get(self.hass).async_get(entity_id)
        if reg is None or reg.platform != DOMAIN:
            return None
        return self.hass.data.get(DATA_FIXED, {}).get(reg.config_subentry_id)

    def day_of(self, entity_id: str) -> str | None:
        """Day an instance or a fixed-duration recovery works for."""
        if fixed := self.fixed_of(entity_id):
            return fixed.next_day()
        sid = self.entry_of(entity_id)
        return self.cycle_day(sid) if sid else None

    def cycle_day(self, smarthrt_entry_id: str) -> str:
        """Day (YYYY-MM-DD) of the next target hour at night, else the day being heated: today, or
        yesterday after midnight when the stop hour is still to come."""
        now = dt_util.now()
        if self.in_night(smarthrt_entry_id):
            target = self.time_of(smarthrt_entry_id, SMARTHRT_UID_TARGET_HOUR)
            if target <= now.strftime("%H:%M:%S"):
                now += timedelta(days=1)
        elif self.in_day(smarthrt_entry_id):
            start, end = (self.time_of(smarthrt_entry_id, uid) for uid in (SMARTHRT_UID_TARGET_HOUR, SMARTHRT_UID_STOP_HOUR))
            if now.strftime("%H:%M:%S") < end < start:
                now -= timedelta(days=1)
        return now.strftime("%Y-%m-%d")

    def entry_of(self, entity_id: str) -> str | None:
        """SmartHRT config entry of any SmartHRT entity."""
        reg = er.async_get(self.hass).async_get(entity_id)
        if reg is None or reg.platform != SMARTHRT_DOMAIN:
            return None
        return reg.config_entry_id

    # ── Lifecycle ────────────────────────────────────────────────────────
    @callback
    def async_start(self) -> None:
        self._unsubs.append(async_at_started(self.hass, self._async_on_started))

    async def _async_on_started(self, _hass: HomeAssistant) -> None:
        self._known = {e.entry_id for e in self.hass.config_entries.async_entries(SMARTHRT_DOMAIN)}
        self._track_switches()
        self._track_stops()
        self._track_learning()
        self._started = True
        self._unsubs += [
            self.hass.bus.async_listen(EVENT_AUTOMATION_RELOADED, self._changed),
            self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._changed, event_filter=self._is_automation),
        ]
        self._changed()
        self._unsubs.append(async_dispatcher_connect(self.hass, SIGNAL_CONFIG_ENTRY_CHANGED, self._on_entry))
        for sid in list(self.paused):  # cycle ended while Home Assistant was stopped
            state_id = self._entity("sensor", sid, SMARTHRT_UID_MACHINE_STATE)
            state = self.hass.states.get(state_id) if state_id else None
            if state is not None and state.state == CYCLE_END_STATE:
                await self._async_restore_learning(sid)

    @callback
    def _is_automation(self, data: EventStateChangedData) -> bool:
        """Automation added, removed, switched on or off (not each of its runs)."""
        old, new = data["old_state"], data["new_state"]
        return data["entity_id"].startswith("automation.") and (old and old.state) != (new and new.state)

    @callback
    def _changed(self, _event: Event | None = None) -> None:
        async_dispatcher_send(self.hass, SIGNAL_ROOM_LINKS)

    async def _async_first_night(self, sid: str) -> None:
        """Instance created after its stop hour: it prepares its first recovery all the same."""
        switch = self.smart_switch(sid)
        if switch and self.hass.states.is_state(switch, STATE_ON) and self.in_night(sid):
            await self._async_start_night(sid, switch)

    @callback
    def _on_entry(self, _change: ConfigEntryChange, entry: ConfigEntry) -> None:
        """A SmartHRT instance added (or reloaded) while Home Assistant runs: follow it too."""
        if entry.domain == SMARTHRT_DOMAIN and entry.state is ConfigEntryState.LOADED:
            self._track_switches()
            self._track_stops()
            if entry.entry_id not in self._known:
                self._known.add(entry.entry_id)
                self.hass.async_create_task(self._async_first_night(entry.entry_id))

    @callback
    def _track_switches(self) -> None:
        if self._unsub_switches:
            self._unsub_switches()
        switches = [
            s for e in self.hass.config_entries.async_entries(SMARTHRT_DOMAIN)
            if (s := self.smart_switch(e.entry_id))
        ]
        self._unsub_switches = (
            async_track_state_change_event(self.hass, switches, self._on_switch)
            if switches else None
        )

    @callback
    def _track_stops(self, _event: Event[EventStateChangedData] | None = None) -> None:
        """Fire the night event after each stop hour, on or off; follows changed hours."""
        for unsub in self._unsub_stops:
            unsub()
        self._unsub_stops.clear()
        entities = []
        for entry in self.hass.config_entries.async_entries(SMARTHRT_DOMAIN):
            sid = entry.entry_id
            if eid := self._entity("time", sid, SMARTHRT_UID_STOP_HOUR):
                entities.append(eid)
            stop, switch = self.time_of(sid, SMARTHRT_UID_STOP_HOUR), self.smart_switch(sid)
            if stop is None or switch is None:
                continue

            @callback
            def fire(_now, switch: str = switch) -> None:
                self.hass.bus.async_fire(EVENT_NIGHT, {"smart_switch": switch})

            self._unsub_stops.append(async_track_time_change(
                self.hass, fire,
                hour=int(stop[:2]), minute=int(stop[3:5]), second=NIGHT_EVENT_SECOND,
            ))
        if entities:
            self._unsub_stops.append(
                async_track_state_change_event(self.hass, entities, self._track_stops)
            )

    @callback
    def async_stop(self) -> None:
        for unsub in (*self._unsubs, *self._unsub_stops, self._unsub_switches, self._unsub_learning):
            if unsub:
                unsub()
        self._unsubs.clear()
        self._unsub_stops.clear()
        self._unsub_switches = None
        self._unsub_learning = None

    # ── Learning pause ───────────────────────────────────────────────────
    @callback
    def _track_learning(self) -> None:
        if self._unsub_learning:
            self._unsub_learning()
        entities = [
            eid for sid in self.paused
            for eid in (
                self._entity("sensor", sid, SMARTHRT_UID_MACHINE_STATE),
                self._entity("switch", sid, SMARTHRT_UID_ADAPTIVE_SWITCH),
            ) if eid
        ]
        self._unsub_learning = (
            async_track_state_change_event(self.hass, entities, self._on_learning)
            if entities else None
        )

    async def _on_learning(self, event: Event[EventStateChangedData]) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if new is None or (old is not None and old.state == new.state):
            return
        sid = self.entry_of(new.entity_id)
        if sid not in self.paused:
            return
        if new.entity_id.startswith("switch."):
            if new.state == STATE_ON:  # switched back on by the user: their choice wins
                self._set_paused(sid, False)
        elif new.state == CYCLE_END_STATE or (
            new.state in RECOVERY_STATES
            and (old is None or old.state not in RECOVERY_STATES)
            and self._windows_closed(sid)
        ):
            await self._async_restore_learning(sid)

    def _windows_closed(self, sid: str) -> bool:
        """All the window contacts of the room automation are closed (False: none known)."""
        auto = self.automation(sid)
        windows = blueprint_inputs(self.hass, auto).get("window_sensors") if auto else None
        if isinstance(windows, str):
            windows = [windows]
        return bool(windows) and all(self.hass.states.is_state(w, STATE_OFF) for w in windows)

    @callback
    def _set_paused(self, sid: str, paused: bool) -> None:
        if paused:
            self.paused.add(sid)
        else:
            self.paused.discard(sid)
        self._persist_paused(sorted(self.paused))
        self._track_learning()

    async def _async_restore_learning(self, sid: str) -> None:
        self._set_paused(sid, False)
        switch = self._entity("switch", sid, SMARTHRT_UID_ADAPTIVE_SWITCH)
        if switch is None:
            return
        await self.hass.services.async_call(
            "switch", "turn_on", {"entity_id": switch}, blocking=True
        )
        _LOGGER.info("%s: learning resumed", switch)

    async def async_pause_learning(self, target_entity: str) -> None:
        """Adaptive mode off for the current night (no-op when already off)."""
        sid = self.entry_of(target_entity)
        if sid is None:
            raise ValueError(f"{target_entity} is not a SmartHRT entity")
        switch = self._entity("switch", sid, SMARTHRT_UID_ADAPTIVE_SWITCH)
        state = self.hass.states.get(switch) if switch else None
        if state is None or state.state != STATE_ON:
            return
        await self.hass.services.async_call(
            "switch", "turn_off", {"entity_id": switch}, blocking=True
        )
        self._set_paused(sid, True)
        _LOGGER.info("%s: learning paused for this night", switch)

    # ── Sync ─────────────────────────────────────────────────────────────
    async def _on_switch(self, event: Event[EventStateChangedData]) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if old is None or new is None or old.state == new.state:
            return
        if new.state not in (STATE_ON, STATE_OFF) or old.state not in (STATE_ON, STATE_OFF):
            return  # restore / unavailable: leave the automation alone
        sid = self.entry_of(new.entity_id)
        if sid is None:
            return
        await self._async_sync(event, sid)
        if new.state == STATE_ON and self.in_night(sid) and not self._same_night(sid, old.last_changed):
            await self._async_start_night(sid, new.entity_id)

    def _same_night(self, sid: str, switched_off: datetime) -> bool:
        """Switched off then on again during this night, already started: it goes on."""
        machine = self._entity("sensor", sid, SMARTHRT_UID_MACHINE_STATE)
        state = self.hass.states.get(machine) if machine else None
        if state is None or state.state not in NIGHT_STATES:
            return False
        now, stop = dt_util.now(), dt_util.parse_time(self.time_of(sid, SMARTHRT_UID_STOP_HOUR))
        last_stop = now.replace(hour=stop.hour, minute=stop.minute, second=stop.second, microsecond=0)
        if last_stop > now:
            last_stop -= timedelta(days=1)
        return switched_off > last_stop

    async def _async_sync(self, event: Event[EventStateChangedData], sid: str) -> None:
        new = event.data["new_state"]
        auto = self.automation(sid)
        if auto is None:
            _LOGGER.debug("%s: no heating automation found", new.entity_id)
            return
        state = self.hass.states.get(auto)
        if state is None or state.state == new.state:
            return
        data = {"entity_id": auto}
        if new.state == STATE_OFF:
            data["stop_actions"] = True
        await self.hass.services.async_call(
            "automation", "turn_on" if new.state == STATE_ON else "turn_off", data,
            blocking=True, context=event.context,
        )
        _LOGGER.info("%s %s with %s", auto, new.state, new.entity_id)

    # ── Services ─────────────────────────────────────────────────────────
    async def async_link(self, target_entity: str, automation: str | None) -> None:
        """Store the room automation: an entity, "none" (on purpose) or None = blueprint default."""
        sid = self.entry_of(target_entity)
        if sid is None:
            raise ValueError(f"{target_entity} is not a SmartHRT entity")
        if automation in (None, ""):
            if self.explicit.pop(sid, None) is None:
                return
        elif self.explicit.get(sid) == automation:
            return
        else:
            self.explicit[sid] = automation
        self._persist(self.explicit)
        if self._reported.pop(sid, None) is not None:  # said by the previous automation
            self._persist_reported(self._reported)
        self._changed()

    @callback
    def async_report(self, target_entity: str, heating: bool) -> None:
        """The room automation has just switched its heaters on or off."""
        sid = self.entry_of(target_entity)
        if sid is None:
            raise ValueError(f"{target_entity} is not a SmartHRT entity")
        if self._reported.get(sid) is heating:
            return
        self._reported[sid] = heating
        self._persist_reported(self._reported)
        self._changed()

    async def _async_start_night(self, sid: str, target_entity: str) -> None:
        """New night cycle whatever the state left by the last time the instance was on."""
        if not self.in_night(sid):
            _LOGGER.debug("%s: outside stop hour - target hour, start_night ignored", target_entity)
            return
        now = dt_util.utcnow()
        if (last := self._nights.get(sid)) and now - last < NIGHT_REPEAT:
            return
        self._nights[sid] = now
        # Upstream handlers are crossed (SmartHRT 3.2.0): stop_heating is the one that starts
        # the night (detecting_lag); start_heating_cycle goes back to heating_on.
        await self.hass.services.async_call(
            SMARTHRT_DOMAIN, "stop_heating", {"entry_id": sid}, blocking=True
        )
        _LOGGER.info("%s: switched on after the stop hour, night cycle started", target_entity)

    async def async_command(self, target_entity: str, action: str) -> str | None:
        """Ask the room automation to stop / heat / resume now, or start the SmartHRT night."""
        if fixed := self.fixed_of(target_entity):
            if action == "stop":
                await fixed.async_stop_heater()
            elif action == "stop_recovery":
                await fixed.async_stop_recovery()
            return None  # heats by itself when switched on
        sid = self.entry_of(target_entity)
        if sid is None:
            raise ValueError(f"{target_entity} is not a SmartHRT entity")
        if action == "start_night":
            await self._async_start_night(sid, target_entity)
            return None
        if action == "stop_recovery":
            machine = self._entity("sensor", sid, SMARTHRT_UID_MACHINE_STATE)
            state = self.hass.states.get(machine) if machine else None
            if state is None or state.state not in RECOVERY_STATES:
                _LOGGER.debug("%s: no recovery in progress, stop_recovery ignored", target_entity)
                return None
            # RPth is learned from the heating done so far, before the heaters are switched off
            await self.hass.services.async_call(
                SMARTHRT_DOMAIN, "end_recovery", {"entry_id": sid}, blocking=True
            )
            action = "stop"
        if action == "resume":
            if not self.in_day(sid):
                _LOGGER.debug("%s: outside target hour - stop hour, resume ignored", target_entity)
                return None
            action = "heat"
        auto = self.automation(sid)
        switch = self.smart_switch(sid)
        if auto is None or self.hass.states.get(auto) is None:
            _LOGGER.warning("%s: no heating automation linked, %s ignored", target_entity, action)
            return None
        loop = asyncio.get_running_loop()
        # Switched on just before (e.g. by an orchestrator): let the sync enable the automation.
        if switch and self.hass.states.get(switch) and self.hass.states.get(switch).state == STATE_ON:
            deadline = loop.time() + 3.0
            while self.hass.states.get(auto).state != STATE_ON and loop.time() < deadline:
                await asyncio.sleep(0.1)
        if self.hass.states.get(auto).state != STATE_ON:
            _LOGGER.warning("%s is disabled, %s ignored", auto, action)
            return None
        self.hass.bus.async_fire(
            EVENT_COMMAND, {"smart_switch": switch, "automation": auto, "action": action}
        )
        # Let the automation run the step before the caller switches anything off.
        deadline = loop.time() + COMMAND_TIMEOUT
        await asyncio.sleep(0.2)
        while loop.time() < deadline:
            st = self.hass.states.get(auto)
            if st is None or not st.attributes.get("current"):
                break
            await asyncio.sleep(0.2)
        return auto
