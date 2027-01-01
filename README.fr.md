[![Marketplace](https://img.shields.io/badge/Marketplace-custom-orange.svg)](https://www.home-assistant.io/integrations/marketplace/)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Statut](https://img.shields.io/badge/statut-stable-brightgreen.svg)

# SmartHRT Card 2

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

**La maison chaude à l'heure, sans chauffer toute la nuit.** SmartHRT apprend comment chaque pièce refroidit et se réchauffe, regarde la météo prévue, et lance le chauffage à la bonne minute. Ces cartes le rendent simple au quotidien :

* 🔥 **Une carte par relance**, en général une par pièce : la température, l'heure, et le départ de la chauffe calculé pour vous.
* ❄️ **Anticipe la météo** : si la température doit chuter un matin d'hiver, le chauffage part plus tôt.
* 🏠 **Une carte pour toute la maison** (bêta) : travail, maison, absent ; une semaine type et une date de retour, et les bonnes pièces se préparent toutes seules.
* 💧 **Le chauffe-eau aussi** : l'eau chaude prête à l'heure choisie, coupée pendant vos absences.
* ⏰ **Suit votre réveil** : vous vous levez plus tôt, la salle de bain aussi.
* 🪟 **Fenêtre ouverte, chauffage coupé** : en option, avec vos contacts de fenêtre.
* ✨ **Rien à coder** : les cartes, les automatisations et un tableau de bord complet sont fournis.

🛠️ **Prérequis** : [SmartHRT](https://github.com/CorentinBarban/SmartHRT) de [@CorentinBarban](https://github.com/CorentinBarban), que nous remercions 🙏. Le chauffe-eau fonctionne sans.

> [!NOTE]
> 🧪 **Version 2.3.0 en bêta** : la carte orchestrateur, le chauffe-eau et le graphique des relances en font partie. Pour l'obtenir, choisissez-la sur la page du dépôt dans la Marketplace : ⋮ → **Installer une autre version**.

## 🏠 Au quotidien

### Une pièce : SmartHRT Card

![SmartHRT Card](images/explanations_fr.png)

* **Arc** : la température voulue. **⏹ Arrêt** et **🎯 Cible** : quand le chauffage s'arrête, et quand la pièce doit être de nouveau chaude.
* **🔥 Relance** : calculée par SmartHRT d'après votre pièce, puis recalculée pendant la nuit avec la température et le vent prévus pour les heures suivantes.
* **⏰** (facultatif) : l'heure cible suit le réveil de votre téléphone. **🔒** : pas de fausse manœuvre.

### Toute la maison : carte orchestrateur (bêta)

![Carte orchestrateur](images/orchestrator-front_fr.png)

* **Glissez vers le mode du jour** : chaque mode allume ses pièces et éteint les autres.
* **− / +** : sa durée. À cette date, la semaine type s'applique de nouveau toute seule.
* **Soirée** : les pièces choisies restent chauffées plus tard, ce soir seulement : jusqu'à 23:59, ou l'heure de votre choix jusqu'à 6 h pour les fêtards 🎉.

### Le chauffe-eau : la même carte

<img src="images/water-heater_fr.png" alt="Carte d'un chauffe-eau" width="340">

* **Arc** : la durée de chauffe. **🎯 Cible** : l'heure à laquelle l'eau doit être chaude.
* Si son interrupteur retombe pendant la chauffe, il est rallumé.

## 🔬 Mode expert (⚙)

### SmartHRT Card

**Next : la température d'ici l'heure cible**

* La pièce refroidit (bleu), puis chauffe (rouge), avec la durée de la relance et la part due au vent. SmartHRT calcule, la carte affiche.
* ⏳ Cet onglet apparaîtra tout seul avec une prochaine version de SmartHRT, pas encore publiée.

**Relances : la pièce était-elle chaude à l'heure ?**

<img src="images/expert-recoveries_fr.png" alt="Erreur de chaque relance (exemple)" width="380">

* Un point par nuit : au-dessus de la ligne, consigne atteinte **en avance** ; en dessous, les **degrés manquants** à l'heure cible. Dans la bande verte, c'est réussi.
* Touchez un point pour son détail.

**RCth : ce que SmartHRT a appris**

<img src="images/expert-rcth_fr.png" alt="RCth mesuré selon le vent (exemple)" width="380">

* **RCth**, en heures : plus il est grand, plus la pièce garde sa chaleur. Il baisse quand le vent souffle.
* **L'apprentissage** : chaque nuit, SmartHRT mesure comment la pièce refroidit (un point) et corrige son modèle (la ligne, avec ses deux valeurs à 10 et 60 km/h). Comptez quelques nuits pour qu'il s'ajuste.
* **🧠 Apprend** active ou coupe l'apprentissage (gris = coupé). Le curseur règle la force de chaque correction.

**Et aussi**

* **Automatisation** (administrateurs) : les radiateurs de la pièce, la préchauffe, les contacts de fenêtre.

### Carte orchestrateur

<img src="images/orchestrator-settings_fr.png" alt="Réglages de l'orchestrateur" width="560">

* **Un jour à la fois** : touchez un jour pour voir ce qui chauffe, et à quelle heure. Touchez une relance : sa carte SmartHRT s'ouvre.
* **✎** : le type de cette journée, et les relances à cocher. Une coche vaut pour tous les jours du même type.
* **Absences** : tout est éteint jusqu'à la date de retour, sauf ce que vous cochez.
* **Soirée** : les pièces du bouton Soirée.

<!-- ha-marketplace:exclude-start -->
## 📥 Installation

**D'abord SmartHRT**, qui calcule les relances : [ouvrez SmartHRT dans la Marketplace](https://my.home-assistant.io/redirect/marketplace_repository/?owner=CorentinBarban&repository=SmartHRT&category=integration) (dépôt [CorentinBarban/SmartHRT](https://github.com/CorentinBarban/SmartHRT) ; la recherche ne le trouve pas), version **2.3.0** ou plus récente. Pour un chauffe-eau seul, il est inutile.

**Puis la carte, en un clic**, depuis la Marketplace (ex-HACS) de Home Assistant :

[![Ouvrir votre instance Home Assistant et ouvrir un dépôt dans la Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ebozonne&repository=smartHRT-card2&category=integration)

**Installer**, puis suivez l'ajout de l'intégration. Home Assistant vous dit s'il faut redémarrer. Si l'ajout ne s'ouvre pas tout seul :

[![Ouvrir votre instance Home Assistant et commencer à configurer une nouvelle intégration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=smarthrt_card)

<details>
<summary>Installer à la main</summary>

1. **Paramètres → Marketplace → Ajouter grâce à un lien** (une connexion à GitHub est demandée).
2. Collez `https://github.com/ebozonne/smartHRT-card2`, puis **Ajouter**.
3. Ouvrez **SmartHRT Card 2**, puis **Installer**.
4. **Paramètres → Appareils et services → Ajouter une intégration → SmartHRT Card**. Rien d'autre n'est créé à cette étape.

Avant Home Assistant 2026.11, dans HACS : ⋮ → **Dépôts personnalisés**, type **Intégration**, **Télécharger**, puis redémarrez.

</details>

<!-- ha-marketplace:exclude-end -->

Vous aviez **SmartHRT Card 1** (l'ancienne carte) ou le SmartHRT d'origine en YAML ? Voir [Vous venez d'une ancienne version](docs/upgrade.fr.md). Sinon, passez à la suite. Un blocage ? [Questions fréquentes](docs/faq.fr.md).

## 🔥 Configurer une relance seule

1. **SmartHRT** : **Paramètres → Appareils et services → Ajouter une intégration → SmartHRT**, une instance par pièce.
2. **Carte**, au plus simple : **Paramètres → Tableaux de bord → Ajouter → SmartHRT** les affiche toutes. Ou **Ajouter une carte → SmartHRT Card** sur votre tableau de bord, puis choisissez l'instance.
3. **Radiateurs** : sur la carte, ⚙ puis **Automatisation**. Choisissez les radiateurs, puis **Créer l'automation**. En attendant, la carte affiche ⚠ *Radiateurs à choisir*.
4. Facultatif : **🎯 Cible → ⏰ Réveil**, pour que l'heure cible suive votre réveil.

### 🎬 Prise en main rapide

Vidéo sous-titrée (1 min 36) : ajout d'une pièce SmartHRT, ajout de la carte avec l'éditeur visuel, mode expert, lien réveil ⏰.

[![Vidéo de prise en main rapide](images/demo-fr-poster.png)](https://cdn.jsdelivr.net/gh/ebozonne/smartHRT-card2@main/video/demo-fr.mp4)

Cliquer sur l'image pour lire la vidéo dans le navigateur. Fichier dans le dépôt : [video/demo-fr.mp4](video/demo-fr.mp4).

## 🗓️ Configurer une semaine type (bêta)

1. **Ajouter une carte → SmartHRT Orchestrator Card** (déjà dans le tableau de bord SmartHRT), puis ⚙ (administrateurs). `🏢 TRAVAIL` en semaine, `🏠 MAISON` le week-end et `✈️ ABSENT` sont déjà prêts, avec les SmartHRT allumés à ce moment-là.
2. **Touchez un jour, puis ✎** : choisissez son type, et cochez les relances de ce type. Aucune coche : tout est éteint.
3. **Un type de journée en plus**, par exemple le mercredi des enfants : touchez mercredi, ✎, **+ Nouveau mode**, et écrivez `👩‍👧‍👦 ENFANTS`. L'emoji en tête représente le type dans la semaine et sur les cartes étroites. Sans emoji, c'est la première lettre.
4. **Absences** et **Soirée** (facultatif, avec son interrupteur et son heure de coupure) : même liste, même ✎.
5. **Créer l'automatisation**. Ensuite, ✓ enregistre vos changements.

**Un jour pas comme d'habitude ?** ⚙ s'ouvre sur le mode en cours, et ses jours sont colorés dans la semaine jusqu'à la date de retour. 📅 à côté de ✎ passe à la semaine type.

**Renommer ou supprimer** : en modification, touchez une deuxième fois le type choisi. Le premier type et la première absence se renomment, mais ne se suppriment pas. Le mode en cours non plus.

**Une autre heure le mercredi ?** Une relance a une seule heure cible : ajoutez une deuxième instance SmartHRT pour la même pièce, cochée seulement ce jour-là.

**Vous préférez un calendrier**, avec un planning par pièce ? L'intégration Agenda peut remplacer cette carte : [Piloter SmartHRT avec Agenda](docs/agenda.fr.md).

## 💧 Configurer un chauffe-eau

Pour tout appareil sans régulation de température : il chauffe pendant une durée fixe, jusqu'à l'heure cible. Ni apprentissage, ni automatisation, ni SmartHRT.

1. **Paramètres → Appareils et services → SmartHRT Card → Ajouter une relance à durée fixe** : nom, interrupteur, heure cible, durée.
2. **Ajouter une carte → SmartHRT Card**, puis choisissez-la dans la liste.
3. Facultatif : dans ⚙ de la carte orchestrateur, cochez-la dans chaque type de journée, comme une pièce. Elle est éteinte en absence, et prête le jour du retour.

<details>
<summary>Si son interrupteur ne suit pas</summary>

* **Interrupteur retombé pendant la chauffe** : rallumé après 10 s, puis 1, 5 et 15 min, puis toutes les 15 min jusqu'à l'heure cible ; la carte signale alors qu'il ne répond pas. Pour arrêter la chauffe, éteignez la relance, pas l'interrupteur.
* **À l'heure cible**, l'interrupteur est toujours éteint, même s'il a été allumé à la main ou si la relance est éteinte.

</details>

## 📚 Pour aller plus loin

### 📊 Tableau de bord SmartHRT

**Paramètres → Tableaux de bord → Ajouter → SmartHRT** : toutes les cartes, sans rien configurer. Une nouvelle instance SmartHRT y apparaît d'elle-même. Dans vos propres tableaux de bord, Home Assistant propose la bonne carte quand vous choisissez une entité SmartHRT.

### 📊 Tableaux de bord de Home Assistant

* **Tableau de bord par défaut** : chaque instance SmartHRT, chaque relance à durée fixe et l'orchestrateur ont une entité `climate`. Elles apparaissent dans la page **Climat**, et dans la page de leur pièce si l'appareil est rangé dans une pièce. Touchez la tuile : la carte SmartHRT s'ouvre.
* **Entités masquées** : la trentaine d'entités de chaque instance SmartHRT est masquée une fois, pour garder ces pages lisibles. Elles fonctionnent comme avant (cartes, automatisations, historique). Pour en réafficher une : ses paramètres → **Visible** ; elle ne sera plus masquée.

### ⏰ Lien réveil

<details>
<summary>Comment l'heure cible suit le réveil</summary>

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

</details>

### 🔥 Automation de chauffage

SmartHRT calcule **quand** chauffer ; une automation par pièce commande les radiateurs. Créée depuis la carte (⚙ → **Automatisation**), elle coupe à l'heure d'arrêt, chauffe à la relance, et peut préchauffer avant la nuit ou couper si une fenêtre est ouverte.

<img src="images/heating-automation_fr.png" alt="Réglages de l'automatisation de chauffage (exemple)" width="380">

Ses étapes, ses options, et comment écrire la vôtre : [L'automatisation de chauffage](docs/heating-automation.fr.md).

<details>
<summary>Orchestrateur : YAML, Soirée, jour suivant</summary>

```yaml
type: custom:smarthrt-orchestrator-card
toggles: [switch.cheminee]  # facultatif : vos propres interrupteurs
```

* **Rien d'autre à déclarer** : le mode, la date de retour et Soirée sont des entités de l'intégration. Avec plusieurs orchestrateurs, l'éditeur visuel en propose la liste (le premier par défaut).
* **Soirée** : seules les coupures encore à venir sont repoussées. Les heures normales reviennent juste après la coupure repoussée, ou dès que vous l'éteignez. Après minuit, le mode du nouveau jour attend cette coupure : personne ne finit la soirée au froid. Une pièce dont l'heure cible arrive avant la coupure repoussée n'est pas concernée. Le bouton est grisé quand aucune de ses pièces n'est allumée (absence, par exemple).
* **Jour suivant** : à sa coupure, chaque instance regarde si le jour de sa prochaine heure cible a besoin d'elle : le dimanche soir prépare le lundi.

</details>

<details>
<summary>YAML et toutes les options de la SmartHRT Card</summary>

Ajoutez une carte depuis le tableau de bord (**Ajouter une carte → SmartHRT Card**) et choisissez l'instance SmartHRT dans l'éditeur visuel, ou en YAML :

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
prefix: sdb
name: 🛁 Salle de bain
```

| Paramètre | Exemple | Description |
| -------- | -------- | -------- |
| `prefix:` | `salon` | **REQUIS** : l'instance SmartHRT, par le début de ses entity_id (`sensor.salon_…`). Renseigné par l'éditeur visuel. Comme `entity:` dans les cartes Home Assistant : un appareil SmartHRT recréé avec le même nom est retrouvé |
| `device_id:` | *(configurations 2.0)* | Alternative à `prefix` : l'identifiant de l'appareil SmartHRT. Il change si l'appareil est recréé |
| `name:` | `Mon salon` | **FACULTATIF** : titre affiché sur la carte (défaut : nom de l'appareil) |
| `min_temp:` | `13` | **FACULTATIF** : température minimale sur l'arc (défaut : 13) |
| `max_temp:` | `26` | **FACULTATIF** : température maximale sur l'arc (défaut : 26) |
| `history_days:` | `10` | **FACULTATIF** : historique du graphique expert en jours (défaut : 10) |
| `alarm:` | `true` | **FACULTATIF** : affiche le bouton lien réveil ⏰ (défaut : true) |
| `automation:` | `none` | **FACULTATIF** : force l'automation de chauffage de la pièce, à la place du choix fait depuis la carte. `smarthrt` : l'automation SmartHRT ; `automation.mon_chauffage` : votre propre automation ; `none` : pas d'automation |

</details>

## 📝 Changelog

**2.3.0** (bêta) :

* 🏠 Carte orchestrateur, avec le mode, la date de retour et l'interrupteur Soirée fournis par l'intégration (service `set_modes`). Les modes sont représentés par leur emoji, ou leur première lettre.
* 💧 Relance à durée fixe pour un chauffe-eau, avec la même carte, utilisable par l'orchestrateur.
* 📊 Tableau de bord SmartHRT, généré tout seul.
* 🌡️ Une entité `climate` par instance SmartHRT, pour le tableau de bord par défaut : sa tuile ouvre la carte. Les autres entités SmartHRT sont masquées une fois (réaffichables).
* 🌙 Une instance SmartHRT allumée après sa coupure, par n'importe quel moyen, prépare quand même sa relance ; une instance ajoutée est suivie sans redémarrage.
* ⚠ « Radiateurs à choisir » ou « Automatisation de chauffage coupée » sur la carte et dans l'orchestrateur ; **+ Ajouter une relance** dans l'orchestrateur ; une instance créée après sa coupure prépare sa première nuit.
* 🛑 **Arrêter la relance** depuis la carte : touchez 🔥, puis glissez pour confirmer. SmartHRT apprend de la chauffe déjà faite. Chauffe-eau : cette chauffe seulement.
* 🗓️ Réglages de l'orchestrateur un jour à la fois, première semaine type déjà prête, mode en cours affiché d'abord, Soirée jusqu'à 6 h, et la carte SmartHRT à portée de doigt. La date de retour affiche le mode de ce jour-là.
* 📥 La carte s'installe aussi sans SmartHRT, et dit quoi faire ensuite. ⚠ « SmartHRT à mettre à jour » si sa version est trop ancienne. [Questions fréquentes](docs/faq.fr.md).
* 💡 En journée, la carte affiche **ON** seulement quand le chauffage est allumé, **En attente** sinon, et **Désactivé** quand SmartHRT est éteint. Votre propre automatisation peut le dire aussi : service `report_heating`.
* 🎚️ Automatisation de chauffage : un panneau compact, une ligne par réglage. Le chauffage après la cible et la préchauffe se règlent avec − et +, une barre montre la journée, sans chevauchement possible. Corrigé : avec moins de 35 min entre la cible et l'arrêt, le chauffage se coupait au milieu de la préchauffe.
* 📈 Mode expert : graphique des relances, l'erreur de chaque nuit ; boutons plus grands et nommés, onglets en bas.
* 🔮 Prêt pour une prochaine version de SmartHRT : température prévue d'ici l'heure cible, et pourquoi la relance part à cette heure-là.
* 🌍 Corrigé : la première carte d'une page pouvait garder quelques libellés en anglais.

**2.2.0** :

* ⚠️ **Changement de comportement** : SmartHRT OFF désactive désormais aussi l'automatisation de la pièce (blueprint, ou la vôtre indiquée dans `automation:`), quelle que soit l'origine de la coupure. Plus rien ne chauffe **ni ne coupe** : un radiateur allumé reste allumé. Éteignez-le vous-même, ou appelez d'abord `smarthrt_card.heating_now` avec `stop`. SmartHRT ON réactive l'automatisation.
* 🪟 Contacts de fenêtre, en option : chauffage coupé et apprentissage suspendu quand une fenêtre reste ouverte. Automatisation existante : bouton thermostat, choisissez les contacts, **Mettre à jour l'automation**.
* 🏠 Blueprint orchestrateur pour les modes de présence (**bêta** : testé surtout en simulation) : il allume et coupe les instances SmartHRT selon votre sélecteur de mode ; avec une semaine type et une date de retour, les instances du jour suivant prennent le relais à leur coupure. Services `heating_now`, `pause_learning` et `link_automation`.
* ⏰ Heure cible par défaut les jours sans réveil. Lien créé avant cette version : réglez une fois l'heure cible à la main pour la définir.
* Avertissements : automatisation de la pièce désaccordée de SmartHRT, préchauffe plus longue que la période chauffée.

**2.1.0** : 🔥 automation de chauffage créée depuis la carte (blueprint inclus) ; la carte désigne de nouveau l'instance SmartHRT par `prefix:`, un appareil recréé est donc retrouvé ; source du réveil ⏰ : tout capteur horodaté (Sleep as Android en tête), rappels d'agenda ignorés.

**2.0.0** : première version sous forme d'intégration : carte incluse (rien à déclarer dans les ressources Lovelace), éditeur visuel, lien réveil ⏰, boutons « en un clic » My Home Assistant (README et carte), rappel pour supprimer l'ancien plugin de tableau de bord (bouton ⓘ de la carte et alerte dans Réparations), couleurs du graphique expert issues du thème Home Assistant (clair et sombre), vidéo de prise en main.

## 📄 Licence

Voir [LICENSE](LICENSE).
