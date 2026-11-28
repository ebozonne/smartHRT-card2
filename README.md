# SmartHRT Card 2

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

> **Beta.** This integration replaces the [smartHRT-card](https://github.com/ebozonne/smartHRT-card) dashboard plugin. It provides the same card, plus the ⏰ alarm link.

A Home Assistant integration for [SmartHRT](https://github.com/CorentinBarban/SmartHRT) (smart heating recovery). It provides:

- **The SmartHRT card** (`custom:smarthrt-card`), loaded automatically: no Lovelace resource to declare.
- **A visual editor**: pick the SmartHRT instance from a list, set the name, the temperature range and the expert chart history.
- **The ⏰ alarm link**: the target hour of a room follows the next alarm of a phone (Home Assistant Companion app `*_next_alarm` sensor).

## Requirements

- Home Assistant 2026.2 or newer.
- [SmartHRT](https://github.com/CorentinBarban/SmartHRT) installed and configured (one instance per room).
- For the alarm link: the Home Assistant Companion app on the phone, with the *Next alarm* sensor enabled.

## Installation (HACS)

1. HACS → ⋮ → **Custom repositories**: add `https://github.com/ebozonne/smartHRT-card2` with the type **Integration**.
2. Download **SmartHRT Card 2**, then restart Home Assistant.
3. **Settings → Devices & services → Add integration → SmartHRT Card**. Nothing else is created at this step.

### Coming from the smartHRT-card plugin

1. Install this integration (steps above).
2. HACS: remove the old **SmartHRT Card** dashboard plugin, then reload the page.

Your dashboards keep working unchanged: the card type is still `custom:smarthrt-card`, and `prefix:` configurations are still accepted.

## Card

Add a card from the dashboard editor (**SmartHRT Card**) and pick the SmartHRT instance, or in YAML:

```yaml
type: custom:smarthrt-card
device_id: <SmartHRT device>   # set by the visual editor
name: Bathroom                  # optional, default: device name
min_temp: 13                    # optional
max_temp: 26                    # optional
history_days: 10                # optional, expert chart window
alarm: true                     # optional, show the ⏰ alarm link button
```

The legacy form `prefix: sdb` (entity_id prefix of the SmartHRT instance) still works.

## ⏰ Alarm link

1. On the card, open **🎯 Target**, then press **⏰ Alarm**.
2. A device **SmartHRT alarm <room>** is created, with:
   - a switch **Target follows alarm**;
   - a select **Alarm source**: the phone's `*_next_alarm` sensor (pre-selected when there is only one phone).
3. Press ⏰ again to switch the link on or off. Delete the device to remove the link.

Rules:

- The target hour is updated when the phone's next alarm changes, and one minute after each target hour (after each recovery cycle), so an alarm set days in advance is picked up the day before.
- Only an alarm for today or tomorrow is used. Without such an alarm, the last target hour is kept.
- Nothing changes while a recovery is running.

## License

See [LICENSE](LICENSE).
