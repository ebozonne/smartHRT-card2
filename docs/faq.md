# FAQ

🇫🇷 [Français](faq.fr.md) · [Back to the README](../README.md)

The easiest order: **SmartHRT → SmartHRT Card → SmartHRT dashboard → heaters → orchestrator**. Any other order works too, nothing has to be done again.

## Installation

**The card is installed, but I do not have SmartHRT.** Add it whenever you like: its card shows up without restarting SmartHRT Card.

**I only have a water heater.** You do not need SmartHRT: [Set up a water heater](../README.md#-set-up-a-water-heater).

**"SmartHRT Card" is not in the list of cards, or the card shows an error.** Check that the integration has been added in **Settings → Devices & services** (installing it from the Marketplace is not enough), then reload the page (Ctrl + F5; on a phone, close the app and open it again).

**⚠ SmartHRT to update.** The card cannot find the entities it needs. Update SmartHRT (2.3.0 or later), then restart Home Assistant. Already up to date? Enable the disabled entities of the SmartHRT device.

## Heating

**⚠ Heaters to choose.** SmartHRT computes the time, but nothing heats yet: touch the message, choose the heaters, then **Create the automation**.

**⚠ Heating automation off.** Turn it on again in **Settings → Automations & scenes**.

**Blueprint not found.** Reload SmartHRT Card (**Devices & services → SmartHRT Card → ⋮ → Reload**): it puts its blueprints back.

**The first night is not on time.** This is expected: SmartHRT learns your room in a few nights.

## Orchestrator

**I started with the orchestrator, before any recovery.** No problem: add your recoveries, then ⚙ → a day → ✎ → tick them → ✓.

**A room is heated while I am away.** It is probably not in any mode: the orchestrator leaves alone the recoveries it does not know. ⚙ says so (⚠ *in no mode*): tick it in at least one type of day.

**The mode changes, but nothing follows.** Touch **Create the automation** in ⚙, or check that it is on.

## Remove, reinstall

**I removed a SmartHRT instance and created it again.** With the same name, its automation and its modes are found again. With another name, choose it again. Learning starts from scratch.

**I removed SmartHRT Card.** SmartHRT and your automations stay. When you install it again, the heaters are found; the modes of the orchestrator have to be created again.

Still stuck? [Open an issue](https://github.com/ebozonne/smartHRT-card2/issues) with your versions of Home Assistant, SmartHRT and SmartHRT Card.
