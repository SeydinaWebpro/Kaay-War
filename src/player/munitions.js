// Caisses de munitions posées dans la ville (Claude A).
// On les ramasse en marchant dessus, seulement si une des armes portées n'a pas sa réserve pleine.
// Elles réapparaissent plus tard.
import * as THREE from 'three';

const RAYON = 1.2;        // mètres : à quelle distance on la ramasse (à plat, vu de dessus)
const DELAI_RETOUR = 40;  // secondes avant qu'une caisse utilisée réapparaisse
const HAUTEUR = 0.55;     // hauteur de la caisse au-dessus du sol

// Où poser les caisses : [x, z] (dégagées de 2,9 m au moins des immeubles et véhicules de la ville de B)
const POINTS = [
  [-12, -6],
  [14, -6],
  [34, -15],
  [-34, 16],
  [0, -32],
  [0, 32],
];

const matCaisse = new THREE.MeshStandardMaterial({ color: 0x3d4f2f });
const matBande = new THREE.MeshStandardMaterial({ color: 0xe0b020 });

// Une caisse verte (militaire) avec une bande jaune
function creerCaisse() {
  const groupe = new THREE.Group();
  groupe.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.35), matCaisse));
  const bande = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.37), matBande);
  groupe.add(bande);
  return groupe;
}

export function createMunitions(game) {
  let temps = 0;
  const caisses = POINTS.map(([x, z]) => {
    const objet = creerCaisse();
    objet.position.set(x, HAUTEUR, z);
    game.scene.add(objet);
    return { objet, x, z, actif: true, attente: 0, phase: Math.random() * Math.PI * 2 };
  });

  return {
    // Appelée à chaque image. (x, z) = position du joueur ; peutPrendre = vivant et munitions pas pleines.
    // Renvoie true quand une caisse vient d'être ramassée.
    update(dt, x, z, peutPrendre) {
      temps += dt;
      let prise = false;
      for (const c of caisses) {
        if (!c.actif) {
          c.attente -= dt;
          if (c.attente <= 0) {
            c.actif = true;
            c.objet.visible = true;
          }
          continue;
        }
        c.objet.rotation.y += dt * 1.5;
        c.objet.position.y = HAUTEUR + Math.sin(temps * 2 + c.phase) * 0.05;
        if (peutPrendre && !prise && Math.hypot(c.x - x, c.z - z) <= RAYON) {
          prise = true;
          c.actif = false;
          c.attente = DELAI_RETOUR;
          c.objet.visible = false;
        }
      }
      return prise;
    },

    // Remet toutes les caisses en place (nouvelle partie).
    reset() {
      for (const c of caisses) {
        c.actif = true;
        c.attente = 0;
        c.objet.visible = true;
      }
    },
  };
}
