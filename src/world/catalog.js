// Catalogue des modèles 3D prêts à l'emploi (Claude B). Ne contient que des informations : les fichiers .glb eux-mêmes
// sont dans public/models/private/ (non versionnés). Utilise src/world/models.js pour les charger.
//
// Conventions de tous les modèles :  1 unité = 1 mètre ; le haut est +Y.
//  - armes : le canon pointe vers -Z (comme la caméra) ; l'origine est au centre de l'arme ;
//    muzzle = position de la bouche du canon dans le repère du modèle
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
  }
};
