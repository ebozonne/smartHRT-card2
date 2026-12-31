# L'automatisation de chauffage

[Français](heating-automation.fr.md) | [English](heating-automation.md) · [← README](../README.fr.md)

SmartHRT calcule **quand** chauffer, il ne commande pas les radiateurs. Une automatisation par pièce s'en charge. Elle se crée depuis la carte, avec un blueprint installé et mis à jour par l'intégration.

## Créer ou modifier

1. Sur la carte : ⚙, puis le bouton **thermostat** (administrateurs).
2. **Automation SmartHRT** : choisissez un ou plusieurs radiateurs (interrupteur, fil pilote `select`, `climate`) et les options.
3. **Créer l'automation**. Pour la corriger plus tard : même bouton, puis **Mettre à jour l'automation**.

## Ce qu'elle fait

```text
 arrêt − N     arrêt            relance        cible      cible + M
   │ PRÉCHAUFFE  │ ARRÊT           │ BOOST        │ NORMAL     │ ARRÊT
───●─────────────●───── nuit ──────●──────────────●────────────●────→ temps
```

| Étape | Quand | À savoir |
|---|---|---|
| **Préchauffe** (option) | N minutes avant l'arrêt (30 par défaut) | Recommandée : la pièce commence la nuit bien chaude, SmartHRT apprend mieux. Seulement si l'apprentissage 🧠 est actif |
| **Arrêt** | à l'heure d'arrêt de la carte | |
| **Relance** | calculée par SmartHRT | chauffage en boost jusqu'à l'heure cible |
| **Cible** | à l'heure cible | chauffage normal |
| **Arrêt après la cible** (option) | M minutes après (5 par défaut) | La pièce garde sa chaleur un moment. À désactiver si un autre programme chauffe la journée |

**SmartHRT éteint** : l'automatisation est désactivée aussi. Plus rien ne chauffe **ni ne coupe** : un radiateur allumé le reste.

## Contacts de fenêtre (option)

Une fenêtre ouverte plus de 5 minutes (réglable) coupe le chauffage, et la nuit en cours ne compte pas pour l'apprentissage. À la fermeture, le chauffage reprend si la pièce doit être chauffée à ce moment-là.

## Si le bouton change de couleur (mode expert)

* **Rouge clignotant** : SmartHRT est allumé, mais son automatisation est coupée. Rien ne chauffera.
* **Orange** : l'inverse, SmartHRT est éteint mais son automatisation tourne encore.

## Écrire votre propre automatisation

Sur la carte : bouton **thermostat** → **mon automation**, ou `automation: automation.mon_chauffage` dans son YAML. Les règles à suivre :

* chauffer seulement si l'interrupteur SmartHRT est allumé ; couper sans condition ;
* répondre à l'événement `smarthrt_card_command`, sinon l'orchestrateur ne peut ni couper ni chauffer cette pièce ;
* ne pas activer ni désactiver l'automatisation vous-même : l'intégration le fait avec l'interrupteur SmartHRT.

Modèle, avec les entités de votre instance SmartHRT à la place des `<…>` :

```yaml
alias: Mon chauffage (salon)
mode: queued
triggers:
  - trigger: time
    at: sensor.<stop_hour_timestamp>
    id: stop
  - trigger: state
    entity_id: sensor.<smarthrt_state>
    to: heating_process                             # relance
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
              entity_id: switch.mon_radiateur
      - conditions: "{{ step == 'stop' }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.mon_radiateur
```

| Action | Rôle |
|---|---|
| `smarthrt_card.heating_now` | couper ou chauffer tout de suite : `stop`, `heat`, `resume` (chauffe seulement en période chauffée), `start_night` (commence la nuit), `stop_recovery` (arrête la relance en cours, après avoir appris son RPth) |
| `smarthrt_card.pause_learning` | ne pas apprendre de cette nuit (fenêtre ouverte, par exemple) |
| `smarthrt_card.link_automation` | relier une automatisation à une pièce sans carte |

Champs, événements et fonctionnement interne : [reference.md](reference.md) (en anglais).
