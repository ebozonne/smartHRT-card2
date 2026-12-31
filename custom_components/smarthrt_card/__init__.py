"""SmartHRT Card integration.

Companion of the SmartHRT integration (CorentinBarban/SmartHRT):
- serves the smarthrt-card Lovelace card itself (no manual Lovelace resource);
- creates, ON DEMAND from the card's ⏰ button, an "alarm link" for one SmartHRT
  instance: a device "SmartHRT alarm <room>" with a switch (target follows alarm) and
  a select (which phone), which keeps that instance's target hour on the phone's
  next alarm.

- runs the fixed-duration recoveries (fixed.py: water heater...), added by the user on the
  integration page (config subentries), without any automation.

- adds one climate entity per SmartHRT instance (climate.py) for the default dashboards, and
  hides the ~30 SmartHRT entities behind it (tidy.py).

No device is created per SmartHRT instance until the user asks for it. Links are stored
in the config entry options; deleting the link device removes the link.
"""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path
from types import MappingProxyType

import voluptuous as vol

from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.const import CONF_NAME, Platform
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.helpers import device_registry as dr
from homeassistant.util import dt as dt_util

from .const import (
    ATTR_ACTION,
    ATTR_AUTOMATION,
    ATTR_AWAY,
    ATTR_EVENING,
    ATTR_EVENING_ENABLED,
    ATTR_EVENING_STOP,
    ATTR_MODE,
    ATTR_MODES,
    ATTR_RETURN_DATE,
    ATTR_TARGET_ENTITY,
    CONF_DURATION,
    CONF_HEATER,
    CONF_HEATING,
    CONF_TARGET_HOUR,
    COMMAND_ACTIONS,
    DATA_FIXED,
    DATA_HOUSE,
    DOMAIN,
    FRONTEND_MODULE,
    FRONTEND_URL,
    HOUSE_ID,
    OPT_AUTOMATIONS,
    OPT_HEATING_REPORTED,
    OPT_HOUSE,
    OPT_LEARNING_PAUSED,
    OPT_LINKS,
    SERVICE_ADD_FIXED,
    SERVICE_CYCLE_DAYS,
    SERVICE_HEATING_NOW,
    SERVICE_LINK_ALARM,
    SERVICE_LINK_AUTOMATION,
    SERVICE_PAUSE_LEARNING,
    SERVICE_REPORT_HEATING,
    SERVICE_SET_MODES,
    SMARTHRT_DOMAIN,
    SMARTHRT_UID_TARGET_HOUR,
    SUBENTRY_FIXED,
)
from .fixed import FixedRecovery
from .fixed_logic import MAX_MINUTES, MIN_MINUTES
from .follower import AlarmFollower
from .house import House, async_register_websocket
from .legacy import async_setup_legacy_check
from .room_link import RoomLinks
from .tidy import async_tidy_own, async_untidy

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [
    Platform.SWITCH, Platform.SELECT, Platform.DATE, Platform.TIME, Platform.NUMBER, Platform.CLIMATE,
]

type SmartHRTCardConfigEntry = ConfigEntry[dict[str, AlarmFollower]]

LINK_SCHEMA = vol.Schema({vol.Required(ATTR_TARGET_ENTITY): cv.entity_id})
LINK_AUTOMATION_SCHEMA = vol.Schema({
    vol.Required(ATTR_TARGET_ENTITY): cv.entity_id,
    vol.Optional(ATTR_AUTOMATION): vol.Any(None, "", "none", cv.entity_domain("automation")),
})
HEATING_NOW_SCHEMA = vol.Schema({
    vol.Required(ATTR_TARGET_ENTITY): cv.entity_ids,
    vol.Required(ATTR_ACTION): vol.In(COMMAND_ACTIONS),
})
PAUSE_LEARNING_SCHEMA = vol.Schema({vol.Required(ATTR_TARGET_ENTITY): cv.entity_ids})
REPORT_HEATING_SCHEMA = vol.Schema({
    vol.Required(ATTR_TARGET_ENTITY): cv.entity_ids,
    vol.Required(CONF_HEATING): cv.boolean,
})
CYCLE_DAYS_SCHEMA = vol.Schema({vol.Required(ATTR_TARGET_ENTITY): cv.entity_ids})

