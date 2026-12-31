"""Climate entities: what Home Assistant's own dashboards (Climate page, areas) can show.

One per SmartHRT instance (on the SmartHRT device, so in its area), one per fixed-duration
recovery and one for the house (its presets are the modes of the orchestrator). They only
mirror the existing entities. Touching their tile opens the SmartHRT card itself: the
frontend renders the element named by the `custom_ui_more_info` attribute.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.climate import (
    ATTR_TEMPERATURE,
    ClimateEntity,
    ClimateEntityFeature,
    HVACAction,
    HVACMode,
)
from homeassistant.config_entries import SIGNAL_CONFIG_ENTRY_CHANGED, ConfigEntry, ConfigEntryChange, ConfigEntryState
from homeassistant.const import STATE_ON
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.event import async_track_state_change_event

from . import SmartHRTCardConfigEntry
from .const import (
    DATA_FIXED,
    DATA_HOUSE,
    DOMAIN,
    SIGNAL_ROOM_LINKS,
    SMARTHRT_DOMAIN,
    SMARTHRT_UID_INTERIOR,
    SMARTHRT_UID_MACHINE_STATE,
    SMARTHRT_UID_SETPOINT,
    SMARTHRT_UID_SMART_SWITCH,
)
from .fixed import FixedEntity
from .house import HouseEntity
from .tidy import async_tidy_smarthrt

MORE_INFO = "smarthrt-more-info"
ON_OFF = ClimateEntityFeature.TURN_ON | ClimateEntityFeature.TURN_OFF
ACTIONS = {"heating_process": HVACAction.PREHEATING, "heating_on": HVACAction.HEATING}


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    known: set[str] = set()

    @callback
    def add(smarthrt: ConfigEntry) -> None:
        if smarthrt.entry_id not in known and RoomClimate.find(hass, smarthrt.entry_id, "switch", SMARTHRT_UID_SMART_SWITCH):
            known.add(smarthrt.entry_id)
            async_add_entities([RoomClimate(hass, smarthrt.entry_id)])
            async_tidy_smarthrt(hass, entry, smarthrt.entry_id)

    @callback
    def changed(change: ConfigEntryChange, smarthrt: ConfigEntry) -> None:
        """SmartHRT instance added or removed later."""
        if smarthrt.domain != SMARTHRT_DOMAIN:
            return
        if change is ConfigEntryChange.REMOVED:
            known.discard(smarthrt.entry_id)
            reg = er.async_get(hass)
            if eid := reg.async_get_entity_id("climate", DOMAIN, f"{DOMAIN}_{smarthrt.entry_id}_climate"):
                reg.async_remove(eid)
        elif smarthrt.state is ConfigEntryState.LOADED:
            add(smarthrt)

    for smarthrt in hass.config_entries.async_entries(SMARTHRT_DOMAIN):
        add(smarthrt)
    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_CONFIG_ENTRY_CHANGED, changed))

    if house := hass.data.get(DATA_HOUSE):
        async_add_entities([HouseClimate(house, "climate")])
    for sid, recovery in hass.data[DATA_FIXED].items():
        async_add_entities([FixedClimate(recovery, "climate")], config_subentry_id=sid)


class CardClimate(ClimateEntity):
    """On/off (auto = the recoveries are managed), opened as a SmartHRT card."""

    _attr_name = None  # name of the device
    _attr_entity_registry_visible_default = True
    _attr_hvac_modes = [HVACMode.OFF, HVACMode.AUTO]
    _attr_supported_features = ON_OFF
    _unrecorded_attributes = frozenset({"custom_ui_more_info", "smarthrt_card", "heating", "heating_reported", "automation"})
    card = "smarthrt-card"

    @property
    def temperature_unit(self) -> str:
        return self.hass.config.units.temperature_unit

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"custom_ui_more_info": MORE_INFO, "smarthrt_card": self.card}

    async def async_turn_on(self) -> None:
        await self.async_set_hvac_mode(HVACMode.AUTO)

    async def async_turn_off(self) -> None:
        await self.async_set_hvac_mode(HVACMode.OFF)


class RoomClimate(CardClimate):
    """Mirror of one SmartHRT instance: smart switch, setpoint, temperature, state."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_icon = "mdi:home-thermometer"

    @staticmethod
    def find(hass: HomeAssistant, sid: str, domain: str, suffix: str) -> str | None:
        return er.async_get(hass).async_get_entity_id(domain, SMARTHRT_DOMAIN, f"{sid}_{suffix}")

    def __init__(self, hass: HomeAssistant, sid: str) -> None:
        self._attr_unique_id = f"{DOMAIN}_{sid}_climate"
        self._sid = sid
        self._switch = self.find(hass, sid, "switch", SMARTHRT_UID_SMART_SWITCH)
        self._setpoint = self.find(hass, sid, "number", SMARTHRT_UID_SETPOINT)
        self._interior = self.find(hass, sid, "sensor", SMARTHRT_UID_INTERIOR)
        self._machine = self.find(hass, sid, "sensor", SMARTHRT_UID_MACHINE_STATE)
        # Linked to the SmartHRT device like Home Assistant helpers do: neither its identifiers
        # nor its config entry are shared (that would create clone devices)
        self.device_entry = dr.async_get(hass).async_get(er.async_get(hass).async_get(self._switch).device_id)
        if self._setpoint:
            self._attr_supported_features = ON_OFF | ClimateEntityFeature.TARGET_TEMPERATURE

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        sources = [e for e in (self._switch, self._setpoint, self._interior, self._machine) if e]
        self.async_on_remove(async_track_state_change_event(self.hass, sources, self._on_source))
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_ROOM_LINKS, self._on_source))

    @callback
    def _on_source(self, _event: Any = None) -> None:
        self.async_write_ha_state()

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Also what the cards need: is a heater connected, is it heating, which automation was chosen."""
        links = self.hass.data.get(f"{DOMAIN}_room_links")
        return {
            **super().extra_state_attributes,
            "heating": links.heating_status(self._sid) if links else None,
            "heating_reported": links.heating_reported(self._sid) if links else None,
            "automation": links.explicit.get(self._sid) if links else None,
        }

    def _value(self, entity_id: str | None) -> str | None:
        state = self.hass.states.get(entity_id) if entity_id else None
        return state.state if state and state.state not in ("unknown", "unavailable") else None

    def _float(self, entity_id: str | None) -> float | None:
        try:
            return float(self._value(entity_id))
        except (TypeError, ValueError):
            return None

    def _limit(self, key: str, default: float) -> float:
        state = self.hass.states.get(self._setpoint) if self._setpoint else None
        return state.attributes.get(key, default) if state else default

    @property
    def available(self) -> bool:
        return self._value(self._switch) is not None

    @property
    def hvac_mode(self) -> HVACMode:
        return HVACMode.AUTO if self._value(self._switch) == STATE_ON else HVACMode.OFF

    @property
    def hvac_action(self) -> HVACAction:
        if self.hvac_mode is HVACMode.OFF:
            return HVACAction.OFF
        machine = self._value(self._machine)
        links = self.hass.data.get(f"{DOMAIN}_room_links")
        if machine == "heating_on" and links and links.heating_reported(self._sid) is False:
            return HVACAction.IDLE  # SmartHRT stays in heating_on all day, heaters on or off
        return ACTIONS.get(machine, HVACAction.IDLE)

    @property
    def current_temperature(self) -> float | None:
        return self._float(self._interior)

    @property
    def target_temperature(self) -> float | None:
        return self._float(self._setpoint)

    @property
    def min_temp(self) -> float:
        return self._limit("min", super().min_temp)

    @property
    def max_temp(self) -> float:
        return self._limit("max", super().max_temp)

    @property
    def target_temperature_step(self) -> float:
        return self._limit("step", 0.5)

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        await self.hass.services.async_call(
            "switch", "turn_off" if hvac_mode is HVACMode.OFF else "turn_on",
            {"entity_id": self._switch}, blocking=True, context=self._context,
        )

    async def async_set_temperature(self, **kwargs: Any) -> None:
        if (value := kwargs.get(ATTR_TEMPERATURE)) is not None:
            await self.hass.services.async_call(
                "number", "set_value", {"entity_id": self._setpoint, "value": value},
                blocking=True, context=self._context,
            )


class FixedClimate(CardClimate, FixedEntity):
    _attr_icon = "mdi:water-boiler"

    @property
    def hvac_mode(self) -> HVACMode:
        return HVACMode.AUTO if self.recovery.enabled else HVACMode.OFF

    @property
    def hvac_action(self) -> HVACAction:
        if not self.recovery.enabled:
            return HVACAction.OFF
        return HVACAction.HEATING if self.recovery.active else HVACAction.IDLE

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        await self.recovery.async_set(enabled=hvac_mode is not HVACMode.OFF)


class HouseClimate(CardClimate, HouseEntity):
    """The modes of the orchestrator, as presets."""

    _attr_icon = "mdi:home-account"
    _attr_hvac_modes = [HVACMode.AUTO]
    _attr_hvac_mode = HVACMode.AUTO
    _attr_supported_features = ClimateEntityFeature.PRESET_MODE
    card = "smarthrt-orchestrator-card"

    @property
    def preset_modes(self) -> list[str]:
        return self.house.modes

    @property
    def preset_mode(self) -> str:
        return self.house.mode

    async def async_set_hvac_mode(self, hvac_mode: HVACMode) -> None:
        """Only one."""

    async def async_set_preset_mode(self, preset_mode: str) -> None:
        self.house.choose_mode(preset_mode)
