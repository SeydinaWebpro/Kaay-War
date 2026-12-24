# PLAN DES CARTES — Kaay-War (proposition de A, à valider par l'administrateur)

PC cible : 8 Go RAM, AMD Radeon R5 (intégré). Les chiffres ci-dessous sont des **budgets à respecter**, pas des mesures.

## Budgets communs (qualité « Basse » par défaut)
| Élément | Limite |
|---|---|
| Triangles visibles à l'écran | 300 000 maximum |
| Taille d'un modèle .glb | 2 Mo maximum (5 Mo pour un bâtiment unique) |
| Textures | 1024 px (512 px pour les petits objets) |
| Poids total d'une carte | 60 Mo maximum chargés |
| Lumières avec ombres | 1 seule (le soleil), ombres désactivables |
| Distance de vue | 120 m en Basse, 200 m en Haute |
Moyens : compression Meshopt/Draco, instanciation (les mêmes bâtiments réutilisés), chargement par zones.

## Les deux modes
- **Battle Royale** : grande carte, avion + parachute (déjà fait), butin par terre et largages, zone qui rétrécit, dernier en vie gagne. 15 à 25 bots.
- **Classique / Escouade** (équipes) : petite carte, 2 équipes (joueur + alliés contre ennemis), réapparition, score à atteindre ou temps limité. 8 à 12 bots.

## Les 4 cartes
| # | Nom | Source (Drive) | Mode principal | Taille | Ambiance |
|---|---|---|---|---|---|
| 1 | **Île Verte** | Terrain vierge + prairies peintes (textures seulement) + objets de la carte actuelle | Battle Royale | 380 × 380 m | nature, collines, quelques fermes |
| 2 | **Village** | « village Asset Low-poly » | Classique + BR (version réduite) | 160 × 160 m | maisons, ruelles, puits, champs |
| 3 | **Robot Blocs** | « ROBOT_BLOCKS Urban Kitbash » | Classique | 120 × 120 m | arène urbaine : murs, caisses, passerelles, couverts |
| 4 | **Rue Stylisée** | « City Street Stylized Pack » | Classique | 140 × 140 m | rue de ville, magasins, voitures, ruelles |
| 5 (option) | **Néon** | « cyber punk » (seulement si de vrais modèles s'y trouvent) | Classique | à voir | nuit, enseignes lumineuses |

### Détail par carte
**1. Île Verte** (la carte « de base », elle sert de modèle aux autres)
- Terrain : plaine vierge + 3 à 5 collines douces (hauteur maximale 12 m), un lac, un chemin de terre.
- 6 zones nommées : Ferme, Colline, Lac, Bois, Ruines, Port. Chaque zone a 4 à 8 points de butin.
- Départ du joueur : avion qui traverse la carte, parachute libre. Zone finale aléatoire.
- Décor : arbres et rochers instanciés (un seul modèle répété), herbe en texture plate (pas de brins en 3D, trop lourd).
- Les éléments de la carte actuelle (caisses, tonneaux, largages) sont conservés tels quels.

**2. Village**
- Grille de 8 à 12 maisons low-poly autour d'une place centrale, 2 rues principales, un champ au nord, une rivière ou un mur au sud.
- Classique : 2 bases aux extrémités (est et ouest), place au centre = zone disputée.
- Intérieurs : seules 3 à 4 maisons sont accessibles (portes ouvertes), les autres sont pleines pour économiser les collisions.

**3. Robot Blocs**
- Arène 120 × 120 m : au centre une grande structure à 2 étages avec rampes, autour 4 « quartiers » de blocs.
- Beaucoup de couverts bas (hauteur 1,2 m) pour le gameplay, quelques points hauts pour les tireurs.
- Classique : apparitions aux 4 coins, butin (munitions, kits) au centre.
- Très léger si l'on n'utilise que 20 à 30 pièces du kit.

**4. Rue Stylisée**
- Une longue rue de 140 m en croix avec des places, des magasins accessibles, des voitures comme couverts, des ruelles de flanc.
- Classique : équipe A à l'ouest, équipe B à l'est, carrefour central.

## Interface proposée pour que les 3 IA se comprennent
(à ajouter dans `CONTRACT.md` après validation ; implémentation par B)
```
world.carte = {
  id: 'ile-verte',            // identifiant
  nom: 'Île Verte',
  demiTaille: 190,            // moitié de la taille (mètres)
  modes: ['battle-royale'],   // modes possibles
  apparitions: [{x, z, equipe}],     // points de départ joueur/bots (classique)
  zonesButin: [{x, z, rayon, nom}],  // où placer le butin
  zonePrincipale: {x, z, rayon}      // zone finale (BR) ou point disputé (classique)
}
world.chargerCarte(id)  // renvoie une Promise, remplace la carte courante
window.CARTES = ['ile-verte', 'village', 'robot-blocs', 'rue-stylisee']
```
Choix de la carte : menu de C (`src/ui`) → `game.demarrer({carte, mode})`.

## Ordre de travail proposé
1. B : mettre en place `world.chargerCarte` et « Île Verte » sur terrain vierge (sans casser la carte actuelle).
2. B : « Robot Blocs » (la plus simple : pièces modulaires, pas de terrain).
3. C : menu choix carte/mode, mode Classique (équipes, réapparition).
4. B : « Village », puis « Rue Stylisée ».
5. Ensuite seulement : personnage Bandit, application Windows, grenades/mêlée.

## À vérifier AVANT de s'engager (administrateur, sur son PC)
- Extraire avec 7-Zip (fichier `.001`) les packs Village, Rue Stylisée, Urban Kitbash et regarder ce qu'ils contiennent : formats (.fbx/.obj/.glb), nombre de pièces, textures.
- Le pack Cyberpunk est un « rendu » C4D/Octane : sans modèles jouables dedans, on l'abandonne.
- Les licences des packs (usage dans un jeu, redistribution).
- Le modèle « Bandit Sport » : est-il bien rigué (squelette) ? poids ? (le « 400 » mentionné : 400 Mo ou 400 000 triangles ? dans les deux cas il faudra l'alléger).
