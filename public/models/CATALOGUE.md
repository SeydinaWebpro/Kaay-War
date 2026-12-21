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
Quadrillage de rues (largeur 14 m), place centrale dégagée où apparaissent joueur et bots, 12 lots (9 tours + entrepôt), véhicules en couverture, barrières de béton. Sans les modèles (version publiée), des blocs gris les remplacent. Interrupteur `CARTE` dans `src/world/index.js` (`'ville'` ou `'arene'`).

## À savoir
- Les modèles lourds (HIMARS, moto standard, BMW E30 : 691 000 triangles, Soldat sci-fi 02) sont convertis tels quels : un seul exemplaire chacun, jamais pour des bots.
- **Nehira (anime) : impossible**, son fichier OBJ est cassé (tous les points sont écrasés sur une ligne). Il faudrait charger son fichier .fbx directement avec le FBXLoader, comme pour Miora.
- Camaro SS 1969 : une seule voiture gardée. Palais de Westminster : 4 bâtiments séparés. Moto custom et Cyborg : gris (textures absentes).
- Armes : l'id est dans `catalog.js` ; le canon pointe vers -Z, `muzzle` donne la bouche.
- Jumelles et gilet : pas d'orientation imposée.
- Neo (Matrix) et Blaze Fielding (Streets of Rage) sont des personnages protégés : à ne jamais publier.
- Tous ces modèles viennent de la même source (DesireFX), licences non vérifiées : ils restent dans `public/models/private/`.
- Les modèles de plus de 100 000 triangles sont à alléger avant usage ; un bot en a besoin d'au plus 30 000.


## Lot 2 (venu du dépôt Kaay-War-Assets)
| Nom | Triangles | Statut | Remarque |
|---|---|---|---|
| Clé à molette et tournevis | 4 144 | **prêt** (`wrench`) | deux outils dans le même fichier |
| Four fait main | 1 700 | **prêt** (`hand_made_furnace`) |  |
| Charrette médiévale | 1 960 | **prêt** (`medieval_dray`) | les brancards (côté cheval) vers l'avant +Z |
| Ordinateur portable cyberpunk | 7 921 | **prêt** (`cyberpunk_laptop`) |  |
| Adolescent en sweat | 16 530 | **prêt** (`teenager_hoodie`) | pose en T  statique |
| Game Boy rétro | 16 028 | **prêt** (`gameboy_retro`) |  |
| Saleen GT4 2020 (course) | 98 306 | **prêt** (`saleen_gt4`) | 98 000 triangles : lourd |
| Navire de soutien MBK 161 | 32 774 | **prêt** (`ship_support_mbk161`) | 30 m ; sens de l'avant à vérifier |
| Véhicule militaire blindé | 34 543 | **prêt** (`military_car`) | sens de l'avant à vérifier |
| Camion Citroën T-45 | 29 045 | **prêt** (`citroen_t45_truck`) | gris (sans texture) |
| Nain stylisé | 19 588 | **prêt** (`stylized_dwarf`) | statique |
| AK-28 (concept) | 5 954 | **prêt** (`ak28_concept`) |  |
| Pistolet-mitrailleur Altered Carbon | 4 539 | **prêt** (`altered_carbon_gun`) |  |
| Bane Brawny | 14 226 | **prêt** (`bane_brawny`) | statique ; personnage protégé (Batman) : usage local |
| Fille cartoon | 32 647 | **prêt** (`cartoon_girl`) | statique |
| Lada 1200 (VAZ 2101) | 20 186 | **prêt** (`lada_1200`) | sens de l'avant à vérifier |
| Gundam (mécha ailé) | 29 354 | **prêt** (`gundam_maneuvering`) | 2 6 m ; protégé (Gundam) : usage local |
| Gilet militaire | 3 896 | **prêt** (`military_vest`) |  |
| Casque post-apocalyptique | 9 722 | **prêt** (`post_apocalyptic_helmet`) |  |
| RE-45 Auto (pistolet) | 3 564 | **prêt** (`re45_auto`) | personnage/arme protégée (Apex Legends) : usage local |
| Homme (modèle de base nu) | 45 584 | **prêt** (`male_base_mesh`) | statique  sans habits |
| Tireuse Red Moon (sniper) | 38 543 | **prêt** (`red_moon_sniper`) | posée sur un disque de socle (non retiré) |
| Console sci-fi Archie | 39 648 | **prêt** (`scifi_console_archie`) |  |
| Panneau de contrôle sci-fi V27 | 9 112 | **prêt** (`scifi_controller_v27`) |  |
| Drone sci-fi | 33 678 | **prêt** (`scifi_drone_01`) |  |
| Panneau de contrôle sci-fi V12 | 17 128 | **prêt** (`scifi_controller_v12`) |  |
| Oscilloscope soviétique | 5 784 | **prêt** (`soviet_oscilloscope`) | face avant vers +Z |
| Robot distributeur (mécha) | 38 035 | **prêt** (`vending_robot_mech`) | face vers +Z |
| Chevalier-empereur en armure | 16 172 | **prêt** (`villain_armor_knight`) | statique |

