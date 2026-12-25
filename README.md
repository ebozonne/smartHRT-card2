[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Status](https://img.shields.io/badge/status-stable-brightgreen.svg)

# SmartHRT Card 2

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

> [!IMPORTANT]
> This integration replaces the [smartHRT-card](https://github.com/ebozonne/smartHRT-card) dashboard plugin. It provides the same card, plus the ⏰ **alarm link**: the target hour of a room follows your phone's next alarm.

---

🙏 **Acknowledgments to [@CorentinBarban](https://github.com/CorentinBarban)**: author of the [SmartHRT fork](https://github.com/CorentinBarban/SmartHRT) for which this card is designed.

A Home Assistant integration to control and monitor heating recovery (boost) cycles with [SmartHRT](https://github.com/CorentinBarban/SmartHRT), one card per room.

🛠️ **Prerequisite**: install and configure [SmartHRT](https://github.com/CorentinBarban/SmartHRT) first (one instance per room).

## 📸 Screenshots

![Main interface and expert mode (RCth analysis)](images/smarthrt-card-lovelace.png)

## ✨ Features

* **Card included**: the card is loaded by the integration. Nothing to declare in the Lovelace resources, no version to bump after an update.
* **Visual editor**: pick the SmartHRT instance from a list, set the name, the temperature range and the expert chart history. No YAML needed.
* **⏰ Alarm link**: the target hour follows a next alarm (phone with the Home Assistant Companion app, Sleep as Android, or any timestamp sensor), room by room.
* **🔥 Heating automation**: SmartHRT computes when to heat, this automation drives the heaters of the room. Created from the card, nothing to type.
* **Intuitive control**: touch-friendly arc to adjust the target temperature setpoint.
* **Safety lock**: prevents accidental changes on the touchscreen.
* **Status display**: current state (heating, recovery, lag, etc.) and time until the next event (heating stop during the day, recovery start at night).
* **Integrated expert mode**: scatter plot of the RCth measured each night vs. the 4 h average wind, with the integration's reference curve.
* **Any UI language**: entities are found through the SmartHRT device, not through translated entity names.
* **Dark/Light mode**: automatically adapts to your dashboard theme.

![Features](images/explanations.png)

## 🎬 Quick start

Subtitled video (1 min 36): add a SmartHRT room, add the card with the visual editor, expert mode, ⏰ alarm link.

[![Quick start video](images/demo-en-poster.png)](https://cdn.jsdelivr.net/gh/ebozonne/smartHRT-card2@main/video/demo-en.mp4)

Click the picture to play the video in the browser. File in the repository: [video/demo-en.mp4](video/demo-en.mp4).

## 📥 Installation via HACS

**One click:**

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ebozonne&repository=smartHRT-card2&category=integration)

Download **SmartHRT Card 2**, restart Home Assistant, then:

[![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=smarthrt_card)

**Manually:**

1. Open **HACS** in Home Assistant.
2. Top-right menu (three dots) → **Custom repositories**.
3. Add the URL of this repository: `https://github.com/ebozonne/smartHRT-card2`
4. Choose the type **Integration** and click **Add**.
5. Search for **SmartHRT Card 2** in HACS and click **Download**.
6. Restart Home Assistant.
7. **Settings → Devices & services → Add integration → SmartHRT Card**. Nothing else is created at this step.

### 🔄 Coming from the smartHRT-card plugin

1. Install this integration (steps above).
2. HACS: remove the old **SmartHRT Card** dashboard plugin, then reload the page.

> [!TIP]
> Your dashboards keep working unchanged: the card type is still `custom:smarthrt-card`, and `prefix:` configurations are still the standard format.

## ⚙️ Card configuration

Add a card from the dashboard (**Add card → SmartHRT Card**) and pick the SmartHRT instance in the visual editor, or use YAML:

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
prefix: bathroom
name: 🛁 Bathroom
```

### Available YAML parameters

| Parameter | Example | Description |
| -------- | -------- | -------- |
| `prefix:` | `living_room` | **REQUIRED**: the SmartHRT instance, as the start of its entity_ids (`sensor.living_room_…`). Set by the visual editor. Like `entity:` in Home Assistant cards: a SmartHRT device recreated with the same name is found again |
| `device_id:` | *(2.0 configurations)* | Alternative to `prefix`: the SmartHRT device id. It changes when the device is recreated |
| `name:` | `My Living Room` | **OPTIONAL**: title displayed on the card (Default: device name) |
| `min_temp:` | `13` | **OPTIONAL**: minimum temperature on the arc (Default: 13) |
| `max_temp:` | `26` | **OPTIONAL**: maximum temperature on the arc (Default: 26) |
| `history_days:` | `10` | **OPTIONAL**: expert chart history in days (Default: 10) |
| `alarm:` | `true` | **OPTIONAL**: show the ⏰ alarm link button (Default: true) |
| `automation:` | `none` | **OPTIONAL**: heating automation of the room. Absent: the SmartHRT automation (below); `automation.my_heating`: your own automation; `none`: no automation |

## ⏰ Alarm link

> [!NOTE]
> Needs a timestamp sensor: the **Next alarm** sensor of the Home Assistant Companion app (Android), or your own (iPhone shortcut, connected alarm clock…).
>
> On some Android phones, the next alarm also includes **calendar reminders**. The link ignores them (the target hour is kept), but a reminder that comes before your alarm **delays** it: the target hour follows your alarm once the reminder has passed.

1. On the card, open **🎯 Target**, then press **⏰ Alarm**.
2. A device **SmartHRT alarm <room>** is created, with:
   * a switch **Target follows alarm**;
   * a select **Alarm source**: any timestamp sensor, alarm sensors first (Sleep as Android first; pre-selected when there is only one alarm sensor).
3. Press ⏰ again to switch the link on or off. To remove the link, delete the device.

How the target hour is updated:

* when the phone's next alarm changes;
* one minute after each target hour, i.e. after each recovery cycle: an alarm set days in advance is picked up the day before;
* only an alarm for **today or tomorrow** is used; without one, or when the link is off, the target hour returns to your **default hour** (the last one you set by hand), e.g. 07:30 on days without an alarm;
* nothing changes while a recovery is running.

## 🔥 Heating automation

SmartHRT computes **when** to heat; it does not drive the heaters. One automation per room does it, created from the card with the blueprint included in the integration (`smarthrt_card/smarthrt_heating.yaml`, installed and updated by the integration).

1. On the card, open the **expert mode**, then press the **thermostat** button (administrators).
2. Choose **SmartHRT automation**, **my own automation** or **no automation**. The choice is saved in the card (`automation:`).
3. SmartHRT automation: pick the heaters (one or more: switch, pilot wire `select`, `climate`), the options, then **Create the automation**. The SmartHRT entities are filled in by the card.
4. To correct it later: same button, change the values, **Update the automation**.

What the automation does (also the pattern to follow for your own automation):

```text
 stop − N     stop            heating_process    target     target + M
   │ PREHEAT   │ STOP               │ RECOVERY     │ TARGET     │ STOP
───●───────────●────── night ───────●──────────────●────────────●────→ time
   → normal    → off                → boost        → normal     → off
- HEATING normal & boost only if smart_heating = on
- PREHEAT optional but recommended and follows adaptive mode = on
- STOP (off) always apply while the automation is on
- SmartHRT OFF (card or anything else) also disables the room automation (blueprint or your own): nothing heats nor stops
- TIME offset can be set in the card (default N = 30 min, M = 5 min)
- WINDOW (option) open for more than 5 min: off, no heating, learning paused until the end of the cycle
```

* **PREHEAT** is for learning: the room starts the night in steady state, so SmartHRT learns RCth from a clean temperature decay.
* **STOP after the target hour**: the room inertia keeps the temperature for a while. Turn it off if a heating schedule takes over during the day.
* **Window contacts** (optional): choose one or more contacts and the delay (default 5 min) on the automation screen. When the window closes, heating resumes if the room should be heated at that time. A shorter opening changes nothing.
* **Warnings** (expert mode): the automation button blinks red if SmartHRT is on and the room automation is off, orange in the opposite case. The automation screen warns when the preheat is longer than the heated period.
* **Several rooms, presence modes** (work / home / away): the second blueprint, `smarthrt_orchestrator.yaml`, switches the SmartHRT instances on and off with your mode selector. With the usual days of each mode and a return date (optional), each instance asks at its stop hour whether the day of its next target hour needs it: Sunday evening prepares Monday.
* Only RECOVERY follows a SmartHRT state; the other steps follow the hours you set on the card.
* `smarthrt_card.heating_now` (`stop` / `heat` / `resume` / `start_night`) applies a step at once, e.g. from a presence mode. Contract, event and a template for your own automation: [docs/heating-automation.md](docs/heating-automation.md).

## 📝 Changelog

**2.2.0 (beta)**:

* ⚠️ **Behavior change**: SmartHRT OFF now also disables the room automation (blueprint, or your own set in `automation:`), whatever switched it off. Nothing heats **nor stops** any more: heaters that are on stay on. Turn them off yourself, or call `smarthrt_card.heating_now` with `stop` first. SmartHRT ON enables the automation again.
* 🪟 Window contacts, optional: heating stopped and learning paused when a window stays open. Existing automation: thermostat button, choose the contacts, **Update the automation**.
* 🐛 Beta 2: an instance switched on by the orchestrator after its stop hour (mode change at midnight) had no recovery the next morning. It now starts its night cycle when switched on. New options, typical week and return date: the instances of the coming day take over at their stop hour. Set them in your orchestrator automation.
* 🏠 Orchestrator blueprint for presence modes; services `heating_now`, `pause_learning` and `link_automation`.
* ⏰ Default target hour on days without an alarm. Link created before this version: set the target hour once by hand to define it.
* Warnings: room automation out of step with SmartHRT, preheat longer than the heated period.

**2.1.0**: 🔥 heating automation created from the card (blueprint included); the card designates the SmartHRT instance by `prefix:` again, so a recreated device is found again; ⏰ alarm source: any timestamp sensor (Sleep as Android first), calendar reminders ignored.

**2.0.0**: first version as an integration: card included (nothing to declare in the Lovelace resources), visual editor, ⏰ alarm link, one-click My Home Assistant buttons (README and card), reminder to remove the old dashboard plugin (card ⓘ button and a Repairs issue), expert chart colors from the Home Assistant theme (light and dark), quick start video.

## 📄 License

See [LICENSE](LICENSE).
