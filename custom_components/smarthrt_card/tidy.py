"""Keeps the default dashboards readable: each SmartHRT instance has about 30 entities, all
available in the card. They are hidden once, when the instance is first seen (the climate
entity stays visible); an entity shown again by the user is left alone. Hidden entities
work as before: cards, automations, history.
"""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .const import DOMAIN, OPT_TIDIED, SMARTHRT_DOMAIN
from .fixed import FixedRecovery

OWN = "own"
# Own entities useful on a dashboard; the others are settings shown by the cards
VISIBLE = ("_climate", "_house_evening")


@callback
def _done(hass: HomeAssistant, entry: ConfigEntry, key: str) -> bool:
    """True if already done, else remembers it."""
    done = entry.options.get(OPT_TIDIED, [])
    if key in done:
        return True
    hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_TIDIED: [*done, key]})
    return False


@callback
def _hide(hass: HomeAssistant, config_entry_id: str, keep: tuple[str, ...] = ()) -> None:
    reg = er.async_get(hass)
    for ent in er.async_entries_for_config_entry(reg, config_entry_id):
        if ent.hidden_by is None and not ent.unique_id.endswith(keep or ("\0",)):
            reg.async_update_entity(ent.entity_id, hidden_by=er.RegistryEntryHider.INTEGRATION)


@callback
def async_tidy_smarthrt(hass: HomeAssistant, entry: ConfigEntry, sid: str) -> None:
    if not _done(hass, entry, sid):
        _hide(hass, sid)


@callback
def async_tidy_own(hass: HomeAssistant, entry: ConfigEntry, fixed: dict[str, FixedRecovery]) -> None:
    """Entities created by an earlier version (new ones are hidden from the start), and area of
    a new fixed-duration recovery: that of its heater."""
    if not _done(hass, entry, OWN):
        _hide(hass, entry.entry_id, VISIBLE)
    devices, entities = dr.async_get(hass), er.async_get(hass)
    for sid, recovery in fixed.items():
        if _done(hass, entry, sid):
            continue
        switch = entities.async_get_entity_id("switch", DOMAIN, f"{DOMAIN}_{sid}_smart")
        device = devices.async_get(entities.async_get(switch).device_id) if switch else None
        heater = entities.async_get(recovery.heater)
        source = devices.async_get(heater.device_id) if heater and heater.device_id else None
        area = heater and (heater.area_id or (source and source.area_id))
        if device and area and not device.area_id:
            devices.async_update_device(device.id, area_id=area)


@callback
def async_untidy(hass: HomeAssistant) -> None:
    """Integration removed: the SmartHRT entities are shown again."""
    reg = er.async_get(hass)
    for ent in list(reg.entities.values()):
        if ent.platform == SMARTHRT_DOMAIN and ent.hidden_by is er.RegistryEntryHider.INTEGRATION:
            reg.async_update_entity(ent.entity_id, hidden_by=None)
