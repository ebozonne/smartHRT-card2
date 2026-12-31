"""Constants for the SmartHRT Card integration."""

from datetime import timedelta

DOMAIN = "smarthrt_card"
SIGNAL_ROOM_LINKS = f"{DOMAIN}_room_links_changed"  # automation of a room added, removed, on or off

# SmartHRT (CorentinBarban/SmartHRT) anchors: entities are resolved through the
# entity registry by unique_id = f"{config_entry_id}_{suffix}", never by entity_id
# (entity_ids depend on the UI language).
SMARTHRT_DOMAIN = "smarthrt"
SMARTHRT_UID_TARGET_HOUR = "target_hour"  # time.<p>_heure_cible / _target_hour
SMARTHRT_UID_SETPOINT = "setpoint"  # number.<p>_consigne
SMARTHRT_UID_INTERIOR = "interior_temp"  # sensor.<p>_temperature_interieure
SMARTHRT_UID_MACHINE_STATE = "state"  # sensor.<p>_etat_machine / _machine_state
SMARTHRT_UID_STOP_HOUR = "recoverycalc_hour"  # time.<p>_heure_coupure_chauffage
SMARTHRT_UID_ADAPTIVE_SWITCH = "adaptive_mode"  # switch.<p>_mode_adaptatif
SMARTHRT_UID_SMART_SWITCH = "smartheating_mode"  # switch.<p>_mode_chauffage_intelligent

# Machine states during which the target hour must not be changed
# (a recovery is running toward the current target).
SMARTHRT_BUSY_STATES = ("recovery", "heating_process")

# Re-check delay after the target hour is reached ("after each recovery cycle"):
# lets SmartHRT run its own target-hour handler and the phone publish its next alarm.
RECHECK_AFTER_TARGET = timedelta(minutes=1)

# Select option meaning "no alarm source chosen".
SOURCE_NONE = "none"

# Config entry options: {"links": {<smarthrt entry_id>: {"enabled": bool, "source": str|None,
#                                                       "default_time": "HH:MM:SS"|None}}}
OPT_LINKS = "links"

# Room heating automation link {<smarthrt entry_id>: automation entity_id} (card option).
OPT_AUTOMATIONS = "automations"
# Bundled blueprint, as referenced by automations created from it.
BLUEPRINT_PATH = "smarthrt_card/smarthrt_heating.yaml"
# Event asking the room automation to apply a step now: {smart_switch, automation, action}.
EVENT_COMMAND = "smarthrt_card_command"
# Fired for each SmartHRT instance, on or off, just after its heating stop hour.
EVENT_NIGHT = "smarthrt_card_night"
SERVICE_LINK_AUTOMATION = "link_automation"
SERVICE_HEATING_NOW = "heating_now"
SERVICE_CYCLE_DAYS = "cycle_days"
# Learning paused until the end of the current cycle: [<smarthrt entry_id>, ...]
OPT_LEARNING_PAUSED = "learning_paused"
SERVICE_PAUSE_LEARNING = "pause_learning"
# Last thing the room automation said it did: {<smarthrt entry_id>: heating or not}
OPT_HEATING_REPORTED = "heating_reported"
SERVICE_REPORT_HEATING = "report_heating"
ATTR_AUTOMATION = "automation"
ATTR_ACTION = "action"
# resume = heat only between the target hour and the stop hour (day-time arrival)
COMMAND_ACTIONS = ("stop", "heat", "resume", "start_night", "stop_recovery")

# House mode and return date (orchestrator): {"modes": [...], "mode": str,
#                                             "return_date": "YYYY-MM-DD"|None, "auto": bool,
#   "evening": [<smarthrt entry_id>, ...], "evening_hours": {<smarthrt entry_id>: normal stop hour},
#   "evening_end": ISO datetime|None, "evening_enabled": bool, "evening_stop": postponed stop hour,
#   "away": [absence modes, the permanent one first; one missing from "modes" is disabled]|None}
OPT_HOUSE = "house"
HOUSE_ID = "house"  # device identifier
DATA_HOUSE = f"{DOMAIN}_house"
ORCHESTRATOR_PATH = "smarthrt_card/smarthrt_orchestrator.yaml"
SERVICE_SET_MODES = "set_modes"
ATTR_MODES = "modes"
ATTR_MODE = "mode"
ATTR_RETURN_DATE = "return_date"
ATTR_EVENING = "evening"
ATTR_EVENING_ENABLED = "evening_enabled"
ATTR_EVENING_STOP = "evening_stop"
ATTR_AWAY = "away"

# Instances whose entities were already hidden (tidy.py): [<smarthrt entry_id>, <subentry_id>, "own"]
OPT_TIDIED = "tidied"

# Fixed-duration recovery (fixed.py): one config subentry each, with its state.
SUBENTRY_FIXED = "fixed_recovery"
DATA_FIXED = f"{DOMAIN}_fixed"  # {subentry_id: FixedRecovery}
SERVICE_ADD_FIXED = "add_fixed_recovery"
CONF_HEATER = "heater"
CONF_TARGET_HOUR = "target_hour"
CONF_DURATION = "duration"  # minutes
CONF_ENABLED = "enabled"
CONF_HEATING = "heating"
CONF_SKIP = "skip"  # target hour (ISO) of the heating stopped by the user

# Service called by the card's ⏰ button.
SERVICE_LINK_ALARM = "link_alarm"
ATTR_TARGET_ENTITY = "target_entity"

# Attribute on the link entities so the card finds its link whatever the UI language.
ATTR_SMARTHRT_TARGET = "smarthrt_target_entity"

# Frontend (card) served by the integration.
FRONTEND_URL = "/smarthrt_card_static"
FRONTEND_MODULE = "smarthrt-card.js"
