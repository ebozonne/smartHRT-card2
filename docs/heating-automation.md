# The heating automation

[Français](heating-automation.fr.md) | [English](heating-automation.md) · [← README](../README.md)

SmartHRT computes **when** to heat, it does not drive the heaters. One automation per room does. It is created from the card, with a blueprint installed and updated by the integration.

## Create or change it

1. On the card: ⚙, then the **thermostat** button (administrators).
2. **SmartHRT automation**: choose one or more heaters (switch, pilot wire `select`, `climate`) and the options.
3. **Create the automation**. To correct it later: same button, then **Update the automation**.

## What it does

```text
  stop − N      stop            recovery        target     target + M
   │ PREHEAT     │ OFF             │ BOOST        │ NORMAL     │ OFF
───●─────────────●──── night ──────●──────────────●────────────●────→ time
```

| Step | When | Good to know |
|---|---|---|
| **Preheat** (option) | N minutes before the stop (default 30) | Recommended: the room starts the night fully warm, SmartHRT learns better. Only while learning 🧠 is on |
| **Stop** | at the stop hour of the card | |
| **Recovery** | computed by SmartHRT | boost heating until the target hour |
| **Target** | at the target hour | normal heating |
| **Stop after the target** (option) | M minutes later (default 5) | The room keeps its heat for a while. Turn it off if another schedule heats during the day |

**SmartHRT off**: the automation is disabled too. Nothing heats **nor stops** any more: a heater that is on stays on.

## Window contacts (option)

A window open for more than 5 minutes (adjustable) stops the heating, and the current night does not count for learning. When it closes, heating resumes if the room should be heated at that time.

## When the button changes color (expert mode)

* **Blinking red**: SmartHRT is on, but its automation is off. Nothing will heat.
* **Orange**: the opposite, SmartHRT is off but its automation is still running.

## Write your own automation

On the card: **thermostat** button → **my own automation**, or `automation: automation.my_heating` in its YAML. The rules to follow:

* heat only when the SmartHRT switch is on; stop without condition;
* answer the `smarthrt_card_command` event, otherwise the orchestrator can neither stop nor heat this room;
* do not enable or disable the automation yourself: the integration does it with the SmartHRT switch.

Template, with the entities of your SmartHRT instance instead of the `<…>`:

```yaml
alias: My heating (living room)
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

| Action | Role |
|---|---|
| `smarthrt_card.heating_now` | stop or heat at once: `stop`, `heat`, `resume` (heats only within the heated period), `start_night` (starts the night), `stop_recovery` (stops the recovery in progress, once its RPth is learned) |
| `smarthrt_card.pause_learning` | do not learn from this night (window open, for instance) |
| `smarthrt_card.link_automation` | link an automation to a room without a card |

Fields, events and inner workings: [reference.md](reference.md).
