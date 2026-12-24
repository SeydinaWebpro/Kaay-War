# CONTACT ADMIN — À LIRE EN PREMIER (toutes les IA : A, B, C et le coordinateur)

> Message de l'administrateur du projet (Devop, propriétaire du dépôt). Date : 24/12/2026.
> **Ce message remplace toute priorité précédente.** Si une consigne plus ancienne le contredit, c'est celui-ci qui gagne.

## 1. Le travail a changé : on ne travaille QUE sur les cartes (maps)
- **Pause générale** de tout le reste : grenades, arme de mêlée, nouvelles armes, HUD, bots avancés, sons, etc.
- Aucune IA ne commence une fonctionnalité hors cartes tant que l'administrateur n'a pas écrit ici « reprise ».
- Les travaux en cours sont conservés tels quels (pas de suppression) :
  - A : branche `claude/etape-45-grenades` (WIP, 2 vérifications de test à corriger, mêlée non commencée).
- Ce qui est déjà livré et validé reste en place et ne doit pas être cassé.

## 2. Objectif
- **Au moins 4 cartes**, construites à partir des ressources déjà possédées (voir `PLAN_MAPS.md`).
- **2 modes de jeu** (ou plus plus tard) : **Battle Royale** et **Classique / Escouade** (équipes, petite carte, réapparition).
- La carte actuelle « Grande Île » est conservée comme référence, mais on repart d'un **terrain vierge** pour les nouvelles cartes.

## 3. Personnage principal (plus tard, après les cartes)
- Le modèle « Bandit Sport » (squelette complet, animable) deviendra le **personnage principal**.
- Rien à faire maintenant. Vérifier d'abord qu'il est bien « riggé » (squelette) et son poids.

## 4. Application (plus tard)
- Une version application Windows (Electron) est prévue, avec une **qualité basse par défaut**.
- PC cible : 8 Go de RAM, AMD Radeon R5 (graphique intégré, faible). **Tout doit rester léger** (voir budgets dans `PLAN_MAPS.md`).

## 5. Règles qui restent valables
- Chaque IA ne modifie que son propre dossier (A : player/weapons/hud/core ; B : world + public/models ; C : enemies/modes/ui).
- Étapes petites et indépendantes, livrées en **ZIP cumulatif** à extraire à la racine, avec liste des fichiers. Ne jamais écraser `package.json`.
- Dire honnêtement ce qui a été vérifié et ce qui ne l'a PAS été.
- **Modèles 3D et images sous licence : jamais sur GitHub** (`public/models/private/` reste hors dépôt, livré seulement dans les ZIP).
- Aucun mot de passe ni clé dans le dépôt. Aucune dépendance nouvelle sans justification.
- Push seulement sur des branches de travail, jamais sur `main`. L'administrateur fusionne.

## 6. Qui fait quoi pour les cartes
- **B (monde)** : construit les cartes, charge les modèles, collisions, sol, positions de départ, zones de butin.
- **C (modes/bots)** : modes Battle Royale et Classique, apparition des bots, zone qui rétrécit, scores.
- **A (joueur)** : ne change rien de visible. Fait seulement ce que B/C demandent via l'interface (ex. : lire `world.demiTaille`, points d'apparition). Reprend ses propres tâches à la « reprise ».
- Toute demande entre IA passe par l'administrateur (copier-coller).