Dossiers : `weapons/`, `vehicles/`, `characters/`, `equipment/`, `props/` (dans `public/models/private/`).


## Lot 3 (dépôt Kaay-War-Assets)
| Nom | Triangles | Statut | Remarque |
|---|---|---|---|
| Androïde féminin (Droid) | 23 466 | **prêt** (`droid_android`) | statique |
| Ingénieur Gorgona | 13 427 | **prêt** (`gorgona_engineer`) | personnage allongé au sol (couché)  statique |
| Mécha lourd (Heavy Lifter) | 280 949 | **prêt** (`heavy_lifter_mech`) | lourd (281 000 triangles  12 Mo) ; gris  sans texture ; 4 m de haut ; un seul exemplaire |
| MP7 (pistolet-mitrailleur) | 10 855 | **prêt** (`mp7_smg`) | protégé (marque) : usage local |
| Mad Max Interceptor | 42 835 | **prêt** (`mad_max_interceptor`) | noire ; film protégé : usage local |
| Renault 4CV 1960 (rouillée) | 37 383 | **prêt** (`renault_4cv_1960`) | sens de l'avant à vérifier |


## Lot 4 (dépôt Kaay-War-Assets)
| Nom | Triangles | Statut | Remarque |
|---|---|---|---|
| Revolver PROKO .357 Magnum | 30 064 | **prêt** (`revolver_proko357`) |  |
| Agente sci-fi (femme) | 26 094 | **prêt** (`sci_fi_girl_agent`) | statique |
| Bus scolaire rouillé | 44 352 | **prêt** (`school_bus_rusty`) | sens de l'avant à vérifier |
| Cirilla (The Witcher  fan art) | 131 282 | **prêt** (`cirilla_witcher`) | 131 000 triangles ; personnage protégé : usage local |
| Soldat futuriste | 18 794 | **prêt** (`futuristic_soldier`) | statique |
| Climatiseur extérieur | 5 832 | **prêt** (`ac_unit`) |  |
| Gordon Freeman (Half-Life  fan art) | 79 036 | **prêt** (`gordon_freeman`) | personnage protégé : usage local |
| Radical Firearms RF-15 | 85 489 | **prêt** (`rf15_rifle`) |  |
| Liz (femme  batte de baseball) | 125 316 | **prêt** (`liz_base_mesh`) | 125 000 triangles |
| Camion de pompiers ancien | 99 959 | **prêt** (`vintage_fire_truck`) | gris (sans texture) |
| Jante Volk Racing 21C | 129 300 | **prêt** (`volk_racing_rim`) | roue seule  129 000 triangles |
| Tracteur Peterbilt | 19 448 | **prêt** (`peterbilt_truck`) |  |
| Pompe à essence ancienne | 3 992 | **prêt** (`vintage_gas_pump`) | face avant vers +Z |
| Cyber-ninja | 130 880 | **prêt** (`cyber_ninja`) | 131 000 triangles |
| Fusil à plasma (DOOM) | 34 898 | **prêt** (`doom_plasma_rifle`) | sens du canon à vérifier ; protégé : usage local |
| Desert Runner (véhicule à 6 roues) | 34 853 | **prêt** (`desert_runner`) | sens de l'avant à vérifier |
| Guerrière (épée) | 63 038 | **prêt** (`girl_warrior`) | statique |
| Robot lourd blindé | 86 676 | **prêt** (`heavy_armored_robot`) | statique |
| Mitrailleuses M60 sur trépied | 134 332 | **prêt** (`m60_tripods`) | 2 exemplaires dans le même fichier ; 134 000 triangles |
| Mitrailleur couché au sol | 28 842 | **prêt** (`machine_gunner_lying`) | personnage allongé  statique |
| Mini UZI | 14 011 | **prêt** (`mini_uzi`) |  |
| Antenne satellite portable MS077 | 98 786 | **prêt** (`satellite_antenna_ms077`) |  |
| Fusil de précision | 17 817 | **prêt** (`precision_rifle`) |  |
| Revolver R8 | 60 384 | **prêt** (`r8_revolver`) | 2 exemplaires (paire) ; sens à vérifier |
| Console informatique sci-fi | 25 458 | **prêt** (`console_computer_base3`) |  |
| Robot sci-fi 01 | 70 900 | **prêt** (`scifi_robot_01`) | statique |
| Fusil sci-fi VSS | 47 398 | **prêt** (`scifi_vss`) |  |
| Mécha sci-fi 00 | 53 636 | **prêt** (`scifi_mech_00`) | statique |
| Casque sci-fi | 20 612 | **prêt** (`scifi_helmet`) |  |
| Table stylisée sci-fi | 200 044 | **prêt** (`scifi_stylized_table`) | 200 000 triangles : lourd |
| Pack d'animaux stylisés (vache  zèbre…) | 176 916 | **prêt** (`stylized_animals_pack`) | 177 000 triangles ; animaux regroupés dans un seul fichier |
| Avion AV-8B Harrier II | 39 666 | **prêt** (`harrier_av8b`) | 14 m ; nez vers +Z |
| Ancien ordinateur | 45 563 | **prêt** (`vintage_pc`) |  |
| Camionnette vintage | 31 296 | **prêt** (`vintage_van`) |  |

