"""Time: target hour of a fixed-duration recovery."""

from __future__ import annotations

from datetime import time

from homeassistant.components.time import TimeEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import DATA_FIXED
from .fixed import FixedEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    for sid, recovery in hass.data[DATA_FIXED].items():
        async_add_entities([TargetHour(recovery, "target_hour")], config_subentry_id=sid)


class TargetHour(FixedEntity, TimeEntity):
    _attr_icon = "mdi:target"

    @property
    def native_value(self) -> time:
        return self.recovery.target

    async def async_set_value(self, value: time) -> None:
        await self.recovery.async_set(target=value)
