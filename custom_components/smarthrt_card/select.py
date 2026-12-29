"""Selects: alarm driving the target hour (per link), house mode (orchestrator)."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.components.sensor import SensorDeviceClass
from homeassistant.const import ATTR_DEVICE_CLASS
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .const import DATA_HOUSE, DOMAIN, SMARTHRT_DOMAIN, SOURCE_NONE
from .entity import SmartHRTCardEntity
from .house import HouseEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities(AlarmSourceSelect(f) for f in entry.runtime_data.values())
    if house := hass.data.get(DATA_HOUSE):
        async_add_entities([HouseMode(house, "mode")])


def _alarm_rank(hass: HomeAssistant, entity_id: str) -> int:
    """0: Sleep as Android, 1: other alarm sensors (*next_alarm…), 2: any other timestamp."""
    state = hass.states.get(entity_id)
    package = str(state.attributes.get("Package", "")) if state else ""
    name = entity_id.lower()
    # Sleep as Android: its alarm reaches HA through the phone's next_alarm sensor
    if package.startswith("com.urbandroid.sleep") or "sleep_as_android" in name or "sleepasandroid" in name:
        return 0
    if "alarm" in name or "alarme" in name or "reveil" in name or "wake" in name:
        return 1
    return 2


def alarm_sensors(hass: HomeAssistant) -> list[str]:
    """Alarm sources: every timestamp sensor, alarm ones first.

    Sleep as Android first, then the other alarm sensors (the Companion app
    *_next_alarm also includes calendar reminders unless its allow list is set),
    then any other timestamp sensor (user templates, connected alarm clocks…).
    SmartHRT's own timestamp sensors are left out.
    """
    reg = er.async_get(hass)
    ids = []
    for s in hass.states.async_all("sensor"):
        if s.attributes.get(ATTR_DEVICE_CLASS) != SensorDeviceClass.TIMESTAMP:
            continue
        entry = reg.async_get(s.entity_id)
        if entry and entry.platform in (SMARTHRT_DOMAIN, DOMAIN):
            continue
        ids.append(s.entity_id)
    return sorted(ids, key=lambda eid: (_alarm_rank(hass, eid), eid))


class AlarmSourceSelect(SmartHRTCardEntity, SelectEntity):
    """Options: "none" + every timestamp sensor, alarm sensors first."""

    _attr_icon = "mdi:cellphone-sound"

    def __init__(self, follower) -> None:
        super().__init__(follower, "alarm_source")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        if self.follower.source is None:
            # New link: pre-select the alarm when there is exactly one alarm sensor
            # (Sleep as Android or *alarm*) available; never a generic timestamp.
            candidates = [s for s in alarm_sensors(self.hass)
                          if _alarm_rank(self.hass, s) < 2
                          and self.hass.states.get(s).state not in ("unavailable", "unknown")]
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


class HouseMode(HouseEntity, SelectEntity):
    _attr_icon = "mdi:home-account"

    @property
    def options(self) -> list[str]:
        return self.house.modes

    @property
    def extra_state_attributes(self) -> dict[str, list[str] | None]:
        return {"away": self.house.away}  # for the card

    @property
    def current_option(self) -> str:
        return self.house.mode

    async def async_select_option(self, option: str) -> None:
        self.house.choose_mode(option)