ADD_FIXED_SCHEMA = vol.Schema({
    vol.Required(CONF_NAME): vol.All(cv.string, vol.Strip, vol.Length(min=1)),
    vol.Required(CONF_HEATER): cv.entity_domain(["switch", "input_boolean"]),
    vol.Required(CONF_TARGET_HOUR): cv.time,
    vol.Required(CONF_DURATION): vol.All(vol.Coerce(int), vol.Range(min=MIN_MINUTES, max=MAX_MINUTES)),
})

SET_MODES_SCHEMA = vol.Schema({
    vol.Required(ATTR_MODES): vol.All(
        cv.ensure_list, [vol.All(cv.string, vol.Strip, vol.Length(min=1))], vol.Length(min=1), vol.Unique()
    ),
    vol.Optional(ATTR_MODE): cv.string,
    vol.Optional(ATTR_RETURN_DATE): cv.date,
    vol.Optional(ATTR_EVENING): cv.entity_ids,
    vol.Optional(ATTR_EVENING_ENABLED): cv.boolean,
    vol.Optional(ATTR_EVENING_STOP): cv.time,
    vol.Optional(ATTR_AWAY): vol.All(cv.ensure_list, [cv.string]),
})


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Serve frontend/ and load the card module on every frontend page.

    The module URL carries a hash of the card files, so browsers fetch the new card
    after an update (no manual Lovelace resource, no ?v= to bump). The hash is
    recomputed at each setup of the entry: after copying a new card file, reloading
    the SmartHRT Card integration is enough (no Home Assistant restart), then a page
    reload picks the new URL.
    """
    folder = Path(__file__).parent / "frontend"
    if not hass.data.get(f"{DOMAIN}_static"):
        hass.data[f"{DOMAIN}_static"] = True
        await hass.http.async_register_static_paths(
            [StaticPathConfig(FRONTEND_URL, str(folder), cache_headers=False)]
        )
    digest = await hass.async_add_executor_job(
        lambda: hashlib.sha256(
            b"".join(f.read_bytes() for f in sorted(folder.glob("*.js")))
        ).hexdigest()[:12]
    )
    url = f"{FRONTEND_URL}/{FRONTEND_MODULE}?v={digest}"
    old = hass.data.get(f"{DOMAIN}_js_url")
    if old == url:
        return
    if old:
        remove_extra_js_url(hass, old)
    add_extra_js_url(hass, url)
    hass.data[f"{DOMAIN}_js_url"] = url


async def _async_install_blueprints(hass: HomeAssistant) -> None:
    """Install (or update) the bundled blueprints in /config/blueprints/automation/smarthrt_card/.

    The card's visual editor creates the room heating automation from this blueprint.
    The files are managed by the integration (see their header); automations are
    reloaded when a blueprint changed, so they use the new version.
    """
    src_dir = Path(__file__).parent / "blueprints"
    dst_dir = Path(hass.config.path("blueprints", "automation", DOMAIN))

    def _sync() -> bool:
        changed = False
        dst_dir.mkdir(parents=True, exist_ok=True)
        for src in src_dir.glob("*.yaml"):
            dst = dst_dir / src.name
            data = src.read_bytes()
            if not dst.exists() or dst.read_bytes() != data:
                dst.write_bytes(data)
                changed = True
        return changed

    try:
        changed = await hass.async_add_executor_job(_sync)
    except OSError as err:
        _LOGGER.warning("Could not install the SmartHRT blueprints: %s", err)
        return
    if changed and hass.services.has_service("automation", "reload"):
        _LOGGER.info("SmartHRT blueprints installed or updated in %s", dst_dir)
        await hass.services.async_call("automation", "reload", blocking=False)


def _fixed_signature(entry: ConfigEntry) -> dict[str, tuple[str, str]]:
    return {sid: (sub.title, sub.data[CONF_HEATER]) for sid, sub in entry.subentries.items()}


def _setup_fixed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Fixed-duration recoveries; the entry is reloaded when one is added, changed or removed."""
    recoveries: dict[str, FixedRecovery] = {}
    for sid, sub in entry.subentries.items():
        @callback
        def persist(data: dict, sid: str = sid) -> None:
            if current := entry.subentries.get(sid):
                hass.config_entries.async_update_subentry(entry, current, data=data)

        recoveries[sid] = FixedRecovery(hass, sid, sub.title, dict(sub.data), persist)
    hass.data[DATA_FIXED] = recoveries
    signature = _fixed_signature(entry)

    async def updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
        now = _fixed_signature(entry)
        if now == signature:
            return  # hour, duration or on/off: already applied
        for sid, recovery in recoveries.items():
            recovery.async_stop()
            # Removed, or another heater chosen: the previous one is not left on
            if recovery.heating and now.get(sid, ("", ""))[1] != recovery.heater:
                await hass.services.async_call("homeassistant", "turn_off", {"entity_id": recovery.heater})
                if sid in now:
                    sub = entry.subentries[sid]
                    hass.config_entries.async_update_subentry(entry, sub, data={**sub.data, CONF_HEATING: False})
        hass.config_entries.async_schedule_reload(entry.entry_id)

    entry.async_on_unload(entry.add_update_listener(updated))


