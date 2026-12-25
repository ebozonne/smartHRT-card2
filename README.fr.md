[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Statut](https://img.shields.io/badge/statut-stable-brightgreen.svg)

# SmartHRT Card 2

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

> [!IMPORTANT]
> Cette intégration remplace le plugin de tableau de bord [smartHRT-card](https://github.com/ebozonne/smartHRT-card). Elle fournit la même carte, plus le **lien réveil** ⏰ : l'heure cible d'une pièce suit la prochaine alarme de votre téléphone.

---

🙏 **Remerciements à [@CorentinBarban](https://github.com/CorentinBarban)** : auteur du [fork de SmartHRT](https://github.com/CorentinBarban/SmartHRT) pour lequel cette carte est conçue.

Une intégration Home Assistant pour piloter et suivre la relance du chauffage avec [SmartHRT](https://github.com/CorentinBarban/SmartHRT), une carte par pièce.

🛠️ **Prérequis** : installer et configurer [SmartHRT](https://github.com/CorentinBarban/SmartHRT) (une instance par pièce).

## 📸 Captures d'écran

![Interface principale et mode expert (analyse RCth)](images/smarthrt-card-lovelace.png)

## ✨ Fonctionnalités

* **Carte incluse** : la carte est chargée par l'intégration. Rien à déclarer dans les ressources Lovelace, aucune version à incrémenter après une mise à jour.
* **Éditeur visuel** : choix de l'instance SmartHRT dans une liste, nom, plage de température, historique du graphique expert. Pas besoin de YAML.
* **Lien réveil ⏰** : l'heure cible suit une prochaine alarme (téléphone avec l'application Home Assistant Companion, Sleep as Android, ou tout capteur horodaté), pièce par pièce.
* **🔥 Automation de chauffage** : SmartHRT calcule quand chauffer, cette automation pilote les radiateurs de la pièce. Créée depuis la carte, rien à saisir.
* **Contrôle intuitif** : arc tactile pour régler la température de consigne.
* **Verrouillage de sécurité** : évite les mauvaises manipulations sur l'écran tactile.
* **Affichage des statuts** : état courant (chauffe, relance, lag, etc.) et temps avant le prochain événement (arrêt du chauffage le jour, relance la nuit).
* **Mode expert intégré** : nuage de points du RCth mesuré chaque nuit selon le vent moyen sur 4 h, avec la courbe de référence de l'intégration.
* **Toutes langues** : les entités sont retrouvées par l'appareil SmartHRT, pas par leur nom traduit.
* **Mode sombre/clair** : adaptation automatique au thème du tableau de bord.

![Fonctionnalités](images/explanations_fr.png)

## 🎬 Prise en main rapide

Vidéo sous-titrée (1 min 36) : ajout d'une pièce SmartHRT, ajout de la carte avec l'éditeur visuel, mode expert, lien réveil ⏰.

[![Vidéo de prise en main rapide](images/demo-fr-poster.png)](https://cdn.jsdelivr.net/gh/ebozonne/smartHRT-card2@main/video/demo-fr.mp4)

Cliquer sur l'image pour lire la vidéo dans le navigateur. Fichier dans le dépôt : [video/demo-fr.mp4](video/demo-fr.mp4).

## 📥 Installation via HACS

**En un clic :**

[![Ouvrir votre instance Home Assistant et ouvrir un dépôt dans HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ebozonne&repository=smartHRT-card2&category=integration)

Téléchargez **SmartHRT Card 2**, redémarrez Home Assistant, puis :

[![Ouvrir votre instance Home Assistant et commencer à configurer une nouvelle intégration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=smarthrt_card)

**À la main :**

1. Ouvrez **HACS** dans Home Assistant.
2. Menu en haut à droite (les trois petits points) → **Dépôts personnalisés**.
3. Ajoutez l'URL de ce dépôt : `https://github.com/ebozonne/smartHRT-card2`
4. Choisissez le type **Intégration** et cliquez sur **Ajouter**.
5. Cherchez **SmartHRT Card 2** dans HACS et cliquez sur **Télécharger**.
6. Redémarrez Home Assistant.
7. **Paramètres → Appareils et services → Ajouter une intégration → SmartHRT Card**. Rien d'autre n'est créé à cette étape.

### 🔄 Si vous utilisez le plugin smartHRT-card

1. Installez cette intégration (étapes ci-dessus).
2. HACS : supprimez l'ancien plugin de tableau de bord **SmartHRT Card**, puis rechargez la page.

> [!TIP]
> Vos tableaux de bord continuent de fonctionner sans changement : le type de carte reste `custom:smarthrt-card`, et les configurations `prefix:` restent le format standard.

## ⚙️ Configuration de la carte

Ajoutez une carte depuis le tableau de bord (**Ajouter une carte → SmartHRT Card**) et choisissez l'instance SmartHRT dans l'éditeur visuel, ou en YAML :

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
prefix: sdb
name: 🛁 Salle de bain
```

### Paramètres YAML disponibles

| Paramètre | Exemple | Description |
| -------- | -------- | -------- |
| `prefix:` | `salon` | **REQUIS** : l'instance SmartHRT, par le début de ses entity_id (`sensor.salon_…`). Renseigné par l'éditeur visuel. Comme `entity:` dans les cartes Home Assistant : un appareil SmartHRT recréé avec le même nom est retrouvé |
| `device_id:` | *(configurations 2.0)* | Alternative à `prefix` : l'identifiant de l'appareil SmartHRT. Il change si l'appareil est recréé |
| `name:` | `Mon salon` | **FACULTATIF** : titre affiché sur la carte (défaut : nom de l'appareil) |
| `min_temp:` | `13` | **FACULTATIF** : température minimale sur l'arc (défaut : 13) |
| `max_temp:` | `26` | **FACULTATIF** : température maximale sur l'arc (défaut : 26) |
| `history_days:` | `10` | **FACULTATIF** : historique du graphique expert en jours (défaut : 10) |
| `alarm:` | `true` | **FACULTATIF** : affiche le bouton lien réveil ⏰ (défaut : true) |
| `automation:` | `none` | **FACULTATIF** : automation de chauffage de la pièce. Absent : l'automation SmartHRT (ci-dessous) ; `automation.mon_chauffage` : votre propre automation ; `none` : pas d'automation |

## ⏰ Lien réveil

> [!NOTE]
> Nécessite un capteur horodaté : le capteur **Prochaine alarme** de l'application Home Assistant Companion (Android), ou le vôtre (raccourci iPhone, réveil connecté…).
>
> Sur certains téléphones Android, la prochaine alarme inclut aussi les **rappels d'agenda**. Le lien les ignore (l'heure cible est conservée), mais un rappel qui tombe avant votre réveil **décale** sa prise en compte : l'heure cible suit votre réveil une fois le rappel passé.

1. Sur la carte, ouvrez **🎯 Cible**, puis appuyez sur **⏰ Réveil**.
2. Un appareil **SmartHRT alarme <pièce>** est créé, avec :
   * un interrupteur **Cible sur réveil** ;
   * un sélecteur **Source réveil** : tout capteur horodaté, les capteurs d'alarme en tête (Sleep as Android d'abord ; présélectionné s'il n'y a qu'un capteur d'alarme).
3. Appuyez de nouveau sur ⏰ pour activer ou désactiver le lien. Pour retirer le lien, supprimez l'appareil.

Mise à jour de l'heure cible :

* quand la prochaine alarme du téléphone change ;
* une minute après chaque heure cible, c'est-à-dire après chaque cycle de relance : une alarme réglée plusieurs jours à l'avance est prise en compte la veille ;
* seule une alarme d'**aujourd'hui ou de demain** est utilisée ; sans alarme, ou si le lien est coupé, l'heure cible revient à votre **heure par défaut** (la dernière réglée à la main), par exemple 07:30 les jours sans réveil ;
* rien ne change pendant une relance.

## 🔥 Automation de chauffage

SmartHRT calcule **quand** chauffer ; il ne commande pas les radiateurs. Une automation par pièce s'en charge, créée depuis la carte avec le blueprint inclus dans l'intégration (`smarthrt_card/smarthrt_heating.yaml`, installé et mis à jour par l'intégration).

1. Sur la carte, ouvrez le **mode expert**, puis appuyez sur le bouton **thermostat** (administrateurs).
2. Choisissez **automation SmartHRT**, **mon automation** ou **pas d'automation**. Le choix est enregistré dans la carte (`automation:`).
3. Automation SmartHRT : choisissez les radiateurs (un ou plusieurs : interrupteur, fil pilote `select`, `climate`), les options, puis **Créer l'automation**. Les entités SmartHRT sont remplies par la carte.
4. Pour la corriger : même bouton, modifiez les valeurs, **Mettre à jour l'automation**.

Ce que fait l'automation (c'est aussi le schéma à suivre pour votre propre automation) :

```text
 coupure − N    coupure       heating_process    cible      cible + M
   │ PRÉCHAUFFE  │ ARRÊT            │ RELANCE      │ CIBLE      │ ARRÊT
───●─────────────●──── nuit ────────●──────────────●────────────●────→ temps
   → normal      → arrêt            → boost        → normal     → arrêt
- CHAUFFAGE normal & boost seulement si mode_intelligent = on
- PRÉCHAUFFE optionnelle mais recommandée et suit automatiquement mode_adaptatif = on
- ARRÊT toujours, tant que l'automatisation est active
- SmartHRT OFF (carte ou autre) désactive aussi l'automatisation de la pièce (blueprint ou la vôtre) : plus rien ne chauffe ni ne coupe
- HEURE décalage peut se régler dans la carte (par défaut N = 30 min, M = 5 min)
- FENÊTRE (option) ouverte plus de 5 min : arrêt, pas de chauffage, apprentissage suspendu jusqu'à la fin du cycle
```

* La **PRÉCHAUFFE** sert l'apprentissage : la pièce entame la nuit en régime permanent, et SmartHRT apprend le RCth sur une décroissance propre.
* L'**ARRÊT après l'heure cible** : l'inertie de la pièce maintient la température un moment. À désactiver si un calendrier de chauffage prend le relais la journée.
* **Contacts de fenêtre** (facultatif) : choisissez un ou plusieurs contacts et le délai (5 min par défaut) dans l'écran d'automatisation. À la fermeture, le chauffage reprend si la pièce doit être chauffée à ce moment-là. Une ouverture plus courte ne change rien.
* **Avertissements** (mode expert) : le bouton d'automatisation clignote en rouge si SmartHRT est allumé et l'automatisation de la pièce coupée, il est orange dans le cas inverse. L'écran d'automatisation prévient quand la préchauffe dépasse la période chauffée.
* **Plusieurs pièces, modes de présence** (travail / maison / absent) : le second blueprint, `smarthrt_orchestrator.yaml`, allume et coupe les instances SmartHRT selon votre sélecteur de mode. Avec les jours habituels de chaque mode et une date de retour (facultatifs), chaque instance se demande à sa coupure si le jour de sa prochaine heure cible a besoin d'elle : le dimanche soir prépare le lundi.
* Seule la RELANCE suit un état SmartHRT ; les autres étapes suivent les heures réglées sur la carte.
* `smarthrt_card.heating_now` (`stop` / `heat` / `resume` / `start_night`) applique une étape tout de suite, par exemple depuis un mode de présence. Contrat, événement et modèle pour votre propre automation : [docs/heating-automation.md](docs/heating-automation.md) (en anglais).

## 📝 Changelog

**2.2.0 (bêta)** :

* ⚠️ **Changement de comportement** : SmartHRT OFF désactive désormais aussi l'automatisation de la pièce (blueprint, ou la vôtre indiquée dans `automation:`), quelle que soit l'origine de la coupure. Plus rien ne chauffe **ni ne coupe** : un radiateur allumé reste allumé. Éteignez-le vous-même, ou appelez d'abord `smarthrt_card.heating_now` avec `stop`. SmartHRT ON réactive l'automatisation.
* 🪟 Contacts de fenêtre, en option : chauffage coupé et apprentissage suspendu quand une fenêtre reste ouverte. Automatisation existante : bouton thermostat, choisissez les contacts, **Mettre à jour l'automation**.
* 🐛 Bêta 2 : une instance allumée par l'orchestrateur après son heure de coupure (changement de mode à minuit) n'avait pas de relance le lendemain matin. Elle démarre désormais son cycle de nuit dès l'allumage. Nouvelles options, semaine type et date de retour : les instances du jour suivant prennent le relais à leur coupure. À régler dans votre automatisation d'orchestration.
* 🏠 Blueprint orchestrateur pour les modes de présence ; services `heating_now`, `pause_learning` et `link_automation`.
* ⏰ Heure cible par défaut les jours sans réveil. Lien créé avant cette version : réglez une fois l'heure cible à la main pour la définir.
* Avertissements : automatisation de la pièce désaccordée de SmartHRT, préchauffe plus longue que la période chauffée.

**2.1.0** : 🔥 automation de chauffage créée depuis la carte (blueprint inclus) ; la carte désigne de nouveau l'instance SmartHRT par `prefix:`, un appareil recréé est donc retrouvé ; source du réveil ⏰ : tout capteur horodaté (Sleep as Android en tête), rappels d'agenda ignorés.

**2.0.0** : première version sous forme d'intégration : carte incluse (rien à déclarer dans les ressources Lovelace), éditeur visuel, lien réveil ⏰, boutons « en un clic » My Home Assistant (README et carte), rappel pour supprimer l'ancien plugin de tableau de bord (bouton ⓘ de la carte et alerte dans Réparations), couleurs du graphique expert issues du thème Home Assistant (clair et sombre), vidéo de prise en main.

## 📄 Licence

Voir [LICENSE](LICENSE).