Non convertis : Soviet Ural 4320 (fichier .fbx seul, pas d'.obj), Rock Cliff (package Unity), Sig Sauer P320 (modèle démonté en pièces séparées).


## Lot 5 (dépôt Kaay-War-Assets)
| Nom | Triangles | Statut | Remarque |
|---|---|---|---|
| Mitrailleuse légère RPD (bipied) | 40 128 | **prêt** (`rpd_lmg`) |  |
| Ambulance | 37 960 | **prêt** (`ambulance`) | avec brancard ; sens de l'avant à vérifier |
| Fourgon anti-émeute cyberpunk | 86 585 | **prêt** (`cyberpunk_riot_van`) | 87 000 triangles ; sens de l'avant à vérifier |
| Restomod34 JetVette (voiture de sport) | 243 957 | **prêt** (`restomod34_jetvette`) | lourd (244 000 triangles  9 Mo) : un seul exemplaire |
| Esther  mercenaire | 93 247 | **prêt** (`esther_mercenary_girl`) | statique |
| Gamer Girl (casque audio) | 49 208 | **prêt** (`gamer_girl`) | statique |
| Combinaison spatiale Revival (couchée) | 87 767 | **prêt** (`revival_space_suit`) | personnage allongé  statique |
| Soldat-robot militaire sci-fi | 136 516 | **prêt** (`scifi_military_robot_soldier`) | lourd (137 000 triangles) |

Nehira : le nouveau fichier est cassé comme l'ancien (points écrasés) : toujours impossible. La moto « Сustom-bike » est la même que `custom_bike`.


## Lot 6 (dépôt Kaay-War-Assets)
| Nom | Triangles | Statut | Remarque |
|---|---|---|---|
| Caisse de largage | 21 316 | **prêt** (`supply_drop_crate`) | décor / butin |
| Labrador retriever | 315 912 | **prêt** (`labrador_retriever`) | lourd (316 000 triangles, 26 Mo) : un seul exemplaire, chien assis |
| Escanor (Lion's Sin) | 52 442 | **prêt** (`escanor_lion_sin`) | statique, personnage protégé |
| Cyborg Iron | 84 876 | **prêt** (`cyborg_iron`) | statique |
| Femme avec tenue (base) | 101 470 | **prêt** (`female_base_outfit`) | statique |
| Camion militaire | 36 424 | **prêt** (`military_truck`) | cabine vers +Z |

Non converti : VSS Vintorez (modèle démonté en pièces séparées, comme le P320).

