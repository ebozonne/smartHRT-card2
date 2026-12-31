# Questions fréquentes

🇬🇧 [English](faq.md) · [Retour au README](../README.fr.md)

L'ordre le plus simple : **SmartHRT → SmartHRT Card → tableau de bord SmartHRT → radiateurs → orchestrateur**. Un autre ordre marche aussi, rien n'est à refaire.

## Installation

**La carte est installée, mais je n'ai pas SmartHRT.** Ajoutez-le quand vous voulez : sa carte apparaît sans redémarrer SmartHRT Card.

**J'ai seulement un chauffe-eau.** SmartHRT est inutile : [Configurer un chauffe-eau](../README.fr.md#-configurer-un-chauffe-eau).

**"SmartHRT Card" n'est pas dans la liste des cartes, ou la carte affiche une erreur.** Vérifiez que l'intégration est bien ajoutée dans **Paramètres → Appareils et services** (l'installer depuis la Marketplace ne suffit pas), puis rechargez la page (Ctrl + F5 ; sur le téléphone, fermez et rouvrez l'application).

**⚠ SmartHRT à mettre à jour.** La carte ne trouve pas les entités dont elle a besoin. Mettez SmartHRT à jour (2.3.0 ou plus récent), puis redémarrez Home Assistant. Déjà à jour ? Réactivez les entités désactivées de l'appareil SmartHRT.

## Chauffage

**⚠ Radiateurs à choisir.** SmartHRT calcule l'heure, mais rien ne chauffe encore : touchez le message, choisissez les radiateurs, puis **Créer l'automation**.

**⚠ Automatisation de chauffage coupée.** Réactivez-la dans **Paramètres → Automatisations et scènes**.

**Blueprint introuvable.** Rechargez SmartHRT Card (**Appareils et services → SmartHRT Card → ⋮ → Recharger**) : elle remet ses blueprints en place.

**La première nuit n'est pas à l'heure.** C'est normal : SmartHRT apprend votre pièce en quelques nuits.

## Orchestrateur

**J'ai commencé par l'orchestrateur, avant toute relance.** Pas de souci : ajoutez vos relances, puis ⚙ → un jour → ✎ → cochez-les → ✓.

**Une pièce chauffe alors que je suis absent.** Elle n'est sans doute dans aucun mode : l'orchestrateur ne touche pas aux relances qu'il ne connaît pas. ⚙ la signale (⚠ *dans aucun mode*) : cochez-la dans un type de journée au moins.

**Le mode change, mais rien ne suit.** Touchez **Créer l'automatisation** dans ⚙, ou vérifiez qu'elle est activée.

## Supprimer, réinstaller

**J'ai supprimé puis recréé une instance SmartHRT.** Avec le même nom, son automatisation et ses modes sont retrouvés. Avec un autre nom, choisissez-la de nouveau. L'apprentissage repart de zéro.

**J'ai supprimé SmartHRT Card.** SmartHRT et vos automatisations restent. En la réinstallant, les radiateurs sont retrouvés ; les modes de l'orchestrateur sont à recréer.

Toujours bloqué ? [Ouvrez une issue](https://github.com/ebozonne/smartHRT-card2/issues) avec vos versions de Home Assistant, SmartHRT et SmartHRT Card.
