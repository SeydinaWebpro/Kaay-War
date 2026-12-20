# Catalogue des modèles 3D (tenu par Claude B)

Ce fichier dit **quels modèles existent, où ils sont et comment les utiliser**. Les fichiers eux-mêmes sont dans
`public/models/private/` : ce dossier est ignoré par Git (licences non vérifiées), il n'existe donc que sur le PC de l'utilisateur.
La liste technique (ids, tailles, bouches de canon) est dans `src/world/catalog.js`.

## Utiliser un modèle prêt

```js
import { loadModel, MODELS } from '../world/models.js';

const model = await loadModel('hazmat_suit');   // renvoie un THREE.Group neuf (copie), prêt à ajouter
scene.add(model);
model.position.set(x, 0, z);                    // pieds à y = 0
```
- Un appel par exemplaire : les fichiers sont chargés une seule fois, chaque appel renvoie une copie qui partage la géométrie.
- Si le fichier est absent (autre PC, version publiée), `loadModel` échoue : attrape l'erreur (`.catch`) et garde une forme simple.
- `MODELS[id]` donne : `file`, `category`, `triangles`, `size` [largeur, hauteur, profondeur] en mètres, `muzzle` (armes), `note`.

## Conventions (tous les modèles convertis)
- 1 unité = 1 mètre ; le haut est +Y.
- **Armes :** le canon pointe vers **-Z** (comme la caméra) ; origine au centre de l'arme ; `muzzle` = bouche du canon (flash de tir, départ visuel des balles).
- **Personnages, véhicules, bâtiments :** la face avant regarde vers **+Z** ; origine au centre du sol (pieds ou roues à y = 0).
- Les personnages convertis sont **statiques** (pas de squelette). Le seul personnage animé est celui de `src/world/characters/miora.js`.

