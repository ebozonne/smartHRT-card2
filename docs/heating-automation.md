# The heating automation

[Français](heating-automation.fr.md) | [English](heating-automation.md) · [← README](../README.md)

SmartHRT computes **when** to heat, it does not drive the heaters. One automation per room does. It is created from the card, with a blueprint installed and updated by the integration.

## Create or change it

1. On the card: ⚙, then **Automation** (administrators).
2. **SmartHRT automation**: choose one or more heaters (switch, pilot wire `select`, `climate`) and the options.
3. **Durations**, between the target hour and the stop: **−** and **+** set the heating after the target and the preheat, the bar shows the result. The two cannot overlap.
4. **Create the automation**. To correct it later: same button, then **Update the automation**.

<img src="../images/heating-automation.png" alt="Settings of the heating automation (example)" width="380">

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
| **Heating after the target** (option) | for M minutes (default 5) | Then the room keeps its heat for a while. "No": nothing after the target hour. At its maximum: until the stop |

If the target hour or the stop changes later (alarm, evening), the durations are kept. If they overlap, the preheat wins: the heating stays on until the stop.

**SmartHRT off**: the automation is disabled too. Nothing heats **nor stops** any more: a heater that is on stays on.

## What the card shows

| State | When |
|---|---|
| The one of SmartHRT | night and recovery; **ON** during the day while heating (preheat, after the target) |
| **Waiting** | during the day, heating stopped by the automation |
| **Off** | SmartHRT off |

This is what the automation did, not a measurement of the heater.

## Window contacts (option)

A window open for more than 5 minutes (adjustable) stops the heating, and the cooling of that night is not learned (RCth). The recovery is (RPth), if the window is closed before it starts. When it closes, heating resumes if the room should be heated at that time.

## When the button changes color (expert mode)

* **Blinking red**: SmartHRT is on, but its automation is off. Nothing will heat.
* **Orange**: the opposite, SmartHRT is off but its automation is still running.

## Appendix: write your own automation

On the card: ⚙ → **Automation** → **my own automation**, or `automation: automation.my_heating` in its YAML. The blueprint is enough in most cases.

The rules to follow:

* heat only when the SmartHRT switch is on; stop without condition;
* tell the card what has just been done, with `smarthrt_card.report_heating`; otherwise it shows ON all day;
* answer the `smarthrt_card_command` event, otherwise the orchestrator can neither stop nor heat this room;
* do not enable or disable the automation yourself: the integration does it with the SmartHRT switch.

The entities to put instead of the `<…>` are on the page of the SmartHRT device of the room (Settings → Devices & services → SmartHRT), among the hidden entities:

| In the template | Name of the entity |
|---|---|
| `<stop_hour_timestamp>` | Heating Stop Hour (sensor) |
| `<target_hour_timestamp>` | Target Hour (sensor) |
| `<smarthrt_state>` | Machine State |
| `<smart_switch>` | Smart Heating Mode |

Minimal template, without preheat, window or stop after the target:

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
          - action: smarthrt_card.report_heating
            data: {target_entity: switch.<smart_switch>, heating: true}
      - conditions: "{{ step == 'stop' }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.my_heater
          - action: smarthrt_card.report_heating
            data: {target_entity: switch.<smart_switch>, heating: false}
```

To try it: Developer tools → Actions, `smarthrt_card.heating_now` with `action: heat`, then `stop`. The heater must follow. During the day, the card goes from ON to Waiting.

| Action | Role |
|---|---|
| `smarthrt_card.heating_now` | stop or heat at once: `stop`, `heat`, `resume` (heats only within the heated period), `start_night` (starts the night), `stop_recovery` (stops the recovery in progress, once its RPth is learned) |
| `smarthrt_card.report_heating` | tell the card that the heating has just been switched on or off (display only) |
| `smarthrt_card.pause_learning` | do not learn from this night (window open, for instance) |
| `smarthrt_card.link_automation` | link an automation to a room without a card |

**With an AI**: give it the names of your entities, what you want, and these three links.

* [This page](https://github.com/ebozonne/smartHRT-card2/blob/main/docs/heating-automation.md): the rules and the template
* [The reference](https://github.com/ebozonne/smartHRT-card2/blob/main/docs/reference.md): fields, events, inner workings
* [The blueprint](https://raw.githubusercontent.com/ebozonne/smartHRT-card2/main/custom_components/smarthrt_card/blueprints/smarthrt_heating.yaml): a complete example, with preheat and windows
