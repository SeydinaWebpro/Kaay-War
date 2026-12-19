// Les armes du jeu. Pour en ajouter une : ajouter un bloc dans ARMES.
// Les modèles sont de simples boîtes pour l'instant (à remplacer plus tard par des modèles OBJ).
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
    creerModele: () =>
      modele(0x3a4a5a, [
        [0.08, 0.14, 0.6, 0, 0, 0],        // corps
        [0.04, 0.04, 0.45, 0, 0.04, -0.5], // canon
        [0.05, 0.14, 0.08, 0, -0.12, 0.05],// chargeur
      ]),
  },
];
