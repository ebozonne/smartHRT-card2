"""Number: heating duration of a fixed-duration recovery."""

from __future__ import annotations

from homeassistant.components.number import NumberDeviceClass, NumberEntity, NumberMode
from homeassistant.const import UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import DATA_FIXED
from .fixed import FixedEntity
from .fixed_logic import MAX_MINUTES, MIN_MINUTES, STEP_MINUTES


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    for sid, recovery in hass.data[DATA_FIXED].items():
        async_add_entities([Duration(recovery, "duration")], config_subentry_id=sid)


class Duration(FixedEntity, NumberEntity):
    _attr_icon = "mdi:timer-sand"
    _attr_device_class = NumberDeviceClass.DURATION
    _attr_mode = NumberMode.BOX
    _attr_native_min_value = MIN_MINUTES
    _attr_native_max_value = MAX_MINUTES
    _attr_native_step = STEP_MINUTES
    _attr_native_unit_of_measurement = UnitOfTime.MINUTES

    @property
    def native_value(self) -> int:
        return self.recovery.minutes

    async def async_set_native_value(self, value: float) -> None:
        await self.recovery.async_set(minutes=int(value))
