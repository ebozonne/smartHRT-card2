"""Switches: target hour follows the phone's next alarm (per link), evening (orchestrator),
fixed-duration recovery on/off."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import DATA_FIXED, DATA_HOUSE, SMARTHRT_DOMAIN, SMARTHRT_UID_SMART_SWITCH
from .entity import SmartHRTCardEntity
from .fixed import FixedEntity
from .fixed_logic import next_window
from .house import HouseEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities(FollowAlarmSwitch(f) for f in entry.runtime_data.values())
    if house := hass.data.get(DATA_HOUSE):
        async_add_entities([Evening(house, "evening")])
    for sid, recovery in hass.data[DATA_FIXED].items():
        async_add_entities([FixedSwitch(recovery, "smart")], config_subentry_id=sid)


class FollowAlarmSwitch(SmartHRTCardEntity, SwitchEntity):
    """On = the target hour is driven by the selected next_alarm sensor."""

    _attr_icon = "mdi:alarm"

    def __init__(self, follower) -> None:
        super().__init__(follower, "follow_alarm")

    @property
    def is_on(self) -> bool:
        return self.follower.enabled

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        # Diagnostics (source, last decision) + link key for the card.
        return {
            **super().extra_state_attributes,
            "alarm_source": self.follower.source,
            "default_time": self.follower.default_time,
            **self.follower.status,
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.follower.async_set_enabled(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.follower.async_set_enabled(False)


class Evening(HouseEntity, SwitchEntity):
    """On = stop hours of the chosen instances postponed for this evening."""

    _attr_icon = "mdi:glass-cocktail"
    _attr_entity_registry_visible_default = True

    @property
    def is_on(self) -> bool:
        return bool(self.house.evening_hours)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        # From the registry: the room links do not exist yet when the first state is written
        reg = er.async_get(self.hass)
        rooms = [
            reg.async_get_entity_id("switch", SMARTHRT_DOMAIN, f"{sid}_{SMARTHRT_UID_SMART_SWITCH}")
            for sid in self.house.evening_rooms
        ]
        # For the card
        return {"enabled": self.house.evening_enabled, "stop": self.house.evening_stop[:5], "smarthrt": [s for s in rooms if s]}

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.house.async_evening_on()

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.house.async_evening_off()


class FixedSwitch(FixedEntity, SwitchEntity):
    """On = heats before each target hour."""

    _attr_name = None  # name of the device
    _attr_icon = "mdi:water-boiler"

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.recovery.switch_id = self.entity_id

    @property
    def is_on(self) -> bool:
        return self.recovery.enabled

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        r = self.recovery
        # Stopped by the user: the next heating is the one of the next day
        start, end = next_window(r.end, r.target, r.minutes) if r.skip == r.end else (r.start, r.end)
        return {
            "heater": r.heater, "heating": r.active, "start": start.isoformat(), "target": end.isoformat(),
            "retries": max(r.attempts - 1, 0), "fault": r.fault,
        }

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.recovery.async_set(enabled=True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.recovery.async_set(enabled=False)
