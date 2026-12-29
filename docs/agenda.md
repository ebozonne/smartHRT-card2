# Drive SmartHRT with Agenda

[Français](agenda.fr.md) | [English](agenda.md) · [← README](../README.md)

[Agenda](https://github.com/jolabs40/agenda-ha) is an independent integration by [jolabs40](https://github.com/jolabs40): a weekly calendar where you move blocks around. It can **replace** the orchestrator card. Agenda chooses **the days** each room is heated, SmartHRT keeps **the hours** and computes the recovery.

| | Orchestrator card | Agenda |
|---|---|---|
| Best for | a few modes shared by the whole house | a different schedule per room, public and school holidays |
| Changing a day | one slide, for the whole house | one block to move, room by room |
| Absence | Away mode and return date | absence mode, with an end date |

> [!IMPORTANT]
> **One or the other**, never both on the same rooms. If you move to Agenda, turn the orchestrator automation off.

## Before you start

* Agenda is installed ([its guide](https://github.com/jolabs40/agenda-ha#installation)).
* Each room already has its SmartHRT Card and [its heaters](../README.md#-set-up-a-single-recovery).
* SmartHRT Card 2 is version **2.3.0** or later (beta included).

## Example: the kitchen, warm from Monday to Friday

In SmartHRT: stop at 22:00, target at 06:30. Monday's recovery is prepared **on Sunday evening**: so the event starts the day before, right after the stop hour.

```text
 Sunday             Monday                              Tuesday
   22:00 22:05        ≈ 04:50      06:30      22:00 22:05
 ────●────●─────────────●────────────●──────────●─────●──────→
   stop   Agenda      recovery     target     stop    next
          switches on (computed)                      event
```

**1. Create the agenda**: **Agenda** panel → **New agenda**.

| Setting | Value |
|---|---|
| Agenda name | Kitchen |
| What the agenda controls | On / off |
| Controlled devices | the SmartHRT switch of the kitchen (`switch.kitchen_smart_heating_mode`), **not the heater** |
| Outside events | Off |

**2. Add the event**:

| Setting | Value |
|---|---|
| State | On |
| Start | Sunday 22:05 |
| End | **next day**, 22:05 |
| Repeat | every week: Sunday, Monday, Tuesday, Wednesday, Thursday |

**3. Stop the heating at the end**: in **End actions** of the same event. Without it, a heater that is on at that time would stay on.

```yaml
- action: smarthrt_card.heating_now
  data:
    target_entity: switch.kitchen_smart_heating_mode
    action: stop
```

That is all. Do the same for each room: for a living room heated at weekends, the event repeats on **Friday** and **Saturday** evenings.

## Every day

* **A Wednesday off**: the event to remove (kitchen) or add (living room) is the one of **Tuesday evening**.
* **Absence**: Agenda's **Away** button, with the end date. The rooms are switched off, and the next recovery is prepared even if the absence ends in the middle of the night. Leaving while the heaters are on: see [below](#leaving-while-heating-optional).
* **Stop hour changed on the card**: move the event too, Agenda does not follow it.
* **Room switched off by hand**: depending on the moment, it may stay off the next day too. Check its switch, or switch it on again before the night.

## Leaving while heating (optional)

Agenda does not run the end actions when an absence starts. To also stop the heaters that are already on:

```yaml
alias: Absence - heaters off
triggers:
  - trigger: state
    entity_id: switch.agenda_absence
    to: "on"
actions:
  - action: homeassistant.turn_off
    target:
      entity_id:
        - switch.kitchen_heater
        - switch.living_room_heater
```

For a pilot wire (`select`), choose its off or frost protection option instead.

## To avoid

* **Reach the setpoint on time** (Agenda's option for thermostats) on a heater already managed by SmartHRT: both would compute a head start.
* An event starting **before** the stop hour: the room would still be in its day. Keep 5 minutes in between.

Tested with Agenda 0.21.0, mostly in simulation.
