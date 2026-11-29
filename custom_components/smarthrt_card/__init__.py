"""SmartHRT Card integration.

Companion of the SmartHRT integration (CorentinBarban/SmartHRT):
- serves the smarthrt-card Lovelace card itself (no manual Lovelace resource);
- creates, ON DEMAND from the card's ⏰ button, an "alarm link" for one SmartHRT
  instance: a device "SmartHRT alarm <room>" with a switch (target follows alarm) and
  a select (which phone), which keeps that instance's target hour on the phone's
  next alarm.

Nothing is created per SmartHRT instance until the user asks for it. Links are stored
in the config entry options; deleting the link device removes the link.
"""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

import voluptuous as vol

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.helpers import device_registry as dr

from .const import (
    ATTR_TARGET_ENTITY,
    DOMAIN,
    FRONTEND_MODULE,
    FRONTEND_URL,
    OPT_LINKS,
    SERVICE_LINK_ALARM,
    SMARTHRT_DOMAIN,
)
from .follower import AlarmFollower
from .legacy import async_setup_legacy_check

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [Platform.SWITCH, Platform.SELECT]

type SmartHRTCardConfigEntry = ConfigEntry[dict[str, AlarmFollower]]

LINK_SCHEMA = vol.Schema({vol.Required(ATTR_TARGET_ENTITY): cv.entity_id})


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Serve frontend/ and load the card module on every frontend page (once per run).

    The module URL carries a hash of the card file, so browsers fetch the new card
    after an update (no manual Lovelace resource, no ?v= to bump).
    """
    if hass.data.get(f"{DOMAIN}_frontend"):
        return
    hass.data[f"{DOMAIN}_frontend"] = True
    folder = Path(__file__).parent / "frontend"
    card = folder / FRONTEND_MODULE
    digest = await hass.async_add_executor_job(
        lambda: hashlib.sha256(card.read_bytes()).hexdigest()[:12]
    )
    await hass.http.async_register_static_paths(
        [StaticPathConfig(FRONTEND_URL, str(folder), cache_headers=False)]
    )
    add_extra_js_url(hass, f"{FRONTEND_URL}/{FRONTEND_MODULE}?v={digest}")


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


def _links(entry: ConfigEntry) -> dict[str, dict]:
    return dict(entry.options.get(OPT_LINKS, {}))


async def async_setup_entry(hass: HomeAssistant, entry: SmartHRTCardConfigEntry) -> bool:
    await _async_register_frontend(hass)
    await _async_install_blueprints(hass)

    @callback
    def persist(follower: AlarmFollower) -> None:
        links = _links(entry)
        links[follower.smarthrt_entry_id] = {"enabled": follower.enabled, "source": follower.source}
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})

    followers: dict[str, AlarmFollower] = {}
    for sid, cfg in _links(entry).items():
        smarthrt_entry = hass.config_entries.async_get_entry(sid)
        if smarthrt_entry is None or smarthrt_entry.domain != SMARTHRT_DOMAIN:
            _LOGGER.warning("Alarm link to missing SmartHRT entry %s ignored", sid)
            continue
        name = smarthrt_entry.data.get("name") or smarthrt_entry.title
        followers[sid] = AlarmFollower(
            hass, sid, name, cfg.get("enabled", False), cfg.get("source"), persist
        )
    entry.runtime_data = followers

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    for follower in followers.values():
        follower.async_start()
        entry.async_on_unload(follower.async_stop)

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
        links[sid] = {"enabled": True, "source": None}
        hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})
        await hass.config_entries.async_reload(entry.entry_id)

    if not hass.services.has_service(DOMAIN, SERVICE_LINK_ALARM):
        hass.services.async_register(DOMAIN, SERVICE_LINK_ALARM, link_alarm, schema=LINK_SCHEMA)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: SmartHRTCardConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    hass.services.async_remove(DOMAIN, SERVICE_LINK_ALARM)


async def async_remove_config_entry_device(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, device: dr.DeviceEntry
) -> bool:
    """Deleting a "SmartHRT alarm <room>" device removes that alarm link."""
    sids = [ident[1] for ident in device.identifiers if ident[0] == DOMAIN]
    links = _links(entry)
    for sid in sids:
        links.pop(sid, None)
        follower = entry.runtime_data.pop(sid, None)
        if follower:
            follower.async_stop()
    hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_LINKS: links})
    return True
