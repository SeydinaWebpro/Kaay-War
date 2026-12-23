// Catalogue des modèles 3D prêts à l'emploi (Claude B). Ne contient que des informations : les fichiers .glb eux-mêmes
// sont dans public/models/private/ (non versionnés). Utilise src/world/models.js pour les charger.
//
// Conventions de tous les modèles :  1 unité = 1 mètre ; le haut est +Y.
//  - armes : le canon pointe vers -Z (comme la caméra) ; l'origine est au centre de l'arme ;
//    muzzle = position de la bouche du canon dans le repère du modèle
//  - props (outils, appareils, décor), même règle que les armes : origine au centre ou au sol
//  - équipement (jumelles, gilet) : pas d'orientation imposée ; origine au centre
//  - personnages, véhicules, bâtiments : la face avant regarde vers +Z ; l'origine est au centre du sol (pieds / roues à y = 0)
// size = [largeur, hauteur, profondeur] en mètres.
export const MODELS = {
  "sig_sauer_mpx": {
    "file": "weapons/mpx.glb",
    "category": "weapons",
    "name": "Sig Sauer MPX",
    "triangles": 73103,
    "size": [
      0.064,
      0.302,
      0.749
    ],
    "muzzle": [
      0,
      0.022,
      -0.373
    ],
    "note": "arme complète avec silencieux et viseur ; chargeur de rechange retiré"
  },
  "cz_scorpion_evo": {
    "file": "weapons/cz_scorpion_evo.glb",
    "category": "weapons",
    "triangles": 9157,
    "size": [
      0.066,
      0.277,
      0.65
    ],
    "muzzle": [
      0.003,
      0.062,
      -0.324
    ],
    "name": "CZ Scorpion EVO",
    "note": "pistolet-mitrailleur"
  },
  "acr_rifle": {
    "file": "weapons/acr_rifle.glb",
    "category": "weapons",
    "triangles": 14566,
    "size": [
      0.068,
      0.26,
      0.85
    ],
    "muzzle": [
      0.006,
      0.08,
      -0.421
    ],
    "name": "ACR Rifle",
    "note": "fusil d'assaut"
  },
  "zombie_shotgun": {
    "file": "weapons/zombie_shotgun.glb",
    "category": "weapons",
    "triangles": 20152,
    "size": [
      0.072,
      0.274,
      0.8
    ],
    "muzzle": [
      0.0,
      0.054,
      -0.397
    ],
    "name": "Zombie Shotgun",
    "note": "fusil à pompe, style fantaisie"
  },
  "warehouse": {
    "file": "buildings/warehouse.glb",
    "category": "buildings",
    "triangles": 33938,
    "size": [
      18.764,
      7.048,
      25.0
    ],
    "name": "Entrepôt (Warehouse)",
    "note": "agrandi x2,5 : 18,8 x 7 x 25 m. Escaliers extérieurs ; pas d'intérieur vérifié"
  },
  "zil_130": {
    "file": "vehicles/zil_130.glb",
    "category": "vehicles",
    "triangles": 50890,
    "size": [
      2.935,
      2.969,
      6.7
    ],
    "name": "Camion-citerne Zil 130",
    "note": "camion-citerne rouillé, 6,7 m de long"
  },
  "camaro_zl1_2021": {
    "file": "vehicles/camaro_zl1_2021.glb",
    "category": "vehicles",
    "triangles": 81942,
    "size": [
      2.039,
      1.377,
      4.885
    ],
    "name": "Chevrolet Camaro ZL1 2021",
    "note": "sans couleur : la texture de couleur n'était pas dans l'archive (gris uni)"
  },
  "violet_punk_girl": {
    "file": "characters/violet_punk_girl.glb",
    "category": "characters",
    "triangles": 14652,
    "size": [
      0.578,
      1.7,
      0.363
    ],
    "name": "Violet - Punk Girl",
    "note": "modèle statique (pas de squelette ni d'animation)"
  },
  "fashionable_girl": {
    "file": "characters/fashionable_girl.glb",
    "category": "characters",
    "triangles": 29650,
    "size": [
      0.67,
      1.65,
      0.482
    ],
    "name": "Fashionable Girl",
    "note": "modèle statique (pas de squelette ni d'animation) ; bras écartés (pose en A)"
  },
  "hazmat_suit": {
    "file": "characters/hazmat_suit.glb",
    "category": "characters",
    "triangles": 32566,
    "size": [
      0.653,
      1.8,
      0.519
    ],
    "name": "Homme en combinaison Hazmat",
    "note": "modèle statique (pas de squelette ni d'animation)"
  },
  "aac_honey_badger": {
    "file": "weapons/aac_honey_badger.glb",
    "category": "weapons",
    "name": "AAC Honey Badger",
    "triangles": 35074,
    "size": [
      0.078,
      0.258,
      0.7
    ],
    "muzzle": [
      -0.002,
      0.047,
      -0.35
    ],
    "note": "arme complète avec silencieux"
  },
  "ar15_slr": {
    "file": "weapons/ar15_slr.glb",
    "category": "weapons",
    "name": "AR-15 SLR (Rifleworks)",
    "triangles": 38246,
    "size": [
      0.064,
      0.289,
      0.85
    ],
    "muzzle": [
      0.0,
      0.047,
      -0.425
    ]
  },
  "cheytac_m200": {
    "file": "weapons/cheytac_m200.glb",
    "category": "weapons",
    "name": "CheyTac M200 (sniper)",
    "triangles": 13242,
    "size": [
      0.343,
      0.299,
      1.2
    ],
    "muzzle": [
      0.034,
      0.045,
      -0.6
    ]
  },
  "concept_rifle": {
    "file": "weapons/concept_rifle.glb",
    "category": "weapons",
    "name": "Concept Rifle",
    "triangles": 22702,
    "size": [
      0.059,
      0.245,
      0.9
    ],
    "muzzle": [
      -0.0,
      0.027,
      -0.45
    ]
  },
  "negev_ng7": {
    "file": "weapons/negev_ng7.glb",
    "category": "weapons",
    "name": "Negev NG7 (mitrailleuse légère)",
    "triangles": 32184,
    "size": [
      0.195,
      0.25,
      1.0
    ],
    "muzzle": [
      0.0,
      0.002,
      -0.5
    ]
  },
  "scifi_smg_miranda": {
    "file": "weapons/scifi_smg_miranda.glb",
    "category": "weapons",
    "name": "SCi-FI SMG Miranda",
    "triangles": 11840,
    "size": [
      0.036,
      0.178,
      0.7
    ],
    "muzzle": [
      -0.0,
      0.045,
      -0.35
    ]
  },
  "gilboa_snake": {
    "file": "weapons/gilboa_snake.glb",
    "category": "weapons",
    "name": "Gilboa Snake (fusil)",
    "triangles": 57687,
    "size": [
      0.097,
      0.277,
      0.8
    ],
    "muzzle": [
      -0.009,
      0.045,
      -0.4
    ],
    "note": "le \"Snake\" est en fait un fusil d'assaut"
  },
  "binoculars_8x30": {
    "file": "equipment/binoculars_8x30.glb",
    "category": "equipment",
    "name": "Jumelles 8x30",
    "triangles": 5160,
    "size": [
      0.18,
      0.18,
      0.062
    ],
    "note": "orientation libre (objet à tenir/poser)"
  },
  "tactical_vest": {
    "file": "equipment/tactical_vest.glb",
    "category": "equipment",
    "name": "Gilet tactique",
    "triangles": 28243,
    "size": [
      0.32,
      0.5,
      0.328
    ],
    "note": "orientation libre"
  },
  "custom_bike": {
    "file": "vehicles/custom_bike.glb",
    "category": "vehicles",
    "name": "Moto custom",
    "triangles": 50137,
    "size": [
      0.753,
      1.118,
      2.1
    ],
    "note": "sans texture couleur (gris) : le fichier .mtl manquait"
  },
  "camaro_ss_1969": {
    "file": "vehicles/camaro_ss_1969.glb",
    "category": "vehicles",
    "name": "Camaro SS 1969 (rouge)",
    "triangles": 9976,
    "size": [
      1.982,
      1.286,
      4.8
    ],
    "note": "une seule voiture gardée (les 2 autres et les \"Text\" retirés)"
  },
  "railway_tank": {
    "file": "vehicles/railway_tank.glb",
    "category": "vehicles",
    "name": "Wagon-citerne",
    "triangles": 45287,
    "size": [
      3.009,
      3.861,
      12.0
    ],
    "note": "wagon à deux citernes, long de 12 m"
  },
  "biker": {
    "file": "characters/biker.glb",
    "category": "characters",
    "name": "Motard (casque)",
    "triangles": 55298,
    "size": [
      1.303,
      1.8,
      0.344
    ],
    "note": "pose en A, statique ; disque de socle retiré"
  },
  "blaze_fielding": {
    "file": "characters/blaze_fielding.glb",
    "category": "characters",
    "name": "Blaze Fielding",
    "triangles": 41606,
    "size": [
      0.804,
      1.7,
      0.477
    ],
    "note": "personnage protégé (Streets of Rage) : usage local seulement"
  },
  "scifi_warrior_armor": {
    "file": "characters/scifi_warrior_armor.glb",
    "category": "characters",
    "name": "Guerrier en armure sci-fi",
    "triangles": 54170,
    "size": [
      1.196,
      1.85,
      0.371
    ],
    "note": "pose en A, statique"
  },
  "neo_matrix": {
    "file": "characters/neo_matrix.glb",
    "category": "characters",
    "name": "Neo",
    "triangles": 59632,
    "size": [
      0.992,
      1.8,
      0.533
    ],
    "note": "personnage protégé (Matrix) : usage local seulement"
  },
  "violet_cartoon": {
    "file": "characters/violet_cartoon.glb",
    "category": "characters",
    "name": "Violet (cartoon)",
    "triangles": 62378,
    "size": [
      1.583,
      1.65,
      0.509
    ],
    "note": "pose en T (bras écartés), statique"
  },
  "cyborg_pbr": {
    "file": "characters/cyborg_pbr.glb",
    "category": "characters",
    "name": "Cyborg",
    "triangles": 83840,
    "size": [
      0.929,
      1.86,
      0.486
    ],
    "note": "sans texture (gris) ; fichier lourd (8 Mo)"
  },
  "siren_3d": {
    "file": "characters/siren_3d.glb",
    "category": "characters",
    "name": "Siren",
    "triangles": 90722,
    "size": [
      0.779,
      1.75,
      0.419
    ],
    "note": "statique"
  },
  "palace_westminster": {
    "file": "buildings/palace_westminster.glb",
    "category": "buildings",
    "name": "Palais de Westminster (4 bâtiments séparés)",
    "triangles": 28043,
    "size": [
      60.0,
      8.214,
      25.006
    ],
    "note": "4 bâtiments espacés sur 60 m ; à placer séparément ou comme décor lointain"
  },
  "city_tower_1": {
    "file": "buildings/city_tower_1.glb",
    "category": "buildings",
    "name": "Tour vrillée en verre",
    "triangles": 7810,
    "size": [
      18.865,
      41.254,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_2": {
    "file": "buildings/city_tower_2.glb",
    "category": "buildings",
    "name": "Tour ronde en pierre",
    "triangles": 6118,
    "size": [
      18.865,
      21.566,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_3": {
    "file": "buildings/city_tower_3.glb",
    "category": "buildings",
    "name": "Tour à façade rayée",
    "triangles": 6005,
    "size": [
      18.865,
      45.679,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_4": {
    "file": "buildings/city_tower_4.glb",
    "category": "buildings",
    "name": "Tour noire",
    "triangles": 6086,
    "size": [
      18.865,
      46.049,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_5": {
    "file": "buildings/city_tower_5.glb",
    "category": "buildings",
    "name": "Tour bleue sur socle",
    "triangles": 5711,
    "size": [
      18.865,
      22.014,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_6": {
    "file": "buildings/city_tower_6.glb",
    "category": "buildings",
    "name": "Tour élancée vrillée",
    "triangles": 6150,
    "size": [
      18.865,
      46.445,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_7": {
    "file": "buildings/city_tower_7.glb",
    "category": "buildings",
    "name": "Immeuble de bureaux bas",
    "triangles": 5997,
    "size": [
      18.865,
      17.424,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_8": {
    "file": "buildings/city_tower_8.glb",
    "category": "buildings",
    "name": "Tour à flèche (style Art déco, 94 m)",
    "triangles": 6120,
    "size": [
      18.865,
      93.698,
      18.865
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "city_tower_9": {
    "file": "buildings/city_tower_9.glb",
    "category": "buildings",
    "name": "Grand immeuble large (38 m de large ; échelle 0,5 dans la ville)",
    "triangles": 8366,
    "size": [
      37.736,
      69.681,
      37.736
    ],
    "note": "avec son lot (pelouse + trottoir) ; façade sans sens imposé"
  },
  "himars_m142": {
    "file": "vehicles/himars_m142.glb",
    "category": "vehicles",
    "name": "Camion lance-roquettes HIMARS",
    "triangles": 128674,
    "size": [
      2.457,
      4.05,
      7.0
    ],
    "note": "lourd (129 000 triangles, 5,5 Mo) : à placer en un seul exemplaire"
  },
  "standard_motorcycle": {
    "file": "vehicles/standard_motorcycle.glb",
    "category": "vehicles",
    "name": "Moto standard",
    "triangles": 140048,
    "size": [
      0.759,
      1.1,
      2.1
    ],
    "note": "lourd (140 000 triangles) ; noire"
  },
  "bmw_e30": {
    "file": "vehicles/bmw_e30.glb",
    "category": "vehicles",
    "name": "BMW E30 (stance)",
    "triangles": 691013,
    "size": [
      1.79,
      1.272,
      4.3
    ],
    "note": "très lourd (691 000 triangles, 22 Mo), sans couleur (gris) : un seul exemplaire, sinon le jeu ralentit"
  },
  "scifi_character_02": {
    "file": "characters/scifi_character_02.glb",
    "category": "characters",
    "name": "Soldat sci-fi 02",
    "triangles": 104670,
    "size": [
      0.699,
      1.8,
      0.491
    ],
    "note": "lourd (105 000 triangles) : à réserver à un personnage mis en valeur, pas aux bots"
  },
  "wooden_village": {
    "file": "buildings/wooden_village.glb",
    "category": "buildings",
    "name": "Village en bois (ensemble de maisons)",
    "triangles": 12443,
    "size": [
      40.0,
      7.97,
      17.925
    ],
    "note": "l'ensemble fait 40 m de large (échelle 4) ; village.js utilise toujours l'OBJ d'origine pour ses collisions fines"
  },
  "wrench": {
    "file": "props/wrench.glb",
    "category": "props",
    "name": "Clé à molette et tournevis",
    "triangles": 4144,
    "size": [
      0.26,
      0.052,
      0.4
    ],
    "note": "deux outils dans le même fichier"
  },
  "hand_made_furnace": {
    "file": "props/hand_made_furnace.glb",
    "category": "props",
    "name": "Four fait main",
    "triangles": 1700,
    "size": [
      0.85,
      1.3,
      1.006
    ]
  },
  "medieval_dray": {
    "file": "vehicles/medieval_dray.glb",
    "category": "vehicles",
    "name": "Charrette médiévale",
    "triangles": 1960,
    "size": [
      1.724,
      1.606,
      3.5
    ],
    "note": "les brancards (côté cheval) vers l'avant +Z"
  },
  "cyberpunk_laptop": {
    "file": "props/cyberpunk_laptop.glb",
    "category": "props",
    "name": "Ordinateur portable cyberpunk",
    "triangles": 7921,
    "size": [
      0.38,
      0.213,
      0.232
    ]
  },
  "teenager_hoodie": {
    "file": "characters/teenager_hoodie.glb",
    "category": "characters",
    "name": "Adolescent en sweat",
    "triangles": 16530,
    "size": [
      1.722,
      1.75,
      0.508
    ],
    "note": "pose en T, statique"
  },
  "gameboy_retro": {
    "file": "props/gameboy_retro.glb",
    "category": "props",
    "name": "Game Boy rétro",
    "triangles": 16028,
    "size": [
      0.089,
      0.15,
      0.034
    ]
  },
  "saleen_gt4": {
    "file": "vehicles/saleen_gt4.glb",
    "category": "vehicles",
    "name": "Saleen GT4 2020 (course)",
    "triangles": 98306,
    "size": [
      2.024,
      1.217,
      4.6
    ],
    "note": "98 000 triangles : lourd"
  },
  "ship_support_mbk161": {
    "file": "vehicles/ship_support_mbk161.glb",
    "category": "vehicles",
    "name": "Navire de soutien MBK 161",
    "triangles": 32774,
    "size": [
      4.379,
      7.365,
      30.0
    ],
    "note": "30 m ; sens de l'avant à vérifier"
  },
  "military_car": {
    "file": "vehicles/military_car.glb",
    "category": "vehicles",
    "name": "Véhicule militaire blindé",
    "triangles": 34543,
    "size": [
      2.934,
      3.274,
      5.5
    ],
    "note": "sens de l'avant à vérifier"
  },
  "citroen_t45_truck": {
    "file": "vehicles/citroen_t45_truck.glb",
    "category": "vehicles",
    "name": "Camion Citroën T-45",
    "triangles": 29045,
    "size": [
      1.763,
      2.439,
      6.0
    ],
    "note": "gris (sans texture)"
  },
  "stylized_dwarf": {
    "file": "characters/stylized_dwarf.glb",
    "category": "characters",
    "name": "Nain stylisé",
    "triangles": 19588,
    "size": [
      1.226,
      1.4,
      0.62
    ],
    "note": "statique"
  },
  "ak28_concept": {
    "file": "weapons/ak28_concept.glb",
    "category": "weapons",
    "name": "AK-28 (concept)",
    "triangles": 5954,
    "size": [
      0.072,
      0.333,
      0.85
    ],
    "muzzle": [
      -0.013,
      0.061,
      -0.425
    ]
  },
  "altered_carbon_gun": {
    "file": "weapons/altered_carbon_gun.glb",
    "category": "weapons",
    "name": "Pistolet-mitrailleur Altered Carbon",
    "triangles": 4539,
    "size": [
      0.067,
      0.9,
      0.369
    ],
    "muzzle": [
      -0.009,
      0.07,
      -0.45
    ]
  },
  "bane_brawny": {
    "file": "characters/bane_brawny.glb",
    "category": "characters",
    "name": "Bane Brawny",
    "triangles": 14226,
    "size": [
      2.059,
      2.0,
      1.119
    ],
    "note": "statique ; personnage protégé (Batman) : usage local"
  },
  "cartoon_girl": {
    "file": "characters/cartoon_girl.glb",
    "category": "characters",
    "name": "Fille cartoon",
    "triangles": 32647,
    "size": [
      0.906,
      1.65,
      0.34
    ],
    "note": "statique"
  },
  "lada_1200": {
    "file": "vehicles/lada_1200.glb",
    "category": "vehicles",
    "name": "Lada 1200 (VAZ 2101)",
    "triangles": 20186,
    "size": [
      1.752,
      1.4,
      4.1
    ],
    "note": "sens de l'avant à vérifier"
  },
  "gundam_maneuvering": {
    "file": "characters/gundam_maneuvering.glb",
    "category": "characters",
    "name": "Gundam (mécha ailé)",
    "triangles": 29354,
    "size": [
      2.792,
      2.6,
      1.541
    ],
    "note": "2,6 m ; protégé (Gundam) : usage local"
  },
  "military_vest": {
    "file": "equipment/military_vest.glb",
    "category": "equipment",
    "name": "Gilet militaire",
    "triangles": 3896,
    "size": [
      0.341,
      0.287,
      0.5
    ]
  },
  "post_apocalyptic_helmet": {
    "file": "equipment/post_apocalyptic_helmet.glb",
    "category": "equipment",
    "name": "Casque post-apocalyptique",
    "triangles": 9722,
    "size": [
      0.226,
      0.32,
      0.232
    ]
  },
  "re45_auto": {
    "file": "weapons/re45_auto.glb",
    "category": "weapons",
    "name": "RE-45 Auto (pistolet)",
    "triangles": 3564,
    "size": [
      0.034,
      0.26,
      0.215
    ],
    "muzzle": [
      -0.0,
      0.092,
      -0.108
    ],
    "note": "personnage/arme protégée (Apex Legends) : usage local"
  },
  "male_base_mesh": {
    "file": "characters/male_base_mesh.glb",
    "category": "characters",
    "name": "Homme (modèle de base nu)",
    "triangles": 45584,
    "size": [
      0.629,
      1.8,
      0.303
    ],
    "note": "statique, sans habits"
  },
  "red_moon_sniper": {
    "file": "characters/red_moon_sniper.glb",
    "category": "characters",
    "name": "Tireuse Red Moon (sniper)",
    "triangles": 38543,
    "size": [
      2.125,
      1.75,
      1.835
    ],
    "note": "posée sur un disque de socle (non retiré)"
  },
  "scifi_console_archie": {
    "file": "props/scifi_console_archie.glb",
    "category": "props",
    "name": "Console sci-fi Archie",
    "triangles": 39648,
    "size": [
      0.614,
      1.5,
      0.581
    ]
  },
  "scifi_controller_v27": {
    "file": "props/scifi_controller_v27.glb",
    "category": "props",
    "name": "Panneau de contrôle sci-fi V27",
    "triangles": 9112,
    "size": [
      0.6,
      0.589,
      0.097
    ]
  },
  "scifi_drone_01": {
    "file": "props/scifi_drone_01.glb",
    "category": "props",
    "name": "Drone sci-fi",
    "triangles": 33678,
    "size": [
      1.2,
      0.712,
      0.99
    ]
  },
  "scifi_controller_v12": {
    "file": "props/scifi_controller_v12.glb",
    "category": "props",
    "name": "Panneau de contrôle sci-fi V12",
    "triangles": 17128,
    "size": [
      0.493,
      0.5,
      0.182
    ]
  },
  "soviet_oscilloscope": {
    "file": "props/soviet_oscilloscope.glb",
    "category": "props",
    "name": "Oscilloscope soviétique",
    "triangles": 5784,
    "size": [
      0.347,
      0.231,
      0.4
    ],
    "note": "face avant vers +Z"
  },
  "vending_robot_mech": {
    "file": "characters/vending_robot_mech.glb",
    "category": "characters",
    "name": "Robot distributeur (mécha)",
    "triangles": 38035,
    "size": [
      1.75,
      1.7,
      1.546
    ],
    "note": "face vers +Z"
  },
  "villain_armor_knight": {
    "file": "characters/villain_armor_knight.glb",
    "category": "characters",
    "name": "Chevalier-empereur en armure",
    "triangles": 16172,
    "size": [
      1.536,
      1.85,
      0.43
    ],
    "note": "statique"
  },
  "droid_android": {
    "file": "characters/droid_android.glb",
    "category": "characters",
    "name": "Androïde féminin (Droid)",
    "triangles": 23466,
    "size": [
      0.62,
      1.7,
      0.309
    ],
    "note": "statique"
  },
  "gorgona_engineer": {
    "file": "characters/gorgona_engineer.glb",
    "category": "characters",
    "name": "Ingénieur Gorgona",
    "triangles": 13427,
    "size": [
      1.094,
      0.373,
      1.8
    ],
    "note": "personnage allongé au sol (couché), statique"
  },
  "heavy_lifter_mech": {
    "file": "characters/heavy_lifter_mech.glb",
    "category": "characters",
    "name": "Mécha lourd (Heavy Lifter)",
    "triangles": 280949,
    "size": [
      2.996,
      4.0,
      1.702
    ],
    "note": "lourd (281 000 triangles, 12 Mo) ; gris, sans texture ; 4 m de haut ; un seul exemplaire"
  },
  "mp7_smg": {
    "file": "weapons/mp7_smg.glb",
    "category": "weapons",
    "name": "MP7 (pistolet-mitrailleur)",
    "triangles": 10855,
    "size": [
      0.042,
      0.209,
      0.4
    ],
    "muzzle": [
      0.0,
      0.064,
      -0.2
    ],
    "note": "protégé (marque) : usage local"
  },
  "mad_max_interceptor": {
    "file": "vehicles/mad_max_interceptor.glb",
    "category": "vehicles",
    "name": "Mad Max Interceptor",
    "triangles": 42835,
    "size": [
      3.311,
      1.198,
      4.8
    ],
    "note": "noire ; film protégé : usage local"
  },
  "renault_4cv_1960": {
    "file": "vehicles/renault_4cv_1960.glb",
    "category": "vehicles",
    "name": "Renault 4CV 1960 (rouillée)",
    "triangles": 37383,
    "size": [
      1.45,
      1.424,
      3.6
    ],
    "note": "sens de l'avant à vérifier"
  },
  "revolver_proko357": {
    "file": "weapons/revolver_proko357.glb",
    "category": "weapons",
    "name": "Revolver PROKO .357 Magnum",
    "triangles": 30064,
    "size": [
      0.049,
      0.211,
      0.3
    ],
    "muzzle": [
      0.001,
      0.031,
      -0.15
    ]
  },
  "sci_fi_girl_agent": {
    "file": "characters/sci_fi_girl_agent.glb",
    "category": "characters",
    "name": "Agente sci-fi (femme)",
    "triangles": 26094,
    "size": [
      0.791,
      1.7,
      0.577
    ],
    "note": "statique"
  },
  "school_bus_rusty": {
    "file": "vehicles/school_bus_rusty.glb",
    "category": "vehicles",
    "name": "Bus scolaire rouillé",
    "triangles": 44352,
    "size": [
      4.079,
      4.396,
      10.5
    ],
    "note": "sens de l'avant à vérifier"
  },
  "cirilla_witcher": {
    "file": "characters/cirilla_witcher.glb",
    "category": "characters",
    "name": "Cirilla (The Witcher, fan art)",
    "triangles": 131282,
    "size": [
      1.163,
      1.65,
      0.325
    ],
    "note": "131 000 triangles ; personnage protégé : usage local"
  },
  "futuristic_soldier": {
    "file": "characters/futuristic_soldier.glb",
    "category": "characters",
    "name": "Soldat futuriste",
    "triangles": 18794,
    "size": [
      1.466,
      1.85,
      0.39
    ],
    "note": "statique"
  },
  "ac_unit": {
    "file": "props/ac_unit.glb",
    "category": "props",
    "name": "Climatiseur extérieur",
    "triangles": 5832,
    "size": [
      0.799,
      0.85,
      0.583
    ]
  },
  "gordon_freeman": {
    "file": "characters/gordon_freeman.glb",
    "category": "characters",
    "name": "Gordon Freeman (Half-Life, fan art)",
    "triangles": 79036,
    "size": [
      0.827,
      1.85,
      0.546
    ],
    "note": "personnage protégé : usage local"
  },
  "rf15_rifle": {
    "file": "weapons/rf15_rifle.glb",
    "category": "weapons",
    "name": "Radical Firearms RF-15",
    "triangles": 85489,
    "size": [
      0.565,
      0.304,
      0.95
    ],
    "muzzle": [
      0.24,
      -0.133,
      -0.475
    ]
  },
  "liz_base_mesh": {
    "file": "characters/liz_base_mesh.glb",
    "category": "characters",
    "name": "Liz (femme, batte de baseball)",
    "triangles": 125316,
    "size": [
      0.737,
      1.7,
      0.619
    ],
    "note": "125 000 triangles"
  },
  "vintage_fire_truck": {
    "file": "vehicles/vintage_fire_truck.glb",
    "category": "vehicles",
    "name": "Camion de pompiers ancien",
    "triangles": 99959,
    "size": [
      2.208,
      2.867,
      7.5
    ],
    "note": "gris (sans texture)"
  },
  "volk_racing_rim": {
    "file": "props/volk_racing_rim.glb",
    "category": "props",
    "name": "Jante Volk Racing 21C",
    "triangles": 129300,
    "size": [
      0.5,
      0.5,
      0.281
    ],
    "note": "roue seule, 129 000 triangles"
  },
  "peterbilt_truck": {
    "file": "vehicles/peterbilt_truck.glb",
    "category": "vehicles",
    "name": "Tracteur Peterbilt",
    "triangles": 19448,
    "size": [
      5.563,
      3.19,
      7.2
    ]
  },
  "vintage_gas_pump": {
    "file": "props/vintage_gas_pump.glb",
    "category": "props",
    "name": "Pompe à essence ancienne",
    "triangles": 3992,
    "size": [
      0.464,
      1.6,
      0.755
    ],
    "note": "face avant vers +Z"
  },
  "cyber_ninja": {
    "file": "characters/cyber_ninja.glb",
    "category": "characters",
    "name": "Cyber-ninja",
    "triangles": 130880,
    "size": [
      1.568,
      1.8,
      0.344
    ],
    "note": "131 000 triangles"
  },
  "doom_plasma_rifle": {
    "file": "weapons/doom_plasma_rifle.glb",
    "category": "weapons",
    "name": "Fusil à plasma (DOOM)",
    "triangles": 34898,
    "size": [
      0.116,
      0.416,
      0.8
    ],
    "muzzle": [
      -0.0,
      0.036,
      -0.4
    ],
    "note": "sens du canon à vérifier ; protégé : usage local"
  },
  "desert_runner": {
    "file": "vehicles/desert_runner.glb",
    "category": "vehicles",
    "name": "Desert Runner (véhicule à 6 roues)",
    "triangles": 34853,
    "size": [
      2.392,
      2.699,
      5.5
    ],
    "note": "sens de l'avant à vérifier"
  },
  "girl_warrior": {
    "file": "characters/girl_warrior.glb",
    "category": "characters",
    "name": "Guerrière (épée)",
    "triangles": 63038,
    "size": [
      0.624,
      1.7,
      0.825
    ],
    "note": "statique"
  },
  "heavy_armored_robot": {
    "file": "characters/heavy_armored_robot.glb",
    "category": "characters",
    "name": "Robot lourd blindé",
    "triangles": 86676,
    "size": [
      0.981,
      2.2,
      0.866
    ],
    "note": "statique"
  },
  "m60_tripods": {
    "file": "props/m60_tripods.glb",
    "category": "props",
    "name": "Mitrailleuses M60 sur trépied",
    "triangles": 134332,
    "size": [
      2.4,
      1.374,
      2.205
    ],
    "note": "2 exemplaires dans le même fichier ; 134 000 triangles"
  },
  "machine_gunner_lying": {
    "file": "characters/machine_gunner_lying.glb",
    "category": "characters",
    "name": "Mitrailleur couché au sol",
    "triangles": 28842,
    "size": [
      0.851,
      0.688,
      1.8
    ],
    "note": "personnage allongé, statique"
  },
  "mini_uzi": {
    "file": "weapons/mini_uzi.glb",
    "category": "weapons",
    "name": "Mini UZI",
    "triangles": 14011,
    "size": [
      0.07,
      0.289,
      0.45
    ],
    "muzzle": [
      -0.006,
      0.081,
      -0.225
    ]
  },
  "satellite_antenna_ms077": {
    "file": "props/satellite_antenna_ms077.glb",
    "category": "props",
    "name": "Antenne satellite portable MS077",
    "triangles": 98786,
    "size": [
      1.2,
      0.773,
      1.2
    ]
  },
  "precision_rifle": {
    "file": "weapons/precision_rifle.glb",
    "category": "weapons",
    "name": "Fusil de précision",
    "triangles": 17817,
    "size": [
      0.083,
      0.316,
      1.1
    ],
    "muzzle": [
      -0.014,
      0.102,
      -0.55
    ]
  },
  "r8_revolver": {
    "file": "weapons/r8_revolver.glb",
    "category": "weapons",
    "name": "Revolver R8",
    "triangles": 60384,
    "size": [
      0.173,
      0.3,
      0.291
    ],
    "muzzle": [
      -0.042,
      -0.03,
      -0.146
    ],
    "note": "2 exemplaires (paire) ; sens à vérifier"
  },
  "console_computer_base3": {
    "file": "props/console_computer_base3.glb",
    "category": "props",
    "name": "Console informatique sci-fi",
    "triangles": 25458,
    "size": [
      1.256,
      1.4,
      1.234
    ]
  },
  "scifi_robot_01": {
    "file": "characters/scifi_robot_01.glb",
    "category": "characters",
    "name": "Robot sci-fi 01",
    "triangles": 70900,
    "size": [
      0.739,
      2.0,
      0.561
    ],
    "note": "statique"
  },
  "scifi_vss": {
    "file": "weapons/scifi_vss.glb",
    "category": "weapons",
    "name": "Fusil sci-fi VSS",
    "triangles": 47398,
    "size": [
      0.093,
      0.273,
      0.95
    ],
    "muzzle": [
      0.01,
      0.006,
      -0.475
    ]
  },
  "scifi_mech_00": {
    "file": "characters/scifi_mech_00.glb",
    "category": "characters",
    "name": "Mécha sci-fi 00",
    "triangles": 53636,
    "size": [
      1.493,
      2.6,
      1.153
    ],
    "note": "statique"
  },
  "scifi_helmet": {
    "file": "equipment/scifi_helmet.glb",
    "category": "equipment",
    "name": "Casque sci-fi",
    "triangles": 20612,
    "size": [
      0.242,
      0.35,
      0.324
    ]
  },
  "scifi_stylized_table": {
    "file": "props/scifi_stylized_table.glb",
    "category": "props",
    "name": "Table stylisée sci-fi",
    "triangles": 200044,
    "size": [
      1.5,
      0.817,
      0.685
    ],
    "note": "200 000 triangles : lourd"
  },
  "stylized_animals_pack": {
    "file": "props/stylized_animals_pack.glb",
    "category": "props",
    "name": "Pack d'animaux stylisés (vache, zèbre…)",
    "triangles": 176916,
    "size": [
      6.0,
      2.721,
      3.605
    ],
    "note": "177 000 triangles ; animaux regroupés dans un seul fichier"
  },
  "harrier_av8b": {
    "file": "vehicles/harrier_av8b.glb",
    "category": "vehicles",
    "name": "Avion AV-8B Harrier II",
    "triangles": 39666,
    "size": [
      9.194,
      4.458,
      14.0
    ],
    "note": "14 m ; nez vers +Z"
  },
  "vintage_pc": {
    "file": "props/vintage_pc.glb",
    "category": "props",
    "name": "Ancien ordinateur",
    "triangles": 45563,
    "size": [
      0.5,
      0.218,
      0.335
    ]
  },
  "vintage_van": {
    "file": "vehicles/vintage_van.glb",
    "category": "vehicles",
    "name": "Camionnette vintage",
    "triangles": 31296,
    "size": [
      2.353,
      2.107,
      5.0
    ]
  },
  "rpd_lmg": {
    "file": "weapons/rpd_lmg.glb",
    "category": "weapons",
    "name": "Mitrailleuse légère RPD (bipied)",
    "triangles": 40128,
    "size": [
      0.337,
      0.405,
      1.05
    ],
    "muzzle": [
      0.0,
      0.054,
      -0.525
    ]
  },
  "ambulance": {
    "file": "vehicles/ambulance.glb",
    "category": "vehicles",
    "name": "Ambulance",
    "triangles": 37960,
    "size": [
      3.721,
      2.299,
      6.0
    ],
    "note": "avec brancard ; sens de l'avant à vérifier"
  },
  "cyberpunk_riot_van": {
    "file": "vehicles/cyberpunk_riot_van.glb",
    "category": "vehicles",
    "name": "Fourgon anti-émeute cyberpunk",
    "triangles": 86585,
    "size": [
      2.75,
      2.588,
      6.0
    ],
    "note": "87 000 triangles ; sens de l'avant à vérifier"
  },
  "restomod34_jetvette": {
    "file": "vehicles/restomod34_jetvette.glb",
    "category": "vehicles",
    "name": "Restomod34 JetVette (voiture de sport)",
    "triangles": 243957,
    "size": [
      2.06,
      1.226,
      4.6
    ],
    "note": "lourd (244 000 triangles, 9 Mo) : un seul exemplaire"
  },
  "esther_mercenary_girl": {
    "file": "characters/esther_mercenary_girl.glb",
    "category": "characters",
    "name": "Esther, mercenaire",
    "triangles": 93247,
    "size": [
      0.529,
      1.7,
      0.455
    ],
    "note": "statique"
  },
  "gamer_girl": {
    "file": "characters/gamer_girl.glb",
    "category": "characters",
    "name": "Gamer Girl (casque audio)",
    "triangles": 49208,
    "size": [
      1.296,
      1.65,
      0.428
    ],
    "note": "statique"
  },
  "revival_space_suit": {
    "file": "characters/revival_space_suit.glb",
    "category": "characters",
    "name": "Combinaison spatiale Revival (couchée)",
    "triangles": 87767,
    "size": [
      0.714,
      0.58,
      1.8
    ],
    "note": "personnage allongé, statique"
  },
  "scifi_military_robot_soldier": {
    "file": "characters/scifi_military_robot_soldier.glb",
    "category": "characters",
    "name": "Soldat-robot militaire sci-fi",
    "triangles": 136516,
    "size": [
      1.423,
      1.9,
      0.685
    ],
    "note": "lourd (137 000 triangles)"
  },
  "supply_drop_crate": {
    "file": "props/supply_drop_crate.glb",
    "category": "props",
    "name": "Caisse de largage (supply drop)",
    "triangles": 21316,
    "size": [
      1.05,
      1.2,
      1.084
    ],
    "note": "caisse de ravitaillement ; décor ou butin"
  },
  "labrador_retriever": {
    "file": "characters/labrador_retriever.glb",
    "category": "characters",
    "name": "Labrador retriever (chien)",
    "triangles": 315912,
    "size": [
      0.377,
      0.75,
      0.957
    ],
    "note": "lourd : 316 000 triangles, 26 Mo ; chien assis, statique ; un seul exemplaire"
  },
  "escanor_lion_sin": {
    "file": "characters/escanor_lion_sin.glb",
    "category": "characters",
    "name": "Escanor (Lion's Sin)",
    "triangles": 52442,
    "size": [
      0.884,
      1.9,
      1.038
    ],
    "note": "personnage protégé ; statique ; usage local uniquement"
  },
  "cyborg_iron": {
    "file": "characters/cyborg_iron.glb",
    "category": "characters",
    "name": "Cyborg Iron",
    "triangles": 84876,
    "size": [
      1.278,
      1.9,
      0.654
    ],
    "note": "statique ; bras écartés (1,28 m de large)"
  },
  "female_base_outfit": {
    "file": "characters/female_base_outfit.glb",
    "category": "characters",
    "name": "Femme avec tenue (base)",
    "triangles": 101470,
    "size": [
      0.97,
      1.7,
      0.359
    ],
    "note": "statique"
  },
  "military_truck": {
    "file": "vehicles/military_truck.glb",
    "category": "vehicles",
    "name": "Camion militaire",
    "triangles": 36424,
    "size": [
      2.407,
      3.017,
      6.8
    ],
    "note": "avant (cabine) vers +Z ; 6,8 m"
  },
  "concrete_barrier": {
    "file": "props/concrete_barrier.glb",
    "category": "props",
    "name": "Séparateur béton rouge",
    "triangles": 2882,
    "size": [
      1.016,
      1.743,
      3.0
    ]
  },
  "lockers_row": {
    "file": "props/lockers_row.glb",
    "category": "props",
    "name": "Rangée de casiers",
    "triangles": 2330,
    "size": [
      3.393,
      1.85,
      0.917
    ]
  },
  "water_tower_building": {
    "file": "buildings/water_tower_building.glb",
    "category": "buildings",
    "name": "Maison à château d'eau",
    "triangles": 14530,
    "size": [
      6.555,
      9.5,
      6.555
    ]
  },
  "cyberpunk_togg": {
    "file": "vehicles/cyberpunk_togg.glb",
    "category": "vehicles",
    "name": "Togg cyberpunk",
    "triangles": 26134,
    "size": [
      2.135,
      1.28,
      4.7
    ]
  },
  "dodge_challenger": {
    "file": "vehicles/dodge_challenger.glb",
    "category": "vehicles",
    "name": "Dodge Challenger",
    "triangles": 5056,
    "size": [
      2.122,
      1.434,
      5.0
    ]
  },
  "plymouth_volaire": {
    "file": "vehicles/plymouth_volaire.glb",
    "category": "vehicles",
    "name": "Plymouth Volaire 1977",
    "triangles": 4518,
    "size": [
      1.944,
      1.496,
      5.3
    ]
  },
  "scifi_buggy": {
    "file": "vehicles/scifi_buggy.glb",
    "category": "vehicles",
    "name": "Buggy sci-fi",
    "triangles": 22440,
    "size": [
      2.357,
      1.578,
      3.6
    ]
  },
  "inflatable_dinghy": {
    "file": "vehicles/inflatable_dinghy.glb",
    "category": "vehicles",
    "name": "Zodiac pneumatique",
    "triangles": 44367,
    "size": [
      2.114,
      2.117,
      5.5
    ]
  }
};
