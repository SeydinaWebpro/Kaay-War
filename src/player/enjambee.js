// Enjambement de fenêtre (étape 66, Claude A) : Espace face à une fenêtre ouverte (appui à 0,9 m) → le joueur l'enjambe.
// Comme escalade.js, ce fichier CHERCHE la fenêtre devant le joueur et DONNE la position de la caméra pendant le passage ;
// move.js applique. Les fenêtres viennent du monde de B : world.fenetres = [{ x, z, nx, nz, e, l, appui, haut }]
//   (x, z) milieu du mur, (nx, nz) normale unitaire, e épaisseur du mur, l largeur de l'ouverture, appui / haut : hauteurs (m).
// Passage dans les deux sens (de l'extérieur vers l'intérieur et inversement) : on traverse dans la direction où l'on regarde.

export const DUREE = 0.85;          // secondes
const PORTEE_MIN = 0;               // distance (m) entre le joueur et le plan de la fenêtre, côté joueur
const PORTEE_MAX = 1.35;
const MARGE_LATERALE = 0.2;         // on doit être dans l'ouverture à 20 cm près (le joueur a 30 cm de rayon)
const ATTERRISSAGE = 0.7;           // on atterrit 70 cm après l'autre face du mur
const REGARD_MIN = 0.55;            // cos de l'écart entre le regard et la fenêtre (≈ 57°)
const HAUTEUR_APPUI_MIN = 0.35;     // l'appui doit être entre 35 cm et 1,25 m au-dessus des pieds
const HAUTEUR_APPUI_MAX = 1.25;
const CREUX_YEUX = 0.85;            // les yeux descendent de 85 cm (sinon la caméra monterait avec les pieds sur l'appui)

const lisse = (u) => u * u * (3 - 2 * u);
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// Cherche une fenêtre à enjamber dans la direction (dirX, dirZ) (unitaire, horizontale). Renvoie null, ou
// { fenetre, sens, distance, lateral } : sens = +1 / -1 (on traverse dans le sens de -n ou de +n), distance jusqu'au plan du mur, lateral = décalage dans l'ouverture.
export function chercherFenetre(monde, x, z, dirX, dirZ, piedsY) {
  const liste = monde?.fenetres;
  if (!Array.isArray(liste) || !liste.length) return null;
  let meilleure = null;
  for (const f of liste) {
    if (Math.abs(f.x - x) > 3 || Math.abs(f.z - z) > 3) continue;
    const hauteur = f.appui - piedsY;
    if (hauteur < HAUTEUR_APPUI_MIN || hauteur > HAUTEUR_APPUI_MAX) continue;
    const rx = x - f.x, rz = z - f.z;
    const devant = rx * f.nx + rz * f.nz;                // > 0 : on est du côté de la normale
    const lateral = -rx * f.nz + rz * f.nx;
    if (Math.abs(lateral) > f.l / 2 - MARGE_LATERALE) continue;
    const sens = devant >= 0 ? 1 : -1;                   // côté où l'on se trouve
    const distance = Math.abs(devant);
    if (distance > PORTEE_MAX || distance < PORTEE_MIN) continue;
    // on traverse vers l'autre côté : direction = -sens * n ; il faut la regarder à peu près en face
    const cx = -sens * f.nx, cz = -sens * f.nz;
    if (dirX * cx + dirZ * cz < REGARD_MIN) continue;
    if (!meilleure || distance < meilleure.distance) meilleure = { fenetre: f, sens, distance, lateral };
  }
  return meilleure;
}

// Début du passage. monde : pour trouver le sol à l'arrivée. Renvoie l'objet à donner à avancer().
export function commencer(monde, x, piedsY, z, trouvee) {
  const { fenetre: f, sens, distance, lateral } = trouvee;
  const cx = -sens * f.nx, cz = -sens * f.nz;            // direction de traversée
  const tx = -f.nz, tz = f.nx;                           // le long du mur
  const parcours = distance + f.e + ATTERRISSAGE;        // du départ jusqu'à l'atterrissage (milieu du mur = distance + e/2)
  const arrX = x + cx * parcours - tx * lateral, arrZ = z + cz * parcours - tz * lateral; // on se recentre dans l'ouverture
  let yFin = piedsY;
  if (typeof monde?.groundHeightAt === 'function') {
    const h = monde.groundHeightAt(arrX, arrZ, f.appui + 0.2);
    if (Number.isFinite(h)) yFin = h;
  }
  return { enjambee: true, t: 0, x0: x, z0: z, y0: piedsY, cx, cz, tx, tz, lateral, parcours, distance, e: f.e, appui: f.appui, yFin, yeux0: 0 };
}

// Fait avancer le passage de dt secondes. Renvoie { fini, x, z, decalageY, piedsY, progres } comme escalade.avancer
// (decalageY : déplacement de la CAMÉRA par rapport à la hauteur des yeux de départ ; move.js l'ajoute à g.y0 + yeuxDepart).
export function avancer(g, dt) {
  g.t = Math.min(DUREE, g.t + dt);
  const u = g.t / DUREE;
  const s = lisse(borne(u * 1.05, 0, 1)) * g.parcours;       // avance le long du trajet
  // on se recentre dans l'ouverture avant d'atteindre le mur
  const recentrage = 1 - lisse(borne(s / Math.max(0.01, g.distance), 0, 1));
  const lat = g.lateral * recentrage;
  // Pieds : montent sur l'appui (sans sauter plus haut que 12 cm), puis descendent au sol de l'autre côté.
  const yAppui = Math.max(g.y0, g.appui) + 0.12;
  let piedsY;
  if (u < 0.45) piedsY = g.y0 + (yAppui - g.y0) * lisse(u / 0.45);
  else if (u < 0.6) piedsY = yAppui;
  else piedsY = yAppui + (g.yFin - yAppui) * lisse((u - 0.6) / 0.4);
  const fini = g.t >= DUREE - 1e-9;
  // Les yeux descendent quand on passe sous le linteau (corps plié), puis remontent.
  const creux = -CREUX_YEUX * Math.sin(Math.PI * borne((u - 0.1) / 0.8, 0, 1));
  return {
    fini,
    x: g.x0 + g.cx * s - g.tx * (g.lateral - lat),
    z: g.z0 + g.cz * s - g.tz * (g.lateral - lat),
    decalageY: piedsY - g.y0 + creux,
    piedsY: fini ? g.yFin : g.y0,
    progres: u,
  };
}