def _links(entry: ConfigEntry) -> dict[str, dict]:
    return dict(entry.options.get(OPT_LINKS, {}))


async def async_setup_entry(hass: HomeAssistant, entry: SmartHRTCardConfigEntry) -> bool:
    await _async_register_frontend(hass)
    await _async_install_blueprints(hass)

    @callback
    def persist(follower: AlarmFollower) -> None:
        links = _links(entry)
        links[follower.smarthrt_entry_id] = {
            "enabled": follower.enabled,
            "source": follower.source,
            "default_time": follower.default_time,
        }
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})

    followers: dict[str, AlarmFollower] = {}
    for sid, cfg in _links(entry).items():
        smarthrt_entry = hass.config_entries.async_get_entry(sid)
        if smarthrt_entry is None or smarthrt_entry.domain != SMARTHRT_DOMAIN:
            _LOGGER.warning("Alarm link to missing SmartHRT entry %s ignored", sid)
            continue
        name = smarthrt_entry.data.get("name") or smarthrt_entry.title
        followers[sid] = AlarmFollower(
            hass, sid, name, cfg.get("enabled", False), cfg.get("source"), persist,
            cfg.get("default_time"),
        )
    entry.runtime_data = followers

    @callback
    def persist_house(data: dict) -> None:
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_HOUSE: data})

    # House mode and return date: only once created from the orchestrator card
    house = House(hass, entry.options[OPT_HOUSE], persist_house) if OPT_HOUSE in entry.options else None
    hass.data[DATA_HOUSE] = house

    _setup_fixed(hass, entry)
    async_register_websocket(hass)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_tidy_own(hass, entry, hass.data[DATA_FIXED])
    for recovery in hass.data[DATA_FIXED].values():
        recovery.async_start()
        entry.async_on_unload(recovery.async_stop)
    for follower in followers.values():
        follower.async_start()
        entry.async_on_unload(follower.async_stop)
    if house:
        house.async_start()
        entry.async_on_unload(house.async_stop)

    # Repairs issue while the old smartHRT-card dashboard plugin is still installed
    for unsub in async_setup_legacy_check(hass):
        entry.async_on_unload(unsub)

    async def link_alarm(call: ServiceCall) -> None:
        """Card ⏰ button: create the link for the card's SmartHRT instance, or switch it on."""
        target = call.data[ATTR_TARGET_ENTITY]
        reg_entry = er.async_get(hass).async_get(target)
        if reg_entry is None or reg_entry.platform != SMARTHRT_DOMAIN or not reg_entry.config_entry_id:
            raise ServiceValidationError(f"{target} is not a SmartHRT entity")
        sid = reg_entry.config_entry_id
        if sid in entry.runtime_data:
            await entry.runtime_data[sid].async_set_enabled(True)
            return
        # New link: enabled; phone pre-selected when there is exactly one (select.py).
        links = _links(entry)
        # The current target hour becomes the default, before any alarm overwrites it.
        target_id = er.async_get(hass).async_get_entity_id(
            "time", SMARTHRT_DOMAIN, f"{sid}_{SMARTHRT_UID_TARGET_HOUR}"
        )
        state = hass.states.get(target_id) if target_id else None
        default = state.state if state and state.state.count(":") == 2 else None
        links[sid] = {"enabled": True, "source": None, "default_time": default}
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})
        await hass.config_entries.async_reload(entry.entry_id)

    if not hass.services.has_service(DOMAIN, SERVICE_LINK_ALARM):
        hass.services.async_register(DOMAIN, SERVICE_LINK_ALARM, link_alarm, schema=LINK_SCHEMA)

    # Room link: SmartHRT on/off drives its heating automation (room_link.py)
    @callback
    def persist_automations(automations: dict[str, str]) -> None:
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, OPT_AUTOMATIONS: dict(automations)}
        )

    @callback
    def persist_paused(paused: list[str]) -> None:
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, OPT_LEARNING_PAUSED: paused}
        )

    @callback
    def persist_reported(reported: dict[str, bool]) -> None:
        hass.config_entries.async_update_entry(
            entry, options={**entry.options, OPT_HEATING_REPORTED: dict(reported)}
        )

    room_links = RoomLinks(
        hass,
        entry.options.get(OPT_AUTOMATIONS, {}), persist_automations,
        entry.options.get(OPT_LEARNING_PAUSED, []), persist_paused,
        entry.options.get(OPT_HEATING_REPORTED, {}), persist_reported,
    )
    hass.data[f"{DOMAIN}_room_links"] = room_links
    room_links.async_start()
    entry.async_on_unload(room_links.async_stop)

    async def link_automation(call: ServiceCall) -> None:
        """The room heating automation (empty = blueprint one, "none" = no automation on purpose)."""
        try:
            await hass.data[f"{DOMAIN}_room_links"].async_link(
                call.data[ATTR_TARGET_ENTITY], call.data.get(ATTR_AUTOMATION)
            )
        except ValueError as err:
            raise ServiceValidationError(str(err)) from err

    async def heating_now(call: ServiceCall) -> None:
        """Ask the room automation(s) to stop or heat now (e.g. leaving for holidays)."""
        links = hass.data[f"{DOMAIN}_room_links"]
        for target in call.data[ATTR_TARGET_ENTITY]:
            try:
                await links.async_command(target, call.data[ATTR_ACTION])
            except ValueError as err:
                raise ServiceValidationError(str(err)) from err

    async def pause_learning(call: ServiceCall) -> None:
        """Adaptive mode off for the current cycle only (e.g. window left open)."""
        links = hass.data[f"{DOMAIN}_room_links"]
        for target in call.data[ATTR_TARGET_ENTITY]:
            try:
                await links.async_pause_learning(target)
            except ValueError as err:
                raise ServiceValidationError(str(err)) from err

    async def report_heating(call: ServiceCall) -> None:
        """Said by the room automation once its heaters are switched on or off (display only)."""
        links = hass.data[f"{DOMAIN}_room_links"]
        for target in call.data[ATTR_TARGET_ENTITY]:
            try:
                links.async_report(target, call.data[CONF_HEATING])
            except ValueError as err:
                raise ServiceValidationError(str(err)) from err

    async def cycle_days(call: ServiceCall) -> ServiceResponse:
        """Day each instance is working for: next target day at night, else today."""
        links = hass.data[f"{DOMAIN}_room_links"]
        house: House | None = hass.data.get(DATA_HOUSE)
        # held: evening going on after midnight, the mode of the new day is not applied yet
        return {"held": bool(house and house.back and house.back <= dt_util.now().date() and house.in_evening), "days": {
            target: day for target in call.data[ATTR_TARGET_ENTITY] if (day := links.day_of(target))
        }}

    async def set_modes(call: ServiceCall) -> None:
        """Create the mode, return date and evening entities, or change the modes / evening."""
        modes = call.data[ATTR_MODES]
        house: House | None = hass.data.get(DATA_HOUSE)
        mode = call.data.get(ATTR_MODE) or (house.mode if house else modes[0])
        if mode not in modes:  # another mode would be applied without being chosen
            raise ServiceValidationError(f"The current mode ({mode}) is not in the list")
        evening = None
        if ATTR_EVENING in call.data:
            links = hass.data[f"{DOMAIN}_room_links"]
            evening = [links.entry_of(target) for target in call.data[ATTR_EVENING]]
            if None in evening:
                raise ServiceValidationError("evening: SmartHRT entities only")
        until = call.data.get(ATTR_EVENING_STOP)
        if house:
            enabled = call.data.get(ATTR_EVENING_ENABLED)
            house.update_modes(modes, mode, evening, enabled, call.data.get(ATTR_AWAY))
            if enabled is False and house.evening_hours:
                await house.async_evening_off()  # last: it may change the mode, after midnight
            if until:
                await house.async_set_evening_stop(until.strftime("%H:%M:00"))
            return
        back = call.data.get(ATTR_RETURN_DATE)
        data = {"modes": modes, "mode": mode, "return_date": back.isoformat() if back else None, "auto": back is None, "evening": evening or [],
                "evening_enabled": call.data.get(ATTR_EVENING_ENABLED, True),
                "evening_stop": until.strftime("%H:%M:00") if until else None, "away": call.data.get(ATTR_AWAY)}
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_HOUSE: data})
        await hass.config_entries.async_reload(entry.entry_id)

    async def add_fixed(call: ServiceCall) -> None:
        """Same as "Add a fixed-duration recovery" on the integration page."""
        heater = call.data[CONF_HEATER]
        if any(sub.data[CONF_HEATER] == heater for sub in entry.subentries.values()):
            raise ServiceValidationError(f"{heater} already has a fixed-duration recovery")
        data = {
            CONF_HEATER: heater, CONF_TARGET_HOUR: call.data[CONF_TARGET_HOUR].isoformat(),
            CONF_DURATION: call.data[CONF_DURATION],
        }
        hass.config_entries.async_add_subentry(entry, ConfigSubentry(
            data=MappingProxyType(data), subentry_type=SUBENTRY_FIXED, title=call.data[CONF_NAME], unique_id=None,
        ))

    if not hass.services.has_service(DOMAIN, SERVICE_ADD_FIXED):
        hass.services.async_register(DOMAIN, SERVICE_ADD_FIXED, add_fixed, schema=ADD_FIXED_SCHEMA)
    if not hass.services.has_service(DOMAIN, SERVICE_SET_MODES):
        hass.services.async_register(DOMAIN, SERVICE_SET_MODES, set_modes, schema=SET_MODES_SCHEMA)
    if not hass.services.has_service(DOMAIN, SERVICE_CYCLE_DAYS):
        hass.services.async_register(
            DOMAIN, SERVICE_CYCLE_DAYS, cycle_days, schema=CYCLE_DAYS_SCHEMA,
            supports_response=SupportsResponse.ONLY,
        )
    if not hass.services.has_service(DOMAIN, SERVICE_PAUSE_LEARNING):
        hass.services.async_register(
            DOMAIN, SERVICE_PAUSE_LEARNING, pause_learning, schema=PAUSE_LEARNING_SCHEMA
        )
    if not hass.services.has_service(DOMAIN, SERVICE_REPORT_HEATING):
        hass.services.async_register(
            DOMAIN, SERVICE_REPORT_HEATING, report_heating, schema=REPORT_HEATING_SCHEMA
        )
    if not hass.services.has_service(DOMAIN, SERVICE_LINK_AUTOMATION):
        hass.services.async_register(
            DOMAIN, SERVICE_LINK_AUTOMATION, link_automation, schema=LINK_AUTOMATION_SCHEMA
        )
    if not hass.services.has_service(DOMAIN, SERVICE_HEATING_NOW):
        hass.services.async_register(
            DOMAIN, SERVICE_HEATING_NOW, heating_now, schema=HEATING_NOW_SCHEMA
        )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: SmartHRTCardConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    async_untidy(hass)
    hass.services.async_remove(DOMAIN, SERVICE_LINK_ALARM)
    hass.services.async_remove(DOMAIN, SERVICE_LINK_AUTOMATION)
    hass.services.async_remove(DOMAIN, SERVICE_HEATING_NOW)
    hass.services.async_remove(DOMAIN, SERVICE_PAUSE_LEARNING)
    hass.services.async_remove(DOMAIN, SERVICE_REPORT_HEATING)
    hass.services.async_remove(DOMAIN, SERVICE_CYCLE_DAYS)
    hass.services.async_remove(DOMAIN, SERVICE_SET_MODES)
    hass.services.async_remove(DOMAIN, SERVICE_ADD_FIXED)


async def async_remove_config_entry_device(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, device: dr.DeviceEntry
) -> bool:
    """Deleting a "SmartHRT alarm <room>" device removes that alarm link, deleting the house
    device removes the mode, the return date and the evening switch."""
    sids = [ident[1] for ident in device.identifiers if ident[0] == DOMAIN]
    if HOUSE_ID in sids:
        if house := hass.data.pop(DATA_HOUSE, None):
            house.async_stop()
        options = {k: v for k, v in entry.options.items() if k != OPT_HOUSE}
        hass.config_entries.async_update_entry(entry, options=options)
        return True
    if any(sid in entry.subentries for sid in sids):
        return False  # a fixed-duration recovery is deleted on the integration page
    links = _links(entry)
    for sid in sids:
        links.pop(sid, None)
        follower = entry.runtime_data.pop(sid, None)
        if follower:
            follower.async_stop()
    hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})
    return True
