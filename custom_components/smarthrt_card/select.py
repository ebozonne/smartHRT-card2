"""Select: which phone's next_alarm sensor drives the target hour."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.components.sensor import SensorDeviceClass
from homeassistant.const import ATTR_DEVICE_CLASS
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import SOURCE_NONE
from .entity import SmartHRTCardEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities(AlarmSourceSelect(f) for f in entry.runtime_data.values())


def alarm_sensors(hass: HomeAssistant) -> list[str]:
    """Phone next-alarm sensors: timestamp sensors named *next_alarm (Companion app)."""
    return sorted(
        s.entity_id
        for s in hass.states.async_all("sensor")
        if "next_alarm" in s.entity_id
        and s.attributes.get(ATTR_DEVICE_CLASS) == SensorDeviceClass.TIMESTAMP
    )


class AlarmSourceSelect(SmartHRTCardEntity, SelectEntity):
    """Options: "none" + every phone next_alarm sensor currently known."""

    _attr_icon = "mdi:cellphone-sound"

    def __init__(self, follower) -> None:
        super().__init__(follower, "alarm_source")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        if self.follower.source is None:
            # New link: pre-select the phone when there is exactly one available.
            candidates = [s for s in alarm_sensors(self.hass)
                          if self.hass.states.get(s).state not in ("unavailable", "unknown")]
            if len(candidates) == 1:
                await self.follower.async_set_source(candidates[0])

    @property
    def options(self) -> list[str]:
        opts = [SOURCE_NONE, *alarm_sensors(self.hass)]
        if self.follower.source and self.follower.source not in opts:
            opts.append(self.follower.source)  # keep a currently missing phone visible
        return opts

    @property
    def current_option(self) -> str:
        return self.follower.source or SOURCE_NONE

    async def async_select_option(self, option: str) -> None:
        await self.follower.async_set_source(option)
