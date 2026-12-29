# Piloter SmartHRT avec Agenda

[Français](agenda.fr.md) | [English](agenda.md) · [← README](../README.fr.md)

[Agenda](https://github.com/jolabs40/agenda-ha/blob/main/README.fr.md) est une intégration indépendante, de [jolabs40](https://github.com/jolabs40) : un calendrier hebdomadaire où l'on déplace des blocs. Elle peut **remplacer** la carte orchestrateur. Agenda choisit **les jours** où chaque pièce chauffe, SmartHRT garde **les heures** et calcule la relance.

| | Carte orchestrateur | Agenda |
|---|---|---|
| Idéal pour | quelques modes communs à toute la maison | un planning différent par pièce, jours fériés, vacances scolaires |
| Changer un jour | un glissement, pour toute la maison | un bloc à déplacer, pièce par pièce |
| Absence | mode Absent et date de retour | mode absence, avec date de fin |

> [!IMPORTANT]
> **L'un ou l'autre**, jamais les deux sur les mêmes pièces. Si vous passez à Agenda, désactivez l'automatisation de l'orchestrateur.

## Avant de commencer

* Agenda est installé ([son guide](https://github.com/jolabs40/agenda-ha/blob/main/README.fr.md#installation)).
* Chaque pièce a déjà sa SmartHRT Card et [ses radiateurs](../README.fr.md#-configurer-une-relance-seule).
* SmartHRT Card 2 est en version **2.3.0** ou plus récente (bêta comprise).

## Exemple : la cuisine, chaude du lundi au vendredi

Dans SmartHRT : arrêt à 22:00, cible à 06:30. La relance du lundi se prépare **le dimanche soir** : l'événement commence donc la veille, juste après l'heure d'arrêt.

```text
 dimanche           lundi                               mardi
   22:00 22:05        ≈ 04:50      06:30      22:00 22:05
 ────●────●─────────────●────────────●──────────●─────●──────→
   arrêt  Agenda      relance      cible      arrêt   événement
          allume      (calculée)                      suivant
```

**1. Créez l'agenda** : panneau **Agenda** → **Nouvel agenda**.

| Réglage | Valeur |
|---|---|
| Nom de l'agenda | Cuisine |
| Ce que commande l'agenda | Marche / arrêt |
| Appareils commandés | l'interrupteur SmartHRT de la cuisine (`switch.cuisine_mode_chauffage_intelligent`), **pas le radiateur** |
| Hors événement | Arrêt |

**2. Ajoutez l'événement** :

| Réglage | Valeur |
|---|---|
| État | Marche |
| Début | dimanche 22:05 |
| Fin | **le lendemain**, 22:05 |
| Répétition | toutes les semaines : dimanche, lundi, mardi, mercredi, jeudi |

**3. Coupez le chauffage à la fin** : dans **Actions de fin** du même événement. Sans cette action, un radiateur allumé à ce moment-là le resterait.

```yaml
- action: smarthrt_card.heating_now
  data:
    target_entity: switch.cuisine_mode_chauffage_intelligent
    action: stop
```

C'est tout. Faites de même pour chaque pièce : pour un salon chauffé le week-end, l'événement se répète le **vendredi** et le **samedi** soir.

## Au quotidien

* **Un congé un mercredi** : c'est l'événement du **mardi soir** qu'il faut retirer (cuisine) ou ajouter (salon).
* **Absence** : bouton **Absence** d'Agenda, avec la date de fin. Les pièces s'éteignent, et la relance suivante se prépare même si l'absence se termine en pleine nuit. Départ pendant que les radiateurs chauffent : voir [plus bas](#partir-pendant-la-chauffe-facultatif).
* **Heure d'arrêt modifiée sur la carte** : décalez aussi l'événement, Agenda ne la suit pas.
* **Pièce éteinte à la main** : selon le moment, elle peut rester éteinte aussi le lendemain. Vérifiez son interrupteur, ou rallumez-la avant la nuit.

## Partir pendant la chauffe (facultatif)

Agenda ne lance pas les actions de fin quand une absence commence. Pour couper aussi les radiateurs déjà allumés :

```yaml
alias: Absence - couper les radiateurs
triggers:
  - trigger: state
    entity_id: switch.agenda_absence
    to: "on"
actions:
  - action: homeassistant.turn_off
    target:
      entity_id:
        - switch.radiateur_cuisine
        - switch.radiateur_salon
```

Pour un fil pilote (`select`), choisissez plutôt son option d'arrêt ou de hors gel.

## À éviter

* **Atteindre la consigne à l'heure** (option d'Agenda pour les thermostats) sur un radiateur déjà géré par SmartHRT : les deux calculeraient une avance.
* Un événement qui commence **avant** l'heure d'arrêt : la pièce serait encore dans sa journée. Gardez 5 minutes d'écart.

Testé avec Agenda 0.21.0, surtout en simulation.
