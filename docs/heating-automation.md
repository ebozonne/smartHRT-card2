# Heating automation: contract, blueprint, custom automations

Reference for developers and for anyone writing their own room automation. User setup is in the [README](../README.md#-heating-automation).

SmartHRT computes **when** to heat. One automation per room drives the heaters. The SmartHRT Card integration links each SmartHRT instance to its room automation and keeps both in step.

## The contract

| Rule | Where |
|------|-------|
| SmartHRT on/off = the smart heating switch of the instance (`switch.<prefix>_mode_chauffage_intelligent`, unique id `<entry_id>_smartheating_mode`) | SmartHRT |
| When that switch goes **on → off**, the room automation is disabled (`automation.turn_off` with `stop_actions: true`); **off → on** enables it | integration, `room_link.py` |
| The sync applies whatever changed the switch: the card, a script, a presence mode, voice | integration |
| `unavailable` / `unknown` transitions (startup, restore) never touch the automation | integration |
| `smarthrt_card.heating_now` asks the room automation to stop or heat at once | integration → event → automation |

Consequence: **SmartHRT off = nothing heats nor stops the room.** Turning the heaters off is up to the user (or to `heating_now: stop` before switching off).

### Which automation is the room automation

1. The automation set in the card option `automation: automation.my_heating`. The card registers it with the `link_automation` service when it loads and when its switch is used; the link is stored in the integration options (`automations`: SmartHRT entry id → automation entity id).
2. Else the automation created from the bundled blueprint `smarthrt_card/smarthrt_heating.yaml` whose `smart_switch` input is this instance's switch.
3. Else none: the switch changes nothing else, `heating_now` logs a warning.

`automation: none` on the card removes the explicit link, so rule 2 applies again.

## Services

### `smarthrt_card.link_automation`

| Field | Required | Value |
|-------|----------|-------|
| `target_entity` | yes | any entity of the SmartHRT instance |
| `automation` | no | automation entity id; empty or `none` = back to the blueprint automation |

Stores only on change. Called by the card; useful in YAML for a room without a card.

### `smarthrt_card.heating_now`

| Field | Required | Value |
|-------|----------|-------|
| `target_entity` | yes | one or more entities of SmartHRT instances |
| `action` | yes | `stop`, `heat`, `resume` (= `heat` only between the target hour and the heating stop hour of the instance, else nothing), or `start_night` (only between the stop hour and the target hour: starts a new SmartHRT night cycle; no event, no heater involved) |

Fires the event below if the room automation exists and is **on** (if the smart switch was just switched on, waits up to 3 s for the sync to enable it), then waits (10 s max) until the automation has no run in progress, so a caller can switch SmartHRT off right after:

```yaml
- action: smarthrt_card.heating_now
  data:
    target_entity: switch.salon_mode_chauffage_intelligent
    action: stop
- action: switch.turn_off
  target:
    entity_id: switch.salon_mode_chauffage_intelligent
```

### `smarthrt_card.pause_learning`

| Field | Required | Value |
|-------|----------|-------|
| `target_entity` | yes | one or more entities of SmartHRT instances |

Switches the adaptive mode off for the current cycle, so that a disturbed night (window left open) does not skew RCth or RPth. The integration switches it back on when SmartHRT enters `heating_on`, or at startup if the cycle ended meanwhile. Nothing happens if the adaptive mode was already off; switching it on by hand cancels the pause. Paused instances are stored in the integration options (`learning_paused`).

### `smarthrt_card.cycle_days`

Returns `{"days": {<target_entity>: "YYYY-MM-DD"}}`: the day each SmartHRT instance works for, i.e. the day of its next target hour between its stop hour and its target hour, else today. Response only.

## Event `smarthrt_card_command`

```yaml
event_type: smarthrt_card_command
data:
  smart_switch: switch.salon_mode_chauffage_intelligent   # filter on this
  automation: automation.smarthrt_heating_salon          # the resolved room automation
  action: stop                                           # stop | heat
```

The event is fired for every command; each automation filters on `smart_switch` (or `automation`).

## Event `smarthrt_card_night`

Fired 30 s after the heating stop hour of each SmartHRT instance, on or off. Data: `smart_switch`.

## Bundled blueprint

File: `custom_components/smarthrt_card/blueprints/smarthrt_heating.yaml`, copied to `/config/blueprints/automation/smarthrt_card/` at each setup of the integration (replaced on update: copy it under another name to customize it). Mode `parallel`, max 10: the M-minute delay after the target hour holds back neither a window nor a command.

| Trigger id | When | Action |
|------------|------|--------|
| `preheat` | stop hour − N min | normal heating, if preheat on and adaptive mode on |
| `stop_night` | stop hour | stop |
| `recovery` | SmartHRT state → `heating_process` | boost |
| `target` | target hour | normal heating, then stop after M min if enabled |
| `command` | event `smarthrt_card_command` for this smart switch | `heat` → normal heating, `stop` → stop |
| `window_open` | a contact of `window_sensors` on for `window_delay` min | stop; `pause_learning` if between the stop hour and the end of the recovery |
| `window_closed` | contact on → off after an opening longer than the delay, no other window open | boost if `heating_process`; normal heating if the room should be heated at that time; else nothing |

- Heating (normal or boost) needs `heating_allowed`: smart switch on, no window open longer than the delay, and the optional main switch in the expected state. `heat` follows the same rule.
- Stops always apply while the automation is on.
- Heater types: `switch` / `input_boolean` (on/off), pilot wire `select` (options per step), `climate` (`hvac_mode` heat/off, optional presets).
- Window still open at the stop hour: learning is paused for the night.
- A command sent during the M-minute delay runs at once, but the delayed stop still applies at its end; `heating_now` waits 10 s at most.

## Orchestrator blueprint (presence modes)

File: `blueprints/smarthrt_orchestrator.yaml`, installed next to the heating blueprint. One automation for the house:

- input: a mode selector (`input_select` / `select`), up to 4 modes, each = an option name + the smart switches of the SmartHRT instances on in that mode;
- optional: the usual days of each mode (typical week) and a return date (`input_datetime` date or `date` entity: first day that follows the typical week again).

**One rule**: an instance is on if the day it works for needs it.

- That day (`cycle_days`) is the day of its next target hour between its stop hour and its target hour, else today.
- Mode of a day: the current mode before the return date, then the typical week. Without a return date or usual days: the current mode. A mode not listed (e.g. away) uses no instance.

The rule is asked:

| Trigger | For | Then |
|---------|-----|------|
| `smarthrt_card_night` event: 30 s after the stop hour of an instance, whatever the hour | that instance, only if the mode of its next day differs from the current one (an instance switched off by hand stays off) | switched on or off, `start_night` |
| mode or return date changed | all | `heating_now: stop` for those switched off (option), `start_night` and `heating_now: resume` (option) for those switched on |
| Home Assistant start | all | switched on or off, `start_night`; no heater stopped nor heated |

Example, typical week work / home, Sunday: the kitchen instance (work, stop 22:00) is switched on at 22:00:30 and prepares Monday; the day zone instance (home, stop 23:00) keeps heating until 23:00, then is switched off. The mode itself may change later, at midnight: nothing is left to switch.

Why `start_night`: SmartHRT enters the night at the stop hour only if it is on at that time. An instance switched on later keeps its old state and schedules no recovery.

It replaces a hand-written router (lists of heaters and automations): the integration does the rest (automation sync, room heaters through each room automation).

## Template for a custom automation

Set `automation: automation.my_heating` on the card (or call `link_automation`), then follow this skeleton. Replace the `<…>` placeholders by the entities of your SmartHRT instance (the same ones the blueprint asks for: two timestamp sensors, the state sensor, the smart switch) and `switch.my_heater` by your heaters.

```yaml
alias: My heating (salon)
mode: queued
triggers:
  - trigger: time
    at: sensor.<stop_hour_timestamp>
    id: stop
  - trigger: state
    entity_id: sensor.<smarthrt_state>
    to: heating_process                             # recovery
    id: boost
  - trigger: time
    at: sensor.<target_hour_timestamp>
    id: heat
  - trigger: event
    event_type: smarthrt_card_command
    event_data:
      smart_switch: switch.<smart_switch>
    id: command
variables:
  step: >-
    {{ trigger.event.data.action if trigger.id == 'command' else trigger.id }}
actions:
  - choose:
      - conditions:
          - "{{ step in ['heat', 'boost'] }}"
          - condition: state
            entity_id: switch.<smart_switch>
            state: "on"
        sequence:
          - action: switch.turn_on
            target:
              entity_id: switch.my_heater
      - conditions: "{{ step == 'stop' }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.my_heater
```

Rules to keep:

- heat only when the smart switch is on; stop without condition;
- handle the `command` trigger, otherwise `heating_now` does nothing for this room;
- window contacts: stop the heaters, block heating while a window is open, and call `smarthrt_card.pause_learning` if it happens at night or during the recovery;
- do not enable or disable the automation yourself from inside it: the integration does it with the smart switch.

## Card side

- The card switch only toggles the smart switch; the integration syncs the automation.
- Expert mode: when SmartHRT is on and its room automation is off, the automation button blinks red (`mdi:robot-off`), a sign that something disabled it by hand.

## Code map

| File | Role |
|------|------|
| `room_link.py` | `RoomLinks`: resolution, switch tracking, `async_link`, `async_command`, `async_pause_learning` and its restore, `cycle_day`, `_track_stops` (night event) |
| `__init__.py` | services `link_automation`, `heating_now`, `pause_learning`, `cycle_days`; persistence of `automations` and `learning_paused` |
| `const.py` | `OPT_AUTOMATIONS`, `OPT_LEARNING_PAUSED`, `BLUEPRINT_PATH`, `EVENT_COMMAND`, `COMMAND_ACTIONS` |
| `blueprints/smarthrt_heating.yaml` | bundled blueprint, `command` and window triggers |
| `blueprints/smarthrt_orchestrator.yaml` | presence modes → SmartHRT on/off, typical week and return date, `heating_now` stop / start_night / resume |
| `frontend/smarthrt-card.js` | `_syncAutomationLink()`, `_linkedAutomation()`, `auto-off` warning |
