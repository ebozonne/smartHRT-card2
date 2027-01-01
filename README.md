[![Marketplace](https://img.shields.io/badge/Marketplace-custom-orange.svg)](https://www.home-assistant.io/integrations/marketplace/)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Status](https://img.shields.io/badge/status-stable-brightgreen.svg)

# SmartHRT Card 2

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

**Your home warm on time, not all night.** SmartHRT learns how each room cools down and heats up, checks the weather forecast, and starts the heating at the right minute. These cards make it simple every day:

* 🔥 **One card per recovery**, usually one per room: the temperature, the hour, and the start of the heating computed for you.
* ❄️ **Ahead of the weather**: if the temperature is due to drop on a winter morning, the heating starts earlier.
* 🏠 **One card for the whole house** (beta): work, home, away; a typical week and a return date, and the right rooms get ready by themselves.
* 💧 **The water heater too**: hot water ready at the hour you choose, off while you are away.
* ⏰ **Follows your alarm**: get up earlier, the bathroom does too.
* 🪟 **Window open, heating off**: optional, with your window contacts.
* ✨ **Nothing to code**: the cards, the automations and a complete dashboard are included.

🛠️ **Prerequisite**: [SmartHRT](https://github.com/CorentinBarban/SmartHRT) by [@CorentinBarban](https://github.com/CorentinBarban), whom we thank 🙏. The water heater works without it.

> [!NOTE]
> 🧪 **Version 2.3.0 in beta**: it brings the orchestrator card, the water heater and the chart of the recoveries. To get it, choose it on the page of this repository in the Marketplace: ⋮ → **Install another version**.

## 🏠 Every day

### One room: SmartHRT Card

![SmartHRT Card](images/explanations.png)

* **Arc**: the target temperature. **⏹ Stop** and **🎯 Target**: when heating stops, and when the room must be warm again.
* **🔥 Recovery**: computed by SmartHRT from your room, then again during the night with the temperature and wind forecast for the next hours.
* **⏰** (optional): the target hour follows your phone's alarm. **🔒**: no accidental change.

### The whole house: orchestrator card (beta)

![Orchestrator card](images/orchestrator-front.png)

* **Slide to the mode of the day**: each mode switches its own rooms on, the others off.
* **− / +**: how long it lasts. On that date, the typical week applies again by itself.
* **Evening**: the rooms you chose stay warm later, tonight only: until 23:59, or any hour up to 6 am for party people 🎉.

### The water heater: same card

<img src="images/water-heater.png" alt="Card of a water heater" width="340">

* **Arc**: the heating time. **🎯 Target**: the hour when the water must be hot.
* If its switch drops out while heating, it is switched on again.

## 🔬 Expert mode (⚙)

### SmartHRT Card

**Next: the temperature until the target hour**

* The room cools down (blue), then heats up (red), with the length of the recovery and the share of the wind. SmartHRT computes, the card displays.
* ⏳ This tab shows by itself with a coming version of SmartHRT, not released yet.

**Recoveries: was the room warm on time?**

<img src="images/expert-recoveries.png" alt="Error of each recovery (example)" width="380">

* One point per night: above the line, setpoint reached **early**; below it, the **degrees missing** at the target hour. Inside the green band, it is a success.
* Tap a point for its details.

**RCth: what SmartHRT has learned**

<img src="images/expert-rcth.png" alt="RCth measured against the wind (example)" width="380">

* **RCth**, in hours: the higher it is, the longer the room keeps its heat. It drops when the wind blows.
* **Learning**: every night, SmartHRT measures how the room cools down (one point) and corrects its model (the line, with its two values at 10 and 60 km/h). Allow a few nights for it to settle.
* **🧠 Learning** turns learning on or off (grey = off). The slider sets how strong each correction is.

**Also**

* **Automation** (administrators): the heaters of the room, the preheat, the window contacts.

### Orchestrator card

<img src="images/orchestrator-settings.png" alt="Settings of the orchestrator" width="560">

* **One day at a time**: touch a day to see what heats, and at what time. Touch a recovery: its SmartHRT card opens.
* **✎**: the type of that day, and the recoveries to tick. A tick applies to every day of the same type.
* **Absences**: everything off until the return date, except what you tick.
* **Evening**: the rooms of the evening button.

<!-- ha-marketplace:exclude-start -->
## 📥 Installation

**SmartHRT first**, as it computes the recoveries: [open SmartHRT in the Marketplace](https://my.home-assistant.io/redirect/marketplace_repository/?owner=CorentinBarban&repository=SmartHRT&category=integration) (repository [CorentinBarban/SmartHRT](https://github.com/CorentinBarban/SmartHRT); the search does not find it), version **2.3.0** or later. Not needed for a water heater alone.

**Then the card, in one click**, from the Marketplace (formerly HACS) of Home Assistant:

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ebozonne&repository=smartHRT-card2&category=integration)

**Install**, then follow the setup of the integration. Home Assistant tells you if a restart is needed. If the setup does not open by itself:

[![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=smarthrt_card)

<details>
<summary>Install manually</summary>

1. **Settings → Marketplace → Add from link** (a GitHub connection is required).
2. Paste `https://github.com/ebozonne/smartHRT-card2`, then **Add**.
3. Open **SmartHRT Card 2**, then **Install**.
4. **Settings → Devices & services → Add integration → SmartHRT Card**. Nothing else is created at this step.

Before Home Assistant 2026.11, in HACS: ⋮ → **Custom repositories**, type **Integration**, **Download**, then restart.

</details>

<!-- ha-marketplace:exclude-end -->

Did you use **SmartHRT Card 1** (the old card) or the original SmartHRT in YAML? See [Coming from an older version](docs/upgrade.md). Otherwise, just go on. Stuck? See the [FAQ](docs/faq.md).

## 🔥 Set up a single recovery

1. **SmartHRT**: **Settings → Devices & services → Add integration → SmartHRT**, one instance per room.
2. **Card**, the easy way: **Settings → Dashboards → Add dashboard → SmartHRT** shows them all. Or **Add card → SmartHRT Card** on your dashboard, then choose the instance.
3. **Heaters**: on the card, ⚙ then **Automation**. Choose the heaters, then **Create the automation**. Until then, the card shows ⚠ *Heaters to choose*.
4. Optional: **🎯 Target → ⏰ Alarm**, for the target hour to follow your alarm.

### 🎬 Quick start

Subtitled video (1 min 36): add a SmartHRT room, add the card with the visual editor, expert mode, ⏰ alarm link.

[![Quick start video](images/demo-en-poster.png)](https://cdn.jsdelivr.net/gh/ebozonne/smartHRT-card2@main/video/demo-en.mp4)

Click the picture to play the video in the browser. File in the repository: [video/demo-en.mp4](video/demo-en.mp4).

## 🗓️ Set up a typical week (beta)

1. **Add card → SmartHRT Orchestrator Card** (already in the SmartHRT dashboard), then ⚙ (administrators). `🏢 WORK` on weekdays, `🏠 HOME` at weekends and `✈️ AWAY` are ready to use, with the SmartHRT that are on now.
2. **Touch a day, then ✎**: choose its type, and tick the recoveries of that type. Nothing ticked: everything is off.
3. **One more type of day**, for instance Wednesday with the children: touch Wednesday, ✎, **+ New mode**, and write `👩‍👧‍👦 KIDS`. The emoji in front stands for the type in the week and on narrow cards. Without an emoji, it is the first letter.
4. **Absences** and **Evening** (optional, with its own switch and stop hour): same list, same ✎.
5. **Create the automation**. After that, ✓ saves your changes.

**Not a usual day?** ⚙ opens on the mode in use, and its days are highlighted in the week until the return date. 📅 next to ✎ switches to the typical week.

**Rename or remove**: while editing, touch the chosen type a second time. The first type and the first absence can be renamed, not removed. The mode in use cannot be removed either.

**Another hour on Wednesday?** A recovery has a single target hour: add a second SmartHRT instance for the same room, ticked on that day only.

**Prefer a calendar**, with one schedule per room? The Agenda integration can replace this card: [Drive SmartHRT with Agenda](docs/agenda.md).

## 💧 Set up a water heater

For any device without temperature control: it heats for a fixed time, up to the target hour. No learning, no automation, no SmartHRT needed.

1. **Settings → Devices & services → SmartHRT Card → Add a fixed-duration recovery**: name, switch, target hour, duration.
2. **Add card → SmartHRT Card**, then choose it in the list.
3. Optional: in ⚙ of the orchestrator card, tick it in each type of day, like a room. It is off while you are away, and ready on the day you return.

<details>
<summary>If its switch does not follow</summary>

* **Switch dropping while heating**: switched on again after 10 s, then 1, 5 and 15 min, then every 15 min until the target hour; the card then reports that it does not answer. To stop the heating, switch the recovery off, not the switch.
* **At the target hour** the switch is always turned off, even if it was turned on by hand or if the recovery is off.

</details>

## 📚 More details

### 📊 SmartHRT dashboard

**Settings → Dashboards → Add dashboard → SmartHRT**: all the cards, nothing to configure. A new SmartHRT instance shows up by itself. In your own dashboards, Home Assistant suggests the right card when you pick a SmartHRT entity.

### 📊 Home Assistant's own dashboards

* **Default dashboard**: each SmartHRT instance, each fixed-duration recovery and the orchestrator have a `climate` entity. They appear on the **Climate** page, and on the page of their area if the device is in one. Touch the tile: the SmartHRT card opens.
* **Hidden entities**: the thirty or so entities of each SmartHRT instance are hidden once, to keep these pages readable. They work as before (cards, automations, history). To show one again: its settings → **Visible**; it will not be hidden again.

### ⏰ Alarm link

<details>
<summary>How the target hour follows the alarm</summary>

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

</details>

### 🔥 Heating automation

SmartHRT computes **when** to heat; one automation per room drives the heaters. Created from the card (⚙ → **Automation**), it stops at the stop hour, heats at the recovery, and can preheat before the night or stop when a window is open.

<img src="images/heating-automation.png" alt="Settings of the heating automation (example)" width="380">

Its steps, its options, and how to write your own: [The heating automation](docs/heating-automation.md).

<details>
<summary>Orchestrator: YAML, evening, coming day</summary>

```yaml
type: custom:smarthrt-orchestrator-card
toggles: [switch.fireplace]  # optional: your own switches
```

* **Nothing else to declare**: the mode, the return date and the evening switch are entities of the integration. With several orchestrators, the visual editor lists them (the first one by default).
* **Evening**: only stop hours still to come are postponed. Normal hours come back just after the postponed stop, or as soon as you switch it off. After midnight, the mode of the new day waits for this stop: nobody is left in the cold. A room whose target hour comes before the postponed stop is left alone. The button is grey when none of its rooms is on (e.g. while away).
* **Coming day**: at its stop hour, each instance checks whether the day of its next target hour needs it: Sunday evening prepares Monday.

</details>

<details>
<summary>YAML and all the options of the SmartHRT Card</summary>

Add a card from the dashboard (**Add card → SmartHRT Card**) and pick the SmartHRT instance in the visual editor, or use YAML:

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
prefix: bathroom
name: 🛁 Bathroom
```

| Parameter | Example | Description |
| -------- | -------- | -------- |
| `prefix:` | `living_room` | **REQUIRED**: the SmartHRT instance, as the start of its entity_ids (`sensor.living_room_…`). Set by the visual editor. Like `entity:` in Home Assistant cards: a SmartHRT device recreated with the same name is found again |
| `device_id:` | *(2.0 configurations)* | Alternative to `prefix`: the SmartHRT device id. It changes when the device is recreated |
| `name:` | `My Living Room` | **OPTIONAL**: title displayed on the card (Default: device name) |
| `min_temp:` | `13` | **OPTIONAL**: minimum temperature on the arc (Default: 13) |
| `max_temp:` | `26` | **OPTIONAL**: maximum temperature on the arc (Default: 26) |
| `history_days:` | `10` | **OPTIONAL**: expert chart history in days (Default: 10) |
| `alarm:` | `true` | **OPTIONAL**: show the ⏰ alarm link button (Default: true) |
| `automation:` | `none` | **OPTIONAL**: forces the heating automation of the room, instead of the choice made from the card. `smarthrt`: the SmartHRT automation; `automation.my_heating`: your own automation; `none`: no automation |

</details>

## 📝 Changelog

**2.3.0** (beta):

* 🏠 Orchestrator card, with the mode, the return date and the evening switch provided by the integration (service `set_modes`). Modes are shown by their emoji, or their first letter.
* 💧 Fixed-duration recovery for a water heater, with the same card, usable by the orchestrator.
* 📊 SmartHRT dashboard, generated by itself.
* 🌡️ One `climate` entity per SmartHRT instance, for the default dashboard: its tile opens the card. The other SmartHRT entities are hidden once (they can be shown again).
* 🌙 A SmartHRT instance switched on after its stop hour, by anything, still prepares its recovery; an added instance is followed without a restart.
* ⚠ "Heaters to choose" or "Heating automation off" on the card and in the orchestrator; **+ Add a recovery** in the orchestrator; an instance created after its stop hour prepares its first night.
* 🛑 **Stop the recovery** from the card: tap 🔥, then slide to confirm. SmartHRT learns from the heating already done. Water heater: this heating only.
* 🗓️ Settings of the orchestrator one day at a time, first typical week ready to use, the mode in use shown first, evening up to 6 am, and the SmartHRT card one touch away. The return date shows the mode of that day.
* 📥 The card can also be installed without SmartHRT, and says what to do next. ⚠ "SmartHRT to update" if its version is too old. [FAQ](docs/faq.md).
* 💡 During the day the card shows **ON** only while heating, **Waiting** otherwise, and **Off** when SmartHRT is off. Your own automation can tell it too: `report_heating` service.
* 🎚️ Heating automation: a compact panel, one line per setting. The heating after the target and the preheat are set with − and +, a bar shows the day, and they can no longer overlap. Fixed: with less than 35 min between the target and the stop, the heating stopped in the middle of the preheat.
* 📈 Expert mode: chart of the recoveries, the error of each night; larger buttons with their name, tabs at the bottom.
* 🔮 Ready for a coming version of SmartHRT: temperature expected until the target hour, and why the recovery starts at that time.
* 🌍 Fixed: the first card of a page could keep a few labels in English.

**2.2.0**:

* ⚠️ **Behavior change**: SmartHRT OFF now also disables the room automation (blueprint, or your own set in `automation:`), whatever switched it off. Nothing heats **nor stops** any more: heaters that are on stay on. Turn them off yourself, or call `smarthrt_card.heating_now` with `stop` first. SmartHRT ON enables the automation again.
* 🪟 Window contacts, optional: heating stopped and learning paused when a window stays open. Existing automation: thermostat button, choose the contacts, **Update the automation**.
* 🏠 Orchestrator blueprint for presence modes (**beta**: tested mostly in simulation): it switches the SmartHRT instances with your mode selector, and with a typical week and a return date the instances of the coming day take over at their stop hour. Services `heating_now`, `pause_learning` and `link_automation`.
* ⏰ Default target hour on days without an alarm. Link created before this version: set the target hour once by hand to define it.
* Warnings: room automation out of step with SmartHRT, preheat longer than the heated period.

**2.1.0**: 🔥 heating automation created from the card (blueprint included); the card designates the SmartHRT instance by `prefix:` again, so a recreated device is found again; ⏰ alarm source: any timestamp sensor (Sleep as Android first), calendar reminders ignored.

**2.0.0**: first version as an integration: card included (nothing to declare in the Lovelace resources), visual editor, ⏰ alarm link, one-click My Home Assistant buttons (README and card), reminder to remove the old dashboard plugin (card ⓘ button and a Repairs issue), expert chart colors from the Home Assistant theme (light and dark), quick start video.

## 📄 License

See [LICENSE](LICENSE).
