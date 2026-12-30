// Escalade (Claude A) : Espace face à un rebord (toit de conteneur, plateforme) trop haut pour sauter → le joueur se hisse dessus.
// Ce fichier ne touche à rien : il CHERCHE un rebord devant le joueur et DONNE la position de la caméra pendant la montée.
// La courbe est celle de l'animation « climb » de Neo (neo.glb) : accroupi, saut jusqu'au bord, traction, jambe sur le toit, debout.

export const HAUTEUR_MIN = 1.15;   // en dessous : un saut normal suffit (la marche fait 0,95 m, le saut ~1,2 m)
export const HAUTEUR_MAX = 2.9;    // au-dessus : on n'y arrive pas
const DISTANCE_MIN = 0.35;         // le rebord doit être à portée de bras
const DISTANCE_MAX = 1.1;
const PAS = 0.1;
const PROFONDEUR = 0.5;            // on arrive 50 cm après le bord (le toit doit y être aussi)
const TOLERANCE_TOIT = 0.3;        // le toit est plat à 30 cm près

export const DUREE = 2.0;          // secondes (comme le clip « climb »)
// Hanches de l'animation : temps → (montée en m pour un bord de 2,62 m, avance en m jusqu'à 0,82 m)
const T = [0.00, 0.25, 0.55, 0.72, 1.10, 1.45, 1.75, 2.00];
const DY = [0.00, -0.18, 0.55, 0.60, 1.25, 1.85, 2.36, 2.62];
const DZ = [0.00, 0.02, 0.12, 0.20, 0.24, 0.56, 0.76, 0.82];
const DY_FIN = DY[DY.length - 1];
const DZ_FIN = DZ[DZ.length - 1];

const lisse = (u) => u * u * (3 - 2 * u);
function courbe(tab, t) {
  if (t <= 0) return tab[0];
  for (let i = 0; i < T.length - 1; i++) {
    if (t <= T[i + 1]) return tab[i] + (tab[i + 1] - tab[i]) * lisse((t - T[i]) / (T[i + 1] - T[i]));
  }
  return tab[tab.length - 1];
}

// Hauteur de la surface la plus haute sous (x, z), jusqu'à 3 m au-dessus des pieds (null si le monde ne sait pas répondre).
function dessus(monde, x, z, piedsY) {
  if (typeof monde.groundHeightAt !== 'function') return null;
  return monde.groundHeightAt(x, z, piedsY + 2.2); // portée : 2,2 m + la marche de B (0,95 m)
}

// Cherche un rebord dans la direction (dirX, dirZ) (vecteur unitaire). Renvoie null, ou
// { hauteur, distance, arrivee: { x, z } } : hauteur du toit au-dessus des pieds, distance jusqu'au bord.
export function chercherBord(monde, x, z, dirX, dirZ, piedsY) {
  if (typeof monde.groundHeightAt !== 'function') return null;
  // le sol sous nos pieds ne doit pas être déjà aussi haut (sinon il n'y a rien à grimper)
  for (let d = DISTANCE_MIN; d <= DISTANCE_MAX + 1e-6; d += PAS) {
    const h = dessus(monde, x + dirX * d, z + dirZ * d, piedsY) - piedsY;
    if (h < HAUTEUR_MIN) continue;
    if (h > HAUTEUR_MAX) return null;
    // le toit doit continuer derrière le bord, à la même hauteur
    const ax = x + dirX * (d + PROFONDEUR), az = z + dirZ * (d + PROFONDEUR);
    const h2 = dessus(monde, ax, az, piedsY) - piedsY;
    if (Math.abs(h2 - h) > TOLERANCE_TOIT) return null;
    return { hauteur: h2, distance: d, arrivee: { x: ax, z: az } };
  }
  return null;
}

// Début de la montée : mémorise le départ et le trajet.
export function commencer(x, piedsY, z, bord, dirX, dirZ) {
  return { t: 0, x0: x, y0: piedsY, z0: z, dirX, dirZ, bord, avance: bord.distance + PROFONDEUR };
}

// Fait avancer la montée de dt secondes. Renvoie { fini, x, z, decalageY, piedsY } :
//  decalageY : de combien la caméra est montée par rapport à sa position de départ (peut être négatif au début : on s'accroupit)
export function avancer(g, dt) {
  g.t = Math.min(DUREE, g.t + dt);
  const echelleY = g.bord.hauteur / DY_FIN;
  const dy = courbe(DY, g.t) * echelleY;
  const dz = (courbe(DZ, g.t) / DZ_FIN) * g.avance;
  const fini = g.t >= DUREE - 1e-9;
  return { fini, x: g.x0 + g.dirX * dz, z: g.z0 + g.dirZ * dz, decalageY: dy, piedsY: fini ? g.y0 + g.bord.hauteur : g.y0, progres: g.t / DUREE };
}
