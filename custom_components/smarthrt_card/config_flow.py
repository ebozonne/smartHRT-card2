"""Config flow: single entry, covers every SmartHRT instance automatically."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
    SubentryFlowResult,
)
from homeassistant.const import CONF_NAME
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_DURATION,
    CONF_HEATER,
    CONF_TARGET_HOUR,
    DOMAIN,
    SMARTHRT_DOMAIN,
    SUBENTRY_FIXED,
)
from .fixed_logic import MAX_MINUTES, MIN_MINUTES, STEP_MINUTES

# Links of the last screen
NEXT_STEPS = {
    "add_smarthrt": "/config/integrations/dashboard/add?domain=smarthrt",
    "dashboards": "/config/lovelace/dashboards",
    "card": "/config/integrations/integration/smarthrt_card",
}

HEATER_FIELDS = {
    vol.Required(CONF_NAME): selector.TextSelector(),
    vol.Required(CONF_HEATER): selector.EntitySelector(
        selector.EntitySelectorConfig(domain=["switch", "input_boolean"])
    ),
}
# Then changed with the entities of the recovery (or its card)
HOUR_FIELDS = {
    vol.Required(CONF_TARGET_HOUR, default="06:00:00"): selector.TimeSelector(),
    vol.Required(CONF_DURATION, default=240): selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=MIN_MINUTES, max=MAX_MINUTES, step=STEP_MINUTES, unit_of_measurement="min",
            mode=selector.NumberSelectorMode.BOX,
        )
    ),
}


class SmartHRTCardConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, config_entry: ConfigEntry) -> dict[str, type[ConfigSubentryFlow]]:
        return {SUBENTRY_FIXED: FixedRecoveryFlow}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            # Any order works, and a water heater needs no SmartHRT: the last screen says what is next
            ready = bool(self.hass.config_entries.async_entries(SMARTHRT_DOMAIN))
            return self.async_create_entry(
                title="SmartHRT Card", data={}, description="default" if ready else "no_smarthrt",
                description_placeholders=NEXT_STEPS,
            )
        return self.async_show_form(step_id="user")


class FixedRecoveryFlow(ConfigSubentryFlow):
    """Fixed-duration recovery: name, heater, target hour, duration."""

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        if user_input is not None:
            data = {**user_input, CONF_DURATION: int(user_input[CONF_DURATION])}
            return self.async_create_entry(title=data.pop(CONF_NAME), data=data)
        return self.async_show_form(step_id="user", data_schema=vol.Schema({**HEATER_FIELDS, **HOUR_FIELDS}))

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        entry, subentry = self._get_entry(), self._get_reconfigure_subentry()
        if user_input is not None:
            return self.async_update_and_abort(
                entry, subentry, title=user_input[CONF_NAME],
                data_updates={CONF_HEATER: user_input[CONF_HEATER]},
            )
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema(HEATER_FIELDS), {CONF_NAME: subentry.title, **subentry.data}
            ),
        )
