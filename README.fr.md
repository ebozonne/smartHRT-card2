# SmartHRT Card 2

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

> **Bêta.** Cette intégration remplace le plugin de tableau de bord [smartHRT-card](https://github.com/ebozonne/smartHRT-card). Elle fournit la même carte, plus le lien réveil ⏰.

Une intégration Home Assistant pour [SmartHRT](https://github.com/CorentinBarban/SmartHRT) (relance intelligente du chauffage). Elle fournit :

- **La carte SmartHRT** (`custom:smarthrt-card`), chargée automatiquement : aucune ressource Lovelace à déclarer.
- **Un éditeur visuel** : choix de l'instance SmartHRT dans une liste, nom, plage de température, historique du graphique expert.
- **Le lien réveil ⏰** : l'heure cible d'une pièce suit la prochaine alarme d'un téléphone (capteur `*_next_alarm` de l'application Home Assistant Companion).

## Prérequis

- Home Assistant 2026.2 ou plus récent.
- [SmartHRT](https://github.com/CorentinBarban/SmartHRT) installé et configuré (une instance par pièce).
- Pour le lien réveil : l'application Home Assistant Companion sur le téléphone, avec le capteur *Prochaine alarme* activé.

## Installation (HACS)

1. HACS → ⋮ → **Dépôts personnalisés** : ajoutez `https://github.com/ebozonne/smartHRT-card2` avec le type **Intégration**.
2. Téléchargez **SmartHRT Card 2**, puis redémarrez Home Assistant.
3. **Paramètres → Appareils et services → Ajouter une intégration → SmartHRT Card**. Rien d'autre n'est créé à cette étape.

### Si vous utilisez le plugin smartHRT-card

1. Installez cette intégration (étapes ci-dessus).
2. HACS : supprimez l'ancien plugin de tableau de bord **SmartHRT Card**, puis rechargez la page.

Vos tableaux de bord continuent de fonctionner sans changement : le type de carte reste `custom:smarthrt-card`, et les configurations `prefix:` sont toujours acceptées.

## Carte

Ajoutez une carte depuis l'éditeur de tableau de bord (**SmartHRT Card**) et choisissez l'instance SmartHRT, ou en YAML :

```yaml
type: custom:smarthrt-card
device_id: <appareil SmartHRT>  # renseigné par l'éditeur visuel
name: Salle de bain             # facultatif, par défaut : nom de l'appareil
min_temp: 13                    # facultatif
max_temp: 26                    # facultatif
history_days: 10                # facultatif, fenêtre du graphique expert
alarm: true                     # facultatif, affiche le bouton lien réveil ⏰
```

L'ancienne forme `prefix: sdb` (préfixe des entity_id de l'instance SmartHRT) fonctionne toujours.

## Lien réveil ⏰

1. Sur la carte, ouvrez **🎯 Cible**, puis appuyez sur **⏰ Réveil**.
2. Un appareil **SmartHRT alarme <pièce>** est créé, avec :
   - un interrupteur **Cible sur réveil** ;
   - un sélecteur **Source réveil** : le capteur `*_next_alarm` du téléphone (présélectionné s'il n'y a qu'un téléphone).
3. Appuyez de nouveau sur ⏰ pour activer ou désactiver le lien. Supprimez l'appareil pour retirer le lien.

Règles :

- L'heure cible est mise à jour quand la prochaine alarme du téléphone change, et une minute après chaque heure cible (après chaque cycle de relance) : une alarme réglée plusieurs jours à l'avance est prise en compte la veille.
- Seule une alarme d'aujourd'hui ou de demain est utilisée. Sans une telle alarme, la dernière heure cible est conservée.
- Rien ne change pendant une relance.

## Licence

Voir [LICENSE](LICENSE).
