# L'automatisation de chauffage

[Français](heating-automation.fr.md) | [English](heating-automation.md) · [← README](../README.fr.md)

SmartHRT calcule **quand** chauffer, il ne commande pas les radiateurs. Une automatisation par pièce s'en charge. Elle se crée depuis la carte, avec un blueprint installé et mis à jour par l'intégration.

## Créer ou modifier

1. Sur la carte : ⚙, puis **Automatisation** (administrateurs).
2. **Automation SmartHRT** : choisissez un ou plusieurs radiateurs (interrupteur, fil pilote `select`, `climate`) et les options.
3. **Durées**, entre l'heure cible et l'arrêt : **−** et **+** règlent le chauffage après la cible et la préchauffe, la barre montre le résultat. Les deux ne peuvent pas se chevaucher.
4. **Créer l'automation**. Pour la corriger plus tard : même bouton, puis **Mettre à jour l'automation**.

<img src="../images/heating-automation_fr.png" alt="Réglages de l'automatisation de chauffage (exemple)" width="380">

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
| **Chauffage après la cible** (option) | pendant M minutes (5 par défaut) | Puis la pièce garde sa chaleur un moment. "Non" : rien après l'heure cible. Au maximum : jusqu'à l'arrêt |

Si l'heure cible ou l'arrêt change ensuite (réveil, Soirée), les durées sont gardées. Si elles se chevauchent, la préchauffe l'emporte : le chauffage reste allumé jusqu'à l'arrêt.

**SmartHRT éteint** : l'automatisation est désactivée aussi. Plus rien ne chauffe **ni ne coupe** : un radiateur allumé le reste.

## Ce que la carte affiche

| État | Quand |
|---|---|
| Celui de SmartHRT | nuit et relance ; **ON** en journée quand le chauffage est allumé (préchauffe, après la cible) |
| **En attente** | en journée, chauffage coupé par l'automatisation |
| **Désactivé** | SmartHRT éteint |

C'est ce que l'automatisation a fait, pas une mesure du radiateur.

## Contacts de fenêtre (option)

Une fenêtre ouverte plus de 5 minutes (réglable) coupe le chauffage, et le refroidissement de cette nuit n'est pas appris (RCth). La relance l'est (RPth), si la fenêtre est refermée avant qu'elle commence. À la fermeture, le chauffage reprend si la pièce doit être chauffée à ce moment-là.

## Si le bouton change de couleur (mode expert)

* **Rouge clignotant** : SmartHRT est allumé, mais son automatisation est coupée. Rien ne chauffera.
* **Orange** : l'inverse, SmartHRT est éteint mais son automatisation tourne encore.

## Annexe : écrire votre propre automatisation

Sur la carte : ⚙ → **Automatisation** → **mon automation**, ou `automation: automation.mon_chauffage` dans son YAML. Le blueprint suffit dans la plupart des cas.

Les règles à suivre :

* chauffer seulement si l'interrupteur SmartHRT est allumé ; couper sans condition ;
* dire à la carte ce qui vient d'être fait, avec `smarthrt_card.report_heating` ; sinon elle affiche ON toute la journée ;
* répondre à l'événement `smarthrt_card_command`, sinon l'orchestrateur ne peut ni couper ni chauffer cette pièce ;
* ne pas activer ni désactiver l'automatisation vous-même : l'intégration le fait avec l'interrupteur SmartHRT.

Les entités à mettre à la place des `<…>` sont sur la page de l'appareil SmartHRT de la pièce (Paramètres → Appareils et services → SmartHRT), parmi les entités masquées :

| Dans le modèle | Nom de l'entité |
|---|---|
| `<stop_hour_timestamp>` | Heure coupure chauffage (capteur) |
| `<target_hour_timestamp>` | Heure cible (capteur) |
| `<smarthrt_state>` | État machine |
| `<smart_switch>` | Mode chauffage intelligent |

Modèle minimal, sans préchauffe, fenêtre ni arrêt après la cible :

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
          - action: smarthrt_card.report_heating
            data: {target_entity: switch.<smart_switch>, heating: true}
      - conditions: "{{ step == 'stop' }}"
        sequence:
          - action: switch.turn_off
            target:
              entity_id: switch.mon_radiateur
          - action: smarthrt_card.report_heating
            data: {target_entity: switch.<smart_switch>, heating: false}
```

Pour l'essayer : Outils de développement → Actions, `smarthrt_card.heating_now` avec `action: heat`, puis `stop`. Le radiateur doit suivre. En journée, la carte passe de ON à En attente.

| Action | Rôle |
|---|---|
| `smarthrt_card.heating_now` | couper ou chauffer tout de suite : `stop`, `heat`, `resume` (chauffe seulement en période chauffée), `start_night` (commence la nuit), `stop_recovery` (arrête la relance en cours, après avoir appris son RPth) |
| `smarthrt_card.report_heating` | dire à la carte que le chauffage vient d'être allumé ou coupé (affichage seulement) |
| `smarthrt_card.pause_learning` | ne pas apprendre de cette nuit (fenêtre ouverte, par exemple) |
| `smarthrt_card.link_automation` | relier une automatisation à une pièce sans carte |

**Avec une IA** : donnez-lui le nom de vos entités, ce que vous voulez, et ces trois liens.

* [Cette page](https://github.com/ebozonne/smartHRT-card2/blob/main/docs/heating-automation.fr.md) : les règles et le modèle
* [La référence](https://github.com/ebozonne/smartHRT-card2/blob/main/docs/reference.md) (en anglais) : champs, événements, fonctionnement interne
* [Le blueprint](https://raw.githubusercontent.com/ebozonne/smartHRT-card2/main/custom_components/smarthrt_card/blueprints/smarthrt_heating.yaml) : un exemple complet, avec préchauffe et fenêtres
