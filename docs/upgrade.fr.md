# Vous venez d'une ancienne version

[Français](upgrade.fr.md) | [English](upgrade.md) · [← README](../README.fr.md)

> [!NOTE]
> **Nouvel utilisateur ?** Cette page ne vous concerne pas : suivez le [README](../README.fr.md#-installation).

Installez d'abord **SmartHRT Card 2**, puis retirez ce que vous aviez :

| Ce que vous avez aujourd'hui | Comment le reconnaître | Que faire |
|---|---|---|
| **SmartHRT Card 1** | dans la Marketplace (ex-HACS), une carte de type *Tableau de bord*, dépôt `smartHRT-card` (sans le 2) | [Étape A](#a-smarthrt-card-1) |
| **Le fichier `smarthrt-card.js`** | copié à la main dans `/config/www/` | [Étape B](#b-fichier-smarthrt-cardjs) |
| **Le SmartHRT d'origine, en YAML** | un paquet et un tableau de bord en YAML, sans intégration SmartHRT dans *Appareils et services* | [Étape C](#c-smarthrt-dorigine-en-yaml) |

Dans les cas A et B, vos tableaux de bord ne changent pas : le type de carte reste `custom:smarthrt-card`, avec les mêmes options.

## A. SmartHRT Card 1

Dans la Marketplace, ouvrez **SmartHRT Card** (dépôt `smartHRT-card`), ⋮ → **Désinstaller**, puis rechargez la page.

## B. Fichier smarthrt-card.js

1. **Paramètres → Tableaux de bord → ⋮ → Ressources** : supprimez `/local/smarthrt-card.js`.
2. Supprimez `/config/www/smarthrt-card.js`, puis rechargez la page.

## C. SmartHRT d'origine en YAML

1. Installez l'intégration [SmartHRT](https://github.com/CorentinBarban/SmartHRT) et créez une instance par pièce.
2. Retirez l'ancien paquet YAML et ses automatisations **avant** de choisir les radiateurs sur la carte : sinon les deux les commanderaient.
3. Remplacez l'ancien tableau de bord : **Paramètres → Tableaux de bord → Ajouter → SmartHRT**.

L'apprentissage repart de zéro : comptez quelques nuits.

## Déjà sur SmartHRT Card 2

* **Orchestrateur avec vos propres `input_select` et `input_datetime`** : dans ⚙ de la carte, **Utiliser les entités intégrées** reprend vos modes et leurs valeurs, et met à jour l'automatisation de l'orchestrateur. Vos autres automatisations et cartes visent toujours les anciennes entités : modifiez-les avant de les supprimer.
* **Lien réveil créé avant la 2.2.0** : réglez une fois l'heure cible à la main. Elle servira les jours sans réveil.
