"""Constants for the SmartHRT Card integration."""

from datetime import timedelta

DOMAIN = "smarthrt_card"

# SmartHRT (CorentinBarban/SmartHRT) anchors: entities are resolved through the
# entity registry by unique_id = f"{config_entry_id}_{suffix}", never by entity_id
# (entity_ids depend on the UI language).
SMARTHRT_DOMAIN = "smarthrt"
SMARTHRT_UID_TARGET_HOUR = "target_hour"  # time.<p>_heure_cible / _target_hour
SMARTHRT_UID_MACHINE_STATE = "state"  # sensor.<p>_etat_machine / _machine_state

# Machine states during which the target hour must not be changed
# (a recovery is running toward the current target).
SMARTHRT_BUSY_STATES = ("recovery", "heating_process")

# Re-check delay after the target hour is reached ("after each recovery cycle"):
# lets SmartHRT run its own target-hour handler and the phone publish its next alarm.
RECHECK_AFTER_TARGET = timedelta(minutes=1)

# Select option meaning "no alarm source chosen".
SOURCE_NONE = "none"

# Config entry options: {"links": {<smarthrt entry_id>: {"enabled": bool, "source": str|None}}}
OPT_LINKS = "links"

# Service called by the card's ⏰ button.
SERVICE_LINK_ALARM = "link_alarm"
ATTR_TARGET_ENTITY = "target_entity"

# Attribute on the link entities so the card finds its link whatever the UI language.
ATTR_SMARTHRT_TARGET = "smarthrt_target_entity"

# Frontend (card) served by the integration.
FRONTEND_URL = "/smarthrt_card_static"
FRONTEND_MODULE = "smarthrt-card.js"
