// Catalogue des modèles 3D prêts à l'emploi (Claude B). Ne contient que des informations : les fichiers .glb eux-mêmes
// sont dans public/models/private/ (non versionnés). Utilise src/world/models.js pour les charger.
//
// Conventions de tous les modèles :  1 unité = 1 mètre ; le haut est +Y.
//  - armes : le canon pointe vers -Z (comme la caméra) ; l'origine est au centre de l'arme ;
//    muzzle = position de la bouche du canon dans le repère du modèle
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
  }
};
