// Armes posées au sol, à ramasser avec E (Claude A).
// Chaque arme posée garde ses munitions (chargeur et réserve). Elle tourne lentement et flotte un peu.
import { ARMES } from './definitions.js';
import { creerVisuel } from './visuel.js';

const DISTANCE_RAMASSAGE = 2.2; // mètres (à plat, vu de dessus)
const HAUTEUR = 0.9;            // hauteur de l'arme au-dessus du sol

const parNom = (nom) => ARMES.find((a) => a.nom === nom);

// Où poser les armes au début d'une partie : [nom de l'arme, x, z]
// (à l'écart des caisses de l'arène et des armes d'exposition de B, qui sont en z = 4)
const DEPART = [
  ['Mitraillette', 2.5, 8],
  ['Fusil à pompe', -2.5, 8],
  ['Mitraillette', -15, 22],
  ['Fusil à pompe', 15, 22],
  // Armes plus puissantes, loin du centre : il faut traverser la ville pour les trouver
  ['Sniper', -54, -40],
  ['Sniper', 50, 40],
  ['Mitrailleuse lourde', -54, 40],
  ['Mitrailleuse lourde', 44, -37],
  ['Fusil d’assaut', -27, -60],
  ['Fusil d’assaut', 28, 52],
  ['Revolver', -38, -6],
  ['Revolver', 37, 10],
  ['AK-28', -60, 1],
  ['AK-28', 62, -12],
  ['Mini UZI', -20, 40],
  ['Mini UZI', 19, -40],
  ['Fusil de précision', -39, -26],
  ['Fusil de précision', 41, 26],
  // Le reste de la Grande Île : une ou deux armes par zone (positions vérifiées sur la vraie carte)
  ['Fusil de précision', -30, -110],   // nord : forêt et camp
  ['Mitrailleuse lourde', 130, 0],     // est : port
  ['Sniper', -30, 143],                // sud : base militaire
  ['AK-28', 23, 150],                  // sud : base militaire
  ['Fusil à pompe', -120, -20],        // ouest : ferme
  ['Mini UZI', -130, 40],              // ouest : ferme
];

export function createPickups(game) {
  const items = [];
  let temps = 0;

  function poser(def, chargeur, reserve, x, z) {
    const objet = creerVisuel(def);
    objet.position.set(x, HAUTEUR, z);
    game.scene.add(objet);
    const item = { def, chargeur, reserve, objet, x, z, phase: Math.random() * Math.PI * 2 };
    items.push(item);
    return item;
  }

  function retirer(item) {
    const i = items.indexOf(item);
    if (i < 0) return;
    items.splice(i, 1);
    game.scene.remove(item.objet);
  }

  // Remet les armes de départ, avec munitions pleines (réapparition du joueur).
  function reset() {
    for (const item of [...items]) retirer(item);
    for (const [nom, x, z] of DEPART) {
      const def = parNom(nom);
      if (def) poser(def, def.tailleChargeur, def.reserveDepart, x, z);
    }
  }
  reset();

  return {
    poser,
    retirer,
    // Pour la carte : [{nom, x, z}]
    liste: () => items.map((i) => ({ nom: i.def.nom, x: i.x, z: i.z })),
    reset,
    // L'arme posée la plus proche de (x, z), à portée de main, ou null.
    plusProche(x, z) {
      let meilleure = null;
      let meilleureDistance = DISTANCE_RAMASSAGE;
      for (const item of items) {
        const d = Math.hypot(item.x - x, item.z - z);
        if (d <= meilleureDistance) {
          meilleure = item;
          meilleureDistance = d;
        }
      }
      return meilleure;
    },
    update(dt) {
      temps += dt;
      for (const item of items) {
        item.objet.rotation.y += dt * 1.2;
        item.objet.position.y = HAUTEUR + Math.sin(temps * 2 + item.phase) * 0.05;
      }
    },
  };
}
