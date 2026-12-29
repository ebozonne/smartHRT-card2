"""Repairs issue while the old smartHRT-card dashboard plugin is still installed.

The integration now provides the card; the plugin (any version, even 1.2.0 that
the card itself cannot detect) is no longer needed and may load an outdated card.
Checked at startup and then hourly, so the issue disappears once the plugin is removed.
"""

from __future__ import annotations

from datetime import timedelta
import logging
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started

from .const import DOMAIN, FRONTEND_URL

_LOGGER = logging.getLogger(__name__)

ISSUE_ID = "legacy_plugin_installed"
PLUGIN_HACS_URL = (
    "https://my.home-assistant.io/redirect/marketplace_repository/"
    "?owner=ebozonne&repository=smartHRT-card&category=plugin"
)


def _is_legacy_url(url: str) -> bool:
    return "smarthrt-card.js" in url.lower() and FRONTEND_URL not in url


async def _async_resource_urls(hass: HomeAssistant) -> list[str] | None:
    """Lovelace resource URLs, or None if they cannot be read (internal API)."""
    try:
        data: Any = hass.data.get("lovelace")
        resources = getattr(data, "resources", None)
        if resources is None and isinstance(data, dict):
            resources = data.get("resources")
        if resources is None:
            return None
        if hasattr(resources, "async_get_info"):
            await resources.async_get_info()  # ensures the storage collection is loaded
        return [str(item.get("url", "")) for item in resources.async_items()]
    except Exception:  # noqa: BLE001 - internal API, never break the integration
        _LOGGER.debug("Cannot read Lovelace resources", exc_info=True)
        return None


async def async_check_legacy_plugin(hass: HomeAssistant) -> None:
    urls = await _async_resource_urls(hass)
    if urls is None:
        return
    if any(_is_legacy_url(u) for u in urls):
        ir.async_create_issue(
            hass,
            DOMAIN,
            ISSUE_ID,
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING,
            translation_key=ISSUE_ID,
            learn_more_url=PLUGIN_HACS_URL,
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, ISSUE_ID)


@callback
def async_setup_legacy_check(hass: HomeAssistant) -> list:
    """Check once Home Assistant has started, then every hour. Returns unsubscribers."""

    async def _check(_now=None) -> None:
        await async_check_legacy_plugin(hass)

    return [
        async_at_started(hass, _check),
        async_track_time_interval(hass, _check, timedelta(hours=1)),
    ]
