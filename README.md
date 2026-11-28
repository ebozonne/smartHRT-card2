[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Status](https://img.shields.io/badge/status-beta-yellow.svg)

# SmartHRT Card 2

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

> [!IMPORTANT]
> **Beta.** This integration replaces the [smartHRT-card](https://github.com/ebozonne/smartHRT-card) dashboard plugin. It provides the same card, plus the ⏰ **alarm link**: the target hour of a room follows your phone's next alarm.

---

🙏 **Acknowledgments to [@CorentinBarban](https://github.com/CorentinBarban)**: author of the [SmartHRT fork](https://github.com/CorentinBarban/SmartHRT) for which this card is designed.

A Home Assistant integration to control and monitor heating recovery (boost) cycles with [SmartHRT](https://github.com/CorentinBarban/SmartHRT), one card per room.

🛠️ **Prerequisite**: install and configure [SmartHRT](https://github.com/CorentinBarban/SmartHRT) first (one instance per room).

## 📸 Screenshots

![Main interface and expert mode (RCth analysis)](images/smarthrt-card-lovelace.png)

## ✨ Features

* **Card included**: the card is loaded by the integration. Nothing to declare in the Lovelace resources, no version to bump after an update.
* **Visual editor**: pick the SmartHRT instance from a list, set the name, the temperature range and the expert chart history. No YAML needed.
* **⏰ Alarm link**: the target hour follows the next alarm of a phone (Home Assistant Companion app), room by room.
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

> [!NOTE]
> While SmartHRT Card 2 is in beta, enable the pre-releases for this repository in HACS to see the beta versions.

### 🔄 Coming from the smartHRT-card plugin

1. Install this integration (steps above).
2. HACS: remove the old **SmartHRT Card** dashboard plugin, then reload the page.

> [!TIP]
> Your dashboards keep working unchanged: the card type is still `custom:smarthrt-card`, and `prefix:` configurations are still accepted. Open a card in the visual editor to switch it to the SmartHRT device selection.

## ⚙️ Card configuration

Add a card from the dashboard (**Add card → SmartHRT Card**) and pick the SmartHRT instance in the visual editor, or use YAML:

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
device_id: <SmartHRT device>
name: 🛁 Bathroom
```

### Available YAML parameters

| Parameter | Example | Description |
| -------- | -------- | -------- |
| `device_id:` | *(set by the visual editor)* | The SmartHRT instance (device). Either `device_id` or `prefix` is required |
| `prefix:` | `living_room` | Legacy alternative: the SmartHRT instance name (entity_id prefix) |
| `name:` | `My Living Room` | **OPTIONAL**: title displayed on the card (Default: device name) |
| `min_temp:` | `13` | **OPTIONAL**: minimum temperature on the arc (Default: 13) |
| `max_temp:` | `26` | **OPTIONAL**: maximum temperature on the arc (Default: 26) |
| `history_days:` | `10` | **OPTIONAL**: expert chart history in days (Default: 10) |
| `alarm:` | `true` | **OPTIONAL**: show the ⏰ alarm link button (Default: true) |

## ⏰ Alarm link

> [!NOTE]
> Requires the Home Assistant Companion app on the phone, with the **Next alarm** sensor enabled (`sensor.<phone>_next_alarm`).

1. On the card, open **🎯 Target**, then press **⏰ Alarm**.
2. A device **SmartHRT alarm <room>** is created, with:
   * a switch **Target follows alarm**;
   * a select **Alarm source**: the phone's `*_next_alarm` sensor (pre-selected when there is only one phone).
3. Press ⏰ again to switch the link on or off. To remove the link, delete the device.

How the target hour is updated:

* when the phone's next alarm changes;
* one minute after each target hour, i.e. after each recovery cycle: an alarm set days in advance is picked up the day before;
* only an alarm for **today or tomorrow** is used; otherwise the last target hour is kept;
* nothing changes while a recovery is running.

## 📝 Changelog

**2.0.0 (beta)**: first version as an integration: card included, visual editor, ⏰ alarm link. Beta 2: one-click My Home Assistant buttons (README and card). Beta 3: reminder to remove the old dashboard plugin (card ⓘ button and a Repairs issue). Beta 4: expert chart axes readable with a light theme (Home Assistant theme colors), quick start video.

## 📄 License

See [LICENSE](LICENSE).
