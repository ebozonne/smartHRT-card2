[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Statut](https://img.shields.io/badge/statut-b%C3%AAta-yellow.svg)

# SmartHRT Card 2

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

> [!IMPORTANT]
> **Bêta.** Cette intégration remplace le plugin de tableau de bord [smartHRT-card](https://github.com/ebozonne/smartHRT-card). Elle fournit la même carte, plus le **lien réveil** ⏰ : l'heure cible d'une pièce suit la prochaine alarme de votre téléphone.

---

🙏 **Remerciements à [@CorentinBarban](https://github.com/CorentinBarban)** : auteur du [fork de SmartHRT](https://github.com/CorentinBarban/SmartHRT) pour lequel cette carte est conçue.

Une intégration Home Assistant pour piloter et suivre la relance du chauffage avec [SmartHRT](https://github.com/CorentinBarban/SmartHRT), une carte par pièce.

🛠️ **Prérequis** : installer et configurer [SmartHRT](https://github.com/CorentinBarban/SmartHRT) (une instance par pièce).

## 📸 Captures d'écran

![Interface principale et mode expert (analyse RCth)](images/smarthrt-card-lovelace.png)

## ✨ Fonctionnalités

* **Carte incluse** : la carte est chargée par l'intégration. Rien à déclarer dans les ressources Lovelace, aucune version à incrémenter après une mise à jour.
* **Éditeur visuel** : choix de l'instance SmartHRT dans une liste, nom, plage de température, historique du graphique expert. Pas besoin de YAML.
* **Lien réveil ⏰** : l'heure cible suit la prochaine alarme d'un téléphone (application Home Assistant Companion), pièce par pièce.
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

> [!NOTE]
> Tant que SmartHRT Card 2 est en bêta, activez les pré-versions de ce dépôt dans HACS pour voir les versions bêta.

### 🔄 Si vous utilisez le plugin smartHRT-card

1. Installez cette intégration (étapes ci-dessus).
2. HACS : supprimez l'ancien plugin de tableau de bord **SmartHRT Card**, puis rechargez la page.

> [!TIP]
> Vos tableaux de bord continuent de fonctionner sans changement : le type de carte reste `custom:smarthrt-card`, et les configurations `prefix:` sont toujours acceptées. Ouvrez une carte dans l'éditeur visuel pour la passer au choix de l'appareil SmartHRT.

## ⚙️ Configuration de la carte

Ajoutez une carte depuis le tableau de bord (**Ajouter une carte → SmartHRT Card**) et choisissez l'instance SmartHRT dans l'éditeur visuel, ou en YAML :

```yaml
grid_options:
  columns: 6
type: custom:smarthrt-card
device_id: <appareil SmartHRT>
name: 🛁 Salle de bain
```

### Paramètres YAML disponibles

| Paramètre | Exemple | Description |
| -------- | -------- | -------- |
| `device_id:` | *(renseigné par l'éditeur visuel)* | L'instance SmartHRT (appareil). `device_id` ou `prefix` requis |
| `prefix:` | `salon` | Ancienne forme : le nom de l'instance SmartHRT (préfixe des entity_id) |
| `name:` | `Mon salon` | **FACULTATIF** : titre affiché sur la carte (défaut : nom de l'appareil) |
| `min_temp:` | `13` | **FACULTATIF** : température minimale sur l'arc (défaut : 13) |
| `max_temp:` | `26` | **FACULTATIF** : température maximale sur l'arc (défaut : 26) |
| `history_days:` | `10` | **FACULTATIF** : historique du graphique expert en jours (défaut : 10) |
| `alarm:` | `true` | **FACULTATIF** : affiche le bouton lien réveil ⏰ (défaut : true) |

## ⏰ Lien réveil

> [!NOTE]
> Nécessite l'application Home Assistant Companion sur le téléphone, avec le capteur **Prochaine alarme** activé (`sensor.<téléphone>_next_alarm`).

1. Sur la carte, ouvrez **🎯 Cible**, puis appuyez sur **⏰ Réveil**.
2. Un appareil **SmartHRT alarme <pièce>** est créé, avec :
   * un interrupteur **Cible sur réveil** ;
   * un sélecteur **Source réveil** : le capteur `*_next_alarm` du téléphone (présélectionné s'il n'y a qu'un téléphone).
3. Appuyez de nouveau sur ⏰ pour activer ou désactiver le lien. Pour retirer le lien, supprimez l'appareil.

Mise à jour de l'heure cible :

* quand la prochaine alarme du téléphone change ;
* une minute après chaque heure cible, c'est-à-dire après chaque cycle de relance : une alarme réglée plusieurs jours à l'avance est prise en compte la veille ;
* seule une alarme d'**aujourd'hui ou de demain** est utilisée ; sinon la dernière heure cible est conservée ;
* rien ne change pendant une relance.

## 📝 Changelog

**2.0.0 (bêta)** : première version sous forme d'intégration : carte incluse, éditeur visuel, lien réveil ⏰. Bêta 2 : boutons « en un clic » My Home Assistant (README et carte). Bêta 3 : rappel pour supprimer l'ancien plugin de tableau de bord (bouton ⓘ de la carte et alerte dans Réparations). Bêta 4 : axes du graphique expert lisibles en thème clair (couleurs du thème Home Assistant), vidéo de prise en main.

## 📄 Licence

Voir [LICENSE](LICENSE).
