"""Date: return to the typical week."""

from __future__ import annotations

from datetime import date

from homeassistant.components.date import DateEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import DATA_HOUSE
from .house import HouseEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    if house := hass.data.get(DATA_HOUSE):
        async_add_entities([ReturnDate(house, "return_date")])


class ReturnDate(HouseEntity, DateEntity):
    _attr_icon = "mdi:calendar-arrow-left"

    @property
    def native_value(self) -> date | None:
        return self.house.back

    async def async_set_value(self, value: date) -> None:
        self.house.choose_date(value)
