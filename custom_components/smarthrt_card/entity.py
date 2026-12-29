"""Base entity: one own device per alarm link, "SmartHRT alarm <room>".

The device uses this integration's identifiers (DOMAIN, <SmartHRT entry_id>), never the
SmartHRT ones: sharing another integration's identifiers made Home Assistant create
clone devices (bug found on 2026-11-28).
"""

from __future__ import annotations

from typing import Any

from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import ATTR_SMARTHRT_TARGET, DOMAIN
from .follower import AlarmFollower


class SmartHRTCardEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_entity_registry_visible_default = False  # shown by the card

    def __init__(self, follower: AlarmFollower, key: str) -> None:
        self.follower = follower
        self._attr_translation_key = key
        self._attr_unique_id = f"{DOMAIN}_{follower.smarthrt_entry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, follower.smarthrt_entry_id)},
            entry_type=DeviceEntryType.SERVICE,
            manufacturer="SmartHRT Card",
            model="Alarm link",
            translation_key="alarm_link",
            translation_placeholders={"room": follower.name},
        )

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        # Lets the card find its link without relying on (language-dependent) entity_ids.
        return {ATTR_SMARTHRT_TARGET: self.follower.target_entity_id}

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.follower.add_listener(self.async_write_ha_state))
