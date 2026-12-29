# Coming from an older version

[Français](upgrade.fr.md) | [English](upgrade.md) · [← README](../README.md)

> [!NOTE]
> **New user?** This page is not for you: follow the [README](../README.md#-installation).

Install **SmartHRT Card 2** first, then remove what you had:

| What you have today | How to recognize it | What to do |
|---|---|---|
| **SmartHRT Card 1** | in the Marketplace (formerly HACS), a card of type *Dashboard*, repository `smartHRT-card` (without the 2) | [Step A](#a-smarthrt-card-1) |
| **The `smarthrt-card.js` file** | copied by hand into `/config/www/` | [Step B](#b-smarthrt-cardjs-file) |
| **The original SmartHRT, in YAML** | a package and a dashboard in YAML, no SmartHRT integration in *Devices & services* | [Step C](#c-original-smarthrt-in-yaml) |

In cases A and B, your dashboards do not change: the card type is still `custom:smarthrt-card`, with the same options.

## A. SmartHRT Card 1

In the Marketplace, open **SmartHRT Card** (repository `smartHRT-card`), ⋮ → **Uninstall**, then reload the page.

## B. smarthrt-card.js file

1. **Settings → Dashboards → ⋮ → Resources**: delete `/local/smarthrt-card.js`.
2. Delete `/config/www/smarthrt-card.js`, then reload the page.

## C. Original SmartHRT in YAML

1. Install the [SmartHRT](https://github.com/CorentinBarban/SmartHRT) integration and create one instance per room.
2. Remove the old YAML package and its automations **before** choosing the heaters on the card: otherwise both would drive them.
3. Replace the old dashboard: **Settings → Dashboards → Add dashboard → SmartHRT**.

Learning starts over: allow a few nights.

## Already on SmartHRT Card 2

* **Orchestrator with your own `input_select` and `input_datetime`**: in ⚙ of the card, **Use the built-in entities** copies your modes and their values, and updates the orchestrator automation. Your other automations and cards still point to the old entities: change them before deleting them.
* **Alarm link created before 2.2.0**: set the target hour once by hand. It is used on days without an alarm.