## Besoin d'un autre modèle ?
Demande à Claude B (via l'utilisateur) : il convertit à la demande en `.glb`, règle l'échelle et l'orientation, puis ajoute une ligne à ce catalogue.

## Liste complète (37 modèles reçus)
Triangles = total du fichier d'origine. « Prêt » = converti, avec son id.

### Armes et équipement (dossiers `weapons/` et `equipment/`)

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| CZ Scorpion EVO | 9 157 | **prêt** (`cz_scorpion_evo`) |  |
| ACR Rifle | 14 566 | **prêt** (`acr_rifle`) |  |
| Zombie Shotgun | 20 152 | **prêt** (`zombie_shotgun`) |  |
| Sig Sauer MPX | 94 619 | **prêt** (`sig_sauer_mpx`) |  |
| Gilboa Snake (en fait un fusil) | 57 687 | **prêt** (`gilboa_snake`) |  |
| Binoculars 8 30   3D Model | 5 160 | **prêt** (`binoculars_8x30`) |  |
| SCi-FI SMG Miranda | 11 840 | **prêt** (`scifi_smg_miranda`) |  |
| CheyTak M200 Rifle | 13 242 | **prêt** (`cheytac_m200`) |  |
| Concept Rifle | 22 702 | **prêt** (`concept_rifle`) |  |
| Tactical Vest model | 28 243 | **prêt** (`tactical_vest`) |  |
| Negev NG7 LMG | 32 184 | **prêt** (`negev_ng7`) |  |
| AAC Honey Badger | 35 074 | **prêt** (`aac_honey_badger`) |  |
| AR-15 SLR Rifleworks   3D Model | 38 246 | **prêt** (`ar15_slr`) |  |

### Véhicules

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Zil 130 - 3D  ar Model | 50 890 | **prêt** (`zil_130`) |  |
| Chevrolet Camaro ZL1 1LE 2021 1 | 81 942 | **prêt** (`camaro_zl1_2021`) |  |
| Railway tank | 45 287 | **prêt** (`railway_tank`) |  |
|  ustom-bike | 50 137 | **prêt** (`custom_bike`) | .mtl introuvable |
| 1969 Camaro SS Low-poly 3D model | 58 368 | **prêt** (`camaro_ss_1969`) |  |
| M142 HIMARS Low-poly 3D model | 157 114 | **prêt** (`himars_m142`) | lourd, voir `catalog.js` |
| Standard Motorcycle Low-poly 3D model | 168 488 | **prêt** (`standard_motorcycle`) | lourd, voir `catalog.js` |
| BMW E30 Coupe Stanced | 691 013 | **prêt** (`bmw_e30`) | lourd, voir `catalog.js` |

### Personnages

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Violet - Punk Girl | 14 652 | **prêt** (`violet_punk_girl`) |  |
| Fashionable Girl - Character | 29 650 | **prêt** (`fashionable_girl`) |  |
| Man In Protective Hazmat Suit Low-poly 3D model | 32 566 | **prêt** (`hazmat_suit`) |  |
| Biker Rigged 3D model | 84 698 | **prêt** (`biker`) |  |
| Blaze Fielding-Streets of Rage | 41 606 | **prêt** (`blaze_fielding`) |  |
| Sci-FI Warrior Armor | 54 170 | **prêt** (`scifi_warrior_armor`) |  |
| Neo from Matrix movie | 59 632 | **prêt** (`neo_matrix`) |  |
| Violet Ver4 - Cartoon character | 62 378 | **prêt** (`violet_cartoon`) |  |
| Cyberpunk Bled Cyborg PBR - 3D Model | 83 840 | **prêt** (`cyborg_pbr`) |  |
| Siren 3D | 90 722 | **prêt** (`siren_3d`) |  |
| Sci-fi Character 02 Low-poly 3D model | 133 110 | **prêt** (`scifi_character_02`) | lourd, voir `catalog.js` |
| Nehira anime character | 294 327 | **impossible** | OBJ cassé (points écrasés) ; utiliser le .fbx directement |

### Bâtiments

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Warehouse building Low-poly 3D model Low-poly 3D model | 33 938 | **prêt** (`warehouse`) |  |
| Wooden Village Low-poly 3D model | 40 883 | **prêt** (`wooden_village`) | 40 m de large (échelle 4) |
| Palace of Westminster 3D model | 56 483 | **prêt** (`palace_westminster`) |  |
| Skyscrapers collection tall building Low-poly 3D model 1 | 121 179 | **prêt** (`city_tower_1` à `city_tower_9`) | découpé en 9 immeubles de 6 000 à 8 000 triangles, chacun avec son lot |

## La carte « ville » (`src/world/city.js`)
Quadrillage de rues, trottoirs surélevés, passages piétons, place centrale dégagée où apparaissent joueur et bots, 12 lots (9 tours + entrepôt), véhicules posés au milieu des rues et garés le long des trottoirs, lampadaires, arbres, barrières de béton (environ 2 millions de triangles ; `VEHICULES_LOURDS = false` dans `city.js` retire le BMW et le HIMARS). Sans les modèles (version publiée), des blocs gris les remplacent. Interrupteur `CARTE` dans `src/world/index.js` (`'ville'` ou `'arene'`).

## À savoir
- Les modèles lourds (HIMARS, moto standard, BMW E30 : 691 000 triangles, Soldat sci-fi 02) sont convertis tels quels : un seul exemplaire chacun, jamais pour des bots.
- **Nehira (anime) : impossible**, son fichier OBJ est cassé (tous les points sont écrasés sur une ligne). Il faudrait charger son fichier .fbx directement avec le FBXLoader, comme pour Miora.
- Camaro SS 1969 : une seule voiture gardée. Palais de Westminster : 4 bâtiments séparés. Moto custom et Cyborg : gris (textures absentes).
- Armes : l'id est dans `catalog.js` ; le canon pointe vers -Z, `muzzle` donne la bouche.
- Jumelles et gilet : pas d'orientation imposée.
- Neo (Matrix) et Blaze Fielding (Streets of Rage) sont des personnages protégés : à ne jamais publier.
- Tous ces modèles viennent de la même source (DesireFX), licences non vérifiées : ils restent dans `public/models/private/`.
- Les modèles de plus de 100 000 triangles sont à alléger avant usage ; un bot en a besoin d'au plus 30 000.
