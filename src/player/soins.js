// Trousses de soins posées dans l'arène (Claude A).
// On les ramasse en marchant dessus, seulement si on a perdu de la vie. Elles réapparaissent plus tard.
import * as THREE from 'three';

const RAYON = 1.2;        // mètres : à quelle distance on la ramasse (à plat, vu de dessus)
const SOIN = 50;          // points de vie rendus
const DELAI_RETOUR = 30;  // secondes avant qu'une trousse utilisée réapparaisse
const HAUTEUR = 0.6;      // hauteur de la trousse au-dessus du sol

// Où poser les trousses : [x, z] (à l'écart des caisses, des armes posées et du village)
const POINTS = [
  [8, 12],
  [-8, 12],
  [28, 2],
  [-28, 2],
  // Le reste de la Grande Île (positions vérifiées sur la vraie carte)
  [0, -100],   // nord : forêt
  [125, 30],   // est : port
  [40, 175],   // sud : base militaire
  [-120, 10],  // ouest : ferme
];

const matBlanc = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
const matRouge = new THREE.MeshStandardMaterial({ color: 0xd62828 });

// Une petite boîte blanche avec une croix rouge sur chaque grande face
function creerTrousse() {
  const groupe = new THREE.Group();
  groupe.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.22), matBlanc));
  const barre = (largeur, hauteur, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, 0.02), matRouge);
    m.position.set(0, 0, z);
    groupe.add(m);
  };
  for (const z of [0.115, -0.115]) {
    barre(0.26, 0.07, z); // branche horizontale de la croix
    barre(0.07, 0.26, z); // branche verticale
  }
  return groupe;
}

export function createSoins(game) {
  let temps = 0;
  const trousses = POINTS.map(([x, z]) => {
    const objet = creerTrousse();
    objet.position.set(x, HAUTEUR, z);
    game.scene.add(objet);
    return { objet, x, z, actif: true, attente: 0, phase: Math.random() * Math.PI * 2 };
  });

  return {
    // Pour la carte : [{x, z, actif}]
    liste: () => trousses.map((t) => ({ x: t.x, z: t.z, actif: t.actif })),
    // Appelée à chaque image. (x, z) = position du joueur ; peutSoigner = vivant et pas en pleine forme.
    // Renvoie le nombre de points de vie à donner (0 si aucune trousse n'est ramassée).
    update(dt, x, z, peutSoigner) {
      temps += dt;
      let soin = 0;
      for (const t of trousses) {
        if (!t.actif) {
          t.attente -= dt;
          if (t.attente <= 0) {
            t.actif = true;
            t.objet.visible = true;
          }
          continue;
        }
        t.objet.rotation.y += dt * 1.5;
        t.objet.position.y = HAUTEUR + Math.sin(temps * 2 + t.phase) * 0.05;
        if (peutSoigner && soin === 0 && Math.hypot(t.x - x, t.z - z) <= RAYON) {
          soin = SOIN;
          t.actif = false;
          t.attente = DELAI_RETOUR;
          t.objet.visible = false;
        }
      }
      return soin;
    },

    // Remet toutes les trousses en place (nouvelle partie).
    reset() {
      for (const t of trousses) {
        t.actif = true;
        t.attente = 0;
        t.objet.visible = true;
      }
    },
  };
}
