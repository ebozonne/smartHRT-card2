"""Switch: SmartHRT target hour follows the phone's next alarm (state kept in entry options)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import SmartHRTCardConfigEntry
from .entity import SmartHRTCardEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: SmartHRTCardConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities(FollowAlarmSwitch(f) for f in entry.runtime_data.values())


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
