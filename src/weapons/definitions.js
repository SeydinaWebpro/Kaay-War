// Les armes du jeu. Pour en ajouter une : ajouter un bloc dans ARMES.
// Chaque arme a un vrai modèle 3D (`modeleId`, voir src/world/catalog.js) et une forme en boîtes
// (`creerModele`) qui sert de repli quand le fichier du modèle est absent (autre PC, site publié).
//   position : où l'arme se place devant la caméra [droite, haut, devant (négatif = devant)], en mètres.
//              À ajuster à l'œil : par ex. y plus petit = l'arme descend, z plus petit = elle s'éloigne.
//   bouche   : bout du canon de la forme en boîtes (pour le flash de tir). Avec un vrai modèle,
//              le flash utilise la bouche du canon donnée par le catalogue de B.
import * as THREE from 'three';

function modele(couleur, parties) {
  const groupe = new THREE.Group();
  const matiere = new THREE.MeshStandardMaterial({ color: couleur });
  for (const [l, h, p, x, y, z] of parties) {
    const boite = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere);
    boite.position.set(x, y, z);
    groupe.add(boite);
  }
  return groupe;
}

export const ARMES = [
  {
    nom: 'Pistolet',
    degats: 25,
    delai: 0.25,          // secondes entre deux tirs
    automatique: false,   // un clic = un tir
    tailleChargeur: 12,
    reserveDepart: 36,
    dureeRecharge: 1.5,   // secondes
    recul: 1,             // force de l'animation de recul
    modeleId: 'cz_scorpion_evo',
    fovVisee: 58,         // zoom en visée (clic droit) : plus petit = plus de zoom
    // Dispersion (en radians, 0,01 ≈ 0,6°) : `dispersion` = écart de base ; chaque tir ouvre le cône de
    // `dispersionParTir`, jusqu'à `dispersionMax` ; il se referme de `dispersionRetour` par seconde.
    dispersion: 0.002,
    dispersionParTir: 0.03,
    dispersionMax: 0.04,
    dispersionRetour: 0.08,
    position: [0.2, -0.2, -0.6],
    bouche: [0, 0.03, -0.47],
    creerModele: () =>
      modele(0x333333, [
        [0.08, 0.12, 0.35, 0, 0, 0],       // corps
        [0.04, 0.04, 0.3, 0, 0.03, -0.3],  // canon
      ]),
  },
  {
    nom: 'Fusil automatique',
    degats: 10,
    delai: 0.09,
    automatique: true,    // clic maintenu = tir en rafale
    tailleChargeur: 30,
    reserveDepart: 90,
    dureeRecharge: 2,
    recul: 0.5,
    modeleId: 'acr_rifle',
    fovVisee: 45,
    dispersion: 0.003,
    dispersionParTir: 0.008,  // l'ouverture gagnée par tir doit dépasser dispersionRetour × délai entre deux tirs
    dispersionMax: 0.05,
    dispersionRetour: 0.05,
    position: [0.2, -0.2, -0.6],
    bouche: [0, 0.04, -0.745],
    creerModele: () =>
      modele(0x3a4a5a, [
        [0.08, 0.14, 0.6, 0, 0, 0],        // corps
        [0.04, 0.04, 0.45, 0, 0.04, -0.5], // canon
        [0.05, 0.14, 0.08, 0, -0.12, 0.05],// chargeur
      ]),
  },
  // --- Armes à ramasser dans l'arène (voir pickups.js) ---
  {
    nom: 'Mitraillette',
    degats: 14,
    delai: 0.07,
    automatique: true,
    tailleChargeur: 32,
    reserveDepart: 96,
    dureeRecharge: 1.8,
    recul: 0.4,
    modeleId: 'sig_sauer_mpx',
    fovVisee: 55,
    dispersion: 0.004,
    dispersionParTir: 0.006,
    dispersionMax: 0.045,
    dispersionRetour: 0.05,
    position: [0.2, -0.2, -0.6],
    bouche: [0, 0.03, -0.6],
    creerModele: () =>
      modele(0x2d3a2d, [
        [0.07, 0.13, 0.5, 0, 0, 0],         // corps
        [0.04, 0.04, 0.35, 0, 0.03, -0.4],  // canon
        [0.05, 0.16, 0.07, 0, -0.13, 0.05], // chargeur
      ]),
  },
  {
    nom: 'Fusil à pompe',
    degats: 14,           // par plomb : 8 plombs = 112 à bout portant (un bot a 100 de vie)
    plombs: 8,            // nombre de plombs par tir (absent = 1 seule balle)
    dispersion: 0.06,     // écart maximum des plombs autour du viseur, en radians (≈ 3,4°)
    delai: 0.9,
    automatique: false,
    tailleChargeur: 6,
    reserveDepart: 24,
    dureeRecharge: 2.5,
    recul: 2,
    modeleId: 'zombie_shotgun',
    fovVisee: 62,
    position: [0.2, -0.2, -0.6],
    bouche: [0, 0.04, -0.7],
    creerModele: () =>
      modele(0x6a4a2a, [
        [0.08, 0.12, 0.55, 0, 0, 0],        // corps
        [0.05, 0.05, 0.5, 0, 0.04, -0.45],  // canon
      ]),
  },
  {
    nom: 'Fusil d’assaut',
    degats: 16,
    delai: 0.1,
    automatique: true,
    tailleChargeur: 30,
    reserveDepart: 90,
    dureeRecharge: 2,
    recul: 0.5,
    modeleId: 'aac_honey_badger',
    fovVisee: 48,
    dispersion: 0.003,
    dispersionParTir: 0.008,
    dispersionMax: 0.05,
    dispersionRetour: 0.05,
    position: [0.2, -0.2, -0.6],
    bouche: [0, 0.047, -0.35],
    creerModele: () =>
      modele(0x4a4a3a, [
        [0.07, 0.14, 0.5, 0, 0, 0],         // corps
        [0.04, 0.04, 0.4, 0, 0.04, -0.4],   // canon
        [0.05, 0.15, 0.07, 0, -0.13, 0.05], // chargeur
      ]),
  },
  {
    nom: 'Mitrailleuse lourde',
    degats: 12,
    delai: 0.08,
    automatique: true,
    tailleChargeur: 100,  // un gros chargeur, mais un long rechargement
    reserveDepart: 200,
    dureeRecharge: 4.5,
    recul: 0.7,
    modeleId: 'negev_ng7',
    fovVisee: 50,
    dispersion: 0.005,
    dispersionParTir: 0.007,
    dispersionMax: 0.06,
    dispersionRetour: 0.05,
    position: [0.22, -0.22, -0.65],
    bouche: [0, 0.002, -0.5],
    creerModele: () =>
      modele(0x2a2a2a, [
        [0.09, 0.16, 0.7, 0, 0, 0],          // corps
        [0.05, 0.05, 0.5, 0, 0.04, -0.55],   // canon
        [0.12, 0.12, 0.12, 0, -0.14, 0.05],  // boîte de munitions
      ]),
  },
  {
    nom: 'Sniper',
    degats: 100,          // un bot a 100 de vie : un seul tir suffit
    delai: 1.4,
    automatique: false,
    tailleChargeur: 5,
    reserveDepart: 15,
    dureeRecharge: 3,
    recul: 2.5,
    modeleId: 'cheytac_m200',
    fovVisee: 14,         // gros zoom
    lunette: true,        // en visée : vue à travers une lunette (cercle noir autour, voir hud)
    dispersion: 0.012,    // imprécis sans viser, précis avec la lunette (la visée divise par 2)
    dispersionParTir: 0.02,
    dispersionMax: 0.03,
    dispersionRetour: 0.04,
    position: [0.2, -0.2, -0.65],
    bouche: [0.034, 0.045, -0.6],
    creerModele: () =>
      modele(0x3a3a2a, [
        [0.07, 0.12, 0.8, 0, 0, 0],          // corps
        [0.035, 0.035, 0.6, 0, 0.04, -0.6],  // long canon
        [0.04, 0.06, 0.25, 0, 0.12, -0.1],   // lunette
      ]),
  },
  {
    nom: 'Revolver',
    degats: 45,           // 3 balles pour un bot (100 de vie)
    delai: 0.55,
    automatique: false,
    tailleChargeur: 6,
    reserveDepart: 24,
    dureeRecharge: 2.2,
    recul: 1.6,
    modeleId: 'r8_solo',
    fovVisee: 58,
    dispersion: 0.002,
    dispersionParTir: 0.025,
    dispersionMax: 0.04,
    dispersionRetour: 0.06,
    position: [0.2, -0.2, -0.55],
    bouche: [0, 0.068, -0.15],
    creerModele: () =>
      modele(0x2b2b2b, [
        [0.04, 0.07, 0.28, 0, 0.03, 0],      // canon et barillet
        [0.035, 0.12, 0.07, 0, -0.05, 0.1],  // crosse
      ]),
  },
  {
    nom: 'AK-28',
    degats: 22,
    delai: 0.13,
    automatique: true,
    tailleChargeur: 25,
    reserveDepart: 75,
    dureeRecharge: 2.4,
    recul: 0.9,           // fait mal mais « saute » : il faut tirer par courtes rafales
    modeleId: 'ak28_concept',
    fovVisee: 50,
    dispersion: 0.004,
    dispersionParTir: 0.012,
    dispersionMax: 0.07,
    dispersionRetour: 0.05,
    position: [0.2, -0.2, -0.65],
    bouche: [-0.013, 0.061, -0.425],
    creerModele: () =>
      modele(0x4a3a2a, [
        [0.07, 0.14, 0.55, 0, 0, 0],         // corps
        [0.04, 0.04, 0.4, 0, 0.04, -0.45],   // canon
        [0.05, 0.16, 0.08, 0, -0.14, 0.05],  // chargeur
      ]),
  },
  {
    nom: 'Mini UZI',
    degats: 8,
    delai: 0.055,         // très rapide
    automatique: true,
    tailleChargeur: 30,
    reserveDepart: 120,
    dureeRecharge: 1.5,
    recul: 0.3,
    modeleId: 'mini_uzi',
    fovVisee: 62,
    dispersion: 0.008,    // peu précise, même à l'arrêt
    dispersionParTir: 0.006,
    dispersionMax: 0.07,
    dispersionRetour: 0.06,
    position: [0.2, -0.2, -0.5],
    bouche: [-0.006, 0.081, -0.225],
    creerModele: () =>
      modele(0x2a2a2a, [
        [0.06, 0.12, 0.3, 0, 0, 0],          // corps
        [0.035, 0.035, 0.15, 0, 0.03, -0.22],// canon
        [0.04, 0.14, 0.05, 0, -0.13, 0.03],  // chargeur-poignée
      ]),
  },
  {
    nom: 'Fusil de précision',
    degats: 50,           // 2 balles pour un bot
    delai: 0.45,
    automatique: false,
    tailleChargeur: 10,
    reserveDepart: 30,
    dureeRecharge: 2.5,
    recul: 1.3,
    modeleId: 'precision_rifle',
    fovVisee: 30,         // zoom moyen (pas de lunette : réservée au Sniper)
    dispersion: 0.004,
    dispersionParTir: 0.03,
    dispersionMax: 0.05,
    dispersionRetour: 0.05,
    position: [0.2, -0.2, -0.7],
    bouche: [-0.014, 0.102, -0.55],
    creerModele: () =>
      modele(0x3a4a3a, [
        [0.07, 0.13, 0.7, 0, 0, 0],          // corps
        [0.035, 0.035, 0.5, 0, 0.05, -0.55], // long canon
        [0.04, 0.05, 0.2, 0, 0.11, -0.05],   // optique
      ]),
  },
];

// Les armes avec lesquelles on commence (et on réapparaît), une par place : touches 1 et 2.
// On porte 2 armes au maximum ; les autres se ramassent.
export const ARMES_DEPART = [ARMES[0], ARMES[1]];
