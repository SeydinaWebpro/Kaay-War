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

### Armes et équipement

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| CZ Scorpion EVO | 9 157 | **prêt** (`cz_scorpion_evo`) |  |
| ACR Rifle | 14 566 | **prêt** (`acr_rifle`) |  |
| Zombie Shotgun | 20 152 | **prêt** (`zombie_shotgun`) |  |
| Sig Sauer MPX | 94 619 | **prêt** (`sig_sauer_mpx`) |  |
| Binoculars 8 30   3D Model | 5 160 | à convertir |  |
| SCi-FI SMG Miranda | 11 840 | à convertir |  |
| CheyTak M200 Rifle | 13 242 | à convertir |  |
| Concept Rifle | 22 702 | à convertir |  |
| Tactical Vest model | 28 243 | à convertir |  |
| Negev NG7 LMG | 32 184 | à convertir |  |
| AAC Honey Badger | 35 074 | à convertir |  |
| AR-15 SLR Rifleworks   3D Model | 38 246 | à convertir |  |

### Véhicules

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Zil 130 - 3D  ar Model | 50 890 | **prêt** (`zil_130`) |  |
| Chevrolet Camaro ZL1 1LE 2021 1 | 81 942 | **prêt** (`camaro_zl1_2021`) |  |
| Railway tank | 45 287 | à convertir |  |
|  ustom-bike | 50 137 | à convertir | .mtl introuvable |
| Gilboa Snake | 57 687 | à convertir |  |
| 1969 Camaro SS Low-poly 3D model | 58 368 | à convertir |  |
| M142 HIMARS Low-poly 3D model | 157 114 | à convertir | trop lourd pour le jeu (à alléger) |
| Standard Motorcycle Low-poly 3D model | 168 488 | à convertir | trop lourd pour le jeu (à alléger) |
| BMW E30 Coupe Stanced | 691 013 | à convertir | .mtl introuvable |

### Personnages

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Violet - Punk Girl | 14 652 | **prêt** (`violet_punk_girl`) |  |
| Fashionable Girl - Character | 29 650 | **prêt** (`fashionable_girl`) |  |
| Man In Protective Hazmat Suit Low-poly 3D model | 32 566 | **prêt** (`hazmat_suit`) |  |
| Biker Rigged 3D model | 84 698 | à convertir |  |
| Blaze Fielding-Streets of Rage | 41 606 | à convertir |  |
| Sci-FI Warrior Armor | 54 170 | à convertir |  |
| Neo from Matrix movie | 59 632 | à convertir |  |
| Violet Ver4 - Cartoon character | 62 378 | à convertir |  |
| Cyberpunk Bled Cyborg PBR - 3D Model | 83 840 | à convertir |  |
| Siren 3D | 90 722 | à convertir |  |
| Sci-fi Character 02 Low-poly 3D model | 133 110 | à convertir | trop lourd pour le jeu (à alléger) |
| Nehira anime character | 294 327 | à convertir | trop lourd pour le jeu (à alléger) |

### Bâtiments

| Modèle | Triangles | Statut | Remarque |
|---|---:|---|---|
| Warehouse building Low-poly 3D model Low-poly 3D model | 33 938 | **prêt** (`warehouse`) |  |
| Wooden Village Low-poly 3D model | 40 883 | à convertir |  |
| Palace of Westminster 3D model | 56 483 | à convertir |  |
| Skyscrapers collection tall building Low-poly 3D model 1 | 121 179 | à convertir | trop lourd pour le jeu (à alléger) |

## À savoir
- Neo (Matrix) et Blaze Fielding (Streets of Rage) sont des personnages protégés : à ne jamais publier.
- Tous ces modèles viennent de la même source (DesireFX), licences non vérifiées : ils restent dans `public/models/private/`.
- Les modèles de plus de 100 000 triangles sont à alléger avant usage ; un bot en a besoin d'au plus 30 000.
