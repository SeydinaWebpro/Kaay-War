// Navigation des bots (Claude C) : comment un bot trouve son chemin autour des immeubles et des véhicules.
//
// Principe :
//  1. On pose une grille de cases de 1 m sur le monde. Une case est "bloquée" si un bot qui s'y tiendrait
//     toucherait un obstacle (on garde aussi 20 cm de marge).
//  2. On cherche le plus court chemin de case en case (algorithme A*).
//  3. On supprime les détours inutiles pour que le bot marche en lignes droites, pas en escalier.
//
// Ce fichier ne connaît pas Three.js : il lit seulement les boîtes de collision du monde de B (min / max).
// Les boîtes viennent de world.colliders ; si la liste change (le village de l'ancienne arène arrive
// après le départ), la grille est refaite toute seule. Quand on change de carte, on appelle invalider().
//
// Relief : si on donne hauteurSol(x, z) (world.hauteurSol de B), les hauteurs des boîtes se mesurent à partir du
// terrain (un arbre posé sur une colline de 10 m bloque, même si sa base est à y = 10), et les cases où le terrain
// est sous NIVEAU_EAU_BOT (lac, mer) sont bloquées : un bot ne marche pas dans l'eau profonde.
import { RAYON, HAUTEUR_BOT, HAUTEUR_MARCHE, NIVEAU_EAU_BOT } from './dimensions.js';

export const TAILLE_CASE = 1; // mètres
const MARGE = 0.2; // les cases à moins de RAYON + MARGE d'un obstacle sont bloquées
const CASES_MAX = 250000; // si le monde est immense, on agrandit les cases pour rester sous cette limite
const RAYON_DEPART = 5; // un bot collé à un mur (case bloquée) repart de la case libre la plus proche (où il peut marcher), à 5 cases au plus
const TOLERANCE_DEPART = 0.15; // un bot qui frôle déjà un mur (à 1 cm près) n'est pas jugé prisonnier : on lui laisse 15 cm
const RAYON_ARRIVEE = 12; // pareil pour la cible (le joueur collé à un mur, sur une caisse, dans l'eau près de la rive...), à 12 cases au plus
const RACINE_2 = Math.SQRT2;

// ---------------------------------------------------------------------------
// La grille
// ---------------------------------------------------------------------------

// colliders : liste de boîtes { min: {x, y, z}, max: {x, y, z} } (THREE.Box3 convient).
// options.hauteurSol : (facultatif) fonction (x, z) -> hauteur du terrain ; sans elle, le sol est plat à y = 0.
// options.limites    : (facultatif) { minX, minZ, maxX, maxZ } : la grille couvre au moins ce rectangle
//                      (un terrain sans mur n'a pas de boîte qui dise où finit la carte).
// Renvoie null s'il n'y a aucune boîte utilisable ni limite (aucune limite de monde connue).
// options.seulementLimites : (facultatif) vrai = la grille couvre SEULEMENT ce rectangle (un secteur) : les boîtes plus loin ne l'agrandissent
//                      pas, et tout ce qui est dehors est hors grille. Pour une petite partie d'une très grande carte.
export function creerGrille(colliders, { hauteurSol = null, limites = null, seulementLimites = false, passages = [] } = {}) {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  if (limites && [limites.minX, limites.minZ, limites.maxX, limites.maxZ].every(Number.isFinite)) {
    minX = limites.minX;
    minZ = limites.minZ;
    maxX = limites.maxX;
    maxZ = limites.maxZ;
  }
  const sol = (x, z) => {
    const h = hauteurSol ? hauteurSol(x, z) : 0;
    return Number.isFinite(h) ? h : 0;
  };
  const boites = []; // seulement celles qui gênent la marche (même règle que enemy.js)
  for (const b of colliders ?? []) {
    const min = b?.min;
    const max = b?.max;
    if (!min || !max) continue;
    if (![min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite)) continue;
    // Les limites de la grille viennent de TOUTES les boîtes (le sol compte : il dit où finit le monde).
    if (!(seulementLimites && Number.isFinite(minX))) {
      minX = Math.min(minX, min.x);
      minZ = Math.min(minZ, min.z);
      maxX = Math.max(maxX, max.x);
      maxZ = Math.max(maxZ, max.z);
    }
    // Le sol (ou une bordure basse) et ce qui est au-dessus de la tête du bot ne gênent pas
    // (hauteurs mesurées depuis le terrain, au centre de la boîte).
    const base = sol((min.x + max.x) / 2, (min.z + max.z) / 2);
    if (max.y <= base + HAUTEUR_MARCHE || min.y >= base + HAUTEUR_BOT) continue;
    if (b.appui) continue; // (étape 66) appui ou linteau de fenêtre : les bots enjambent les fenêtres, ce n'est pas un obstacle
    boites.push({ minX: min.x, minZ: min.z, maxX: max.x, maxZ: max.z });
  }
  if (!Number.isFinite(minX)) return null;

  const x0 = minX - 1;
  const z0 = minZ - 1;
  const largeur = maxX + 1 - x0;
  const profondeur = maxZ + 1 - z0;
  let taille = TAILLE_CASE;
  while (Math.ceil(largeur / taille) * Math.ceil(profondeur / taille) > CASES_MAX) taille *= 2;
  const nx = Math.ceil(largeur / taille);
  const nz = Math.ceil(profondeur / taille);

  // Cases bloquées : le centre de la case est à moins de (RAYON + MARGE) d'une boîte.
  const bloque = new Uint8Array(nx * nz);
  const r = RAYON + MARGE;
  for (const b of boites) {
    const i0 = Math.max(0, Math.floor((b.minX - r - x0) / taille));
    const i1 = Math.min(nx - 1, Math.floor((b.maxX + r - x0) / taille));
    const j0 = Math.max(0, Math.floor((b.minZ - r - z0) / taille));
    const j1 = Math.min(nz - 1, Math.floor((b.maxZ + r - z0) / taille));
    for (let j = j0; j <= j1; j++) {
      const cz = z0 + (j + 0.5) * taille;
      const dz = Math.max(b.minZ - cz, 0, cz - b.maxZ);
      for (let i = i0; i <= i1; i++) {
        const cx = x0 + (i + 0.5) * taille;
        const dx = Math.max(b.minX - cx, 0, cx - b.maxX);
        if (dx * dx + dz * dz < r * r) bloque[j * nx + i] = 1;
      }
    }
  }

  // Eau profonde : le terrain est trop bas au centre de la case (seulement si on connaît le relief).
  let eau = null;
  if (hauteurSol) {
    for (let j = 0; j < nz; j++) {
      const cz = z0 + (j + 0.5) * taille;
      for (let i = 0; i < nx; i++) {
        if (sol(x0 + (i + 0.5) * taille, cz) < NIVEAU_EAU_BOT) {
          if (!eau) eau = new Uint8Array(nx * nz);
          eau[j * nx + i] = 1;
          bloque[j * nx + i] = 1;
        }
      }
    }
  }

  const n = nx * nz;
  return {
    x0, z0, taille, nx, nz, bloque, boites, eau,
    // (étape 66) portes et fenêtres : { x, z, nx, nz } (milieu, normale unitaire). Voir trouverChemin.
    passages: (passages ?? []).filter((q) => [q?.x, q?.z, q?.nx, q?.nz].every(Number.isFinite)),
    // Espace de travail de la recherche, réutilisé à chaque fois (pas de mémoire à réallouer à chaque recherche).
    g: new Float32Array(n),
    parent: new Int32Array(n),
    vu: new Uint32Array(n), // "étiquette" de la recherche qui a rencontré cette case
    ferme: new Uint32Array(n),
    etiquette: 0,
  };
}

const colonne = (grille, x) => Math.floor((x - grille.x0) / grille.taille);
const ligne = (grille, z) => Math.floor((z - grille.z0) / grille.taille);
const dansLaGrille = (grille, i, j) => i >= 0 && j >= 0 && i < grille.nx && j < grille.nz;
const centreX = (grille, i) => grille.x0 + (i + 0.5) * grille.taille;
const centreZ = (grille, j) => grille.z0 + (j + 0.5) * grille.taille;

// Vrai si le point (x, z) est dans une case d'eau profonde.
function eauEn(grille, x, z) {
  if (!grille.eau) return false;
  const i = colonne(grille, x);
  const j = ligne(grille, z);
  return dansLaGrille(grille, i, j) && grille.eau[j * grille.nx + i] === 1;
}

// Vrai si la ligne droite de (x1, z1) à (x2, z2) passe dans l'eau profonde. On regarde un point tous les demi-mètres,
// sauf ceux qui sont dans la case de départ : un bot au bord de l'eau (dans une case d'eau) doit pouvoir en sortir.
function traverseEau(grille, x1, z1, x2, z2) {
  const longueur = Math.hypot(x2 - x1, z2 - z1);
  const pas = Math.max(1, Math.ceil(longueur / (grille.taille / 2)));
  const i0 = colonne(grille, x1);
  const j0 = ligne(grille, z1);
  for (let k = 1; k <= pas; k++) {
    const t = k / pas;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    if (colonne(grille, x) === i0 && ligne(grille, z) === j0) continue;
    if (eauEn(grille, x, z)) return true;
  }
  return false;
}

// Un bot dont le CENTRE est dans la boîte grossie de RAYON touche la boîte. "tolerance" réduit ce RAYON
// (en mètres) : on s'en sert pour un bot qui frôle déjà un mur, afin de ne pas le juger prisonnier à 1 cm près.

// Vrai si un bot dont le centre est en (x, z) ne touche aucun obstacle.
export function pointLibre(grille, x, z, tolerance = 0) {
  if (eauEn(grille, x, z)) return false;
  const r = RAYON - tolerance;
  for (const b of grille.boites) {
    if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) return false;
  }
  return true;
}

// Vrai si un bot peut aller en ligne droite de (x1, z1) à (x2, z2) sans toucher d'obstacle.
// ignorerEau : pour un bot qui est déjà dans l'eau (jamais poussé là par son propre chemin) et doit en sortir.
export function segmentLibre(grille, x1, z1, x2, z2, tolerance = 0, ignorerEau = false) {
  if (!ignorerEau && grille.eau && traverseEau(grille, x1, z1, x2, z2)) return false;
  const r = RAYON - tolerance;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const segMinX = Math.min(x1, x2);
  const segMaxX = Math.max(x1, x2);
  const segMinZ = Math.min(z1, z2);
  const segMaxZ = Math.max(z1, z2);
  for (const boite of grille.boites) {
    const b = { minX: boite.minX - r, minZ: boite.minZ - r, maxX: boite.maxX + r, maxZ: boite.maxZ + r };
    if (segMaxX <= b.minX || segMinX >= b.maxX || segMaxZ <= b.minZ || segMinZ >= b.maxZ) continue; // trop loin
    // Intersection du segment avec l'INTÉRIEUR de la boîte (effleurer un bord ne compte pas).
    let t0 = 0;
    let t1 = 1;
    let dedans = true;
    for (let axe = 0; axe < 2; axe++) {
      const p = axe === 0 ? x1 : z1;
      const d = axe === 0 ? dx : dz;
      const lo = axe === 0 ? b.minX : b.minZ;
      const hi = axe === 0 ? b.maxX : b.maxZ;
      if (Math.abs(d) < 1e-12) {
        if (p <= lo || p >= hi) { dedans = false; break; }
      } else {
        let ta = (lo - p) / d;
        let tb = (hi - p) / d;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
        if (t0 >= t1) { dedans = false; break; }
      }
    }
    if (dedans) return false;
  }
  return true;
}

// Case libre la plus proche de (x, z), en cherchant par cercles de plus en plus grands.
// Si "depuis" est donné ({ x, z }), on ne garde que les cases où le bot peut MARCHER en ligne droite depuis ce point :
// sinon, un bot collé à un mur fin pourrait choisir une case de l'autre côté du mur et s'y cogner pour toujours.
// Renvoie l'indice de la case, ou -1 s'il n'y en a pas assez près.
function caseLibreProche(grille, x, z, rayonMax, depuis = null) {
  const dansLEau = depuis !== null && eauEn(grille, depuis.x, depuis.z); // sorti de l'eau : on ne juge pas l'eau du trajet de sortie
  const i0 = colonne(grille, x);
  const j0 = ligne(grille, z);
  let meilleure = -1;
  let meilleureDistance = Infinity;
  for (let rayon = 0; rayon <= rayonMax; rayon++) {
    for (let j = j0 - rayon; j <= j0 + rayon; j++) {
      for (let i = i0 - rayon; i <= i0 + rayon; i++) {
        if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== rayon) continue; // seulement le bord du carré
        if (!dansLaGrille(grille, i, j) || grille.bloque[j * grille.nx + i]) continue;
        if (depuis && !segmentLibre(grille, depuis.x, depuis.z, centreX(grille, i), centreZ(grille, j), TOLERANCE_DEPART, dansLEau)) continue;
        const d = (centreX(grille, i) - x) ** 2 + (centreZ(grille, j) - z) ** 2;
        if (d < meilleureDistance) { meilleureDistance = d; meilleure = j * grille.nx + i; }
      }
    }
    if (meilleure !== -1) return meilleure; // le premier cercle qui a une case libre suffit
  }
  return -1;
}

// ---------------------------------------------------------------------------
// La recherche de chemin (A*)
// ---------------------------------------------------------------------------

// Une file de priorité (le plus petit "f" sort en premier), faite avec deux tableaux.
function creerTas() {
  const noeuds = [];
  const prix = [];
  return {
    get taille() { return noeuds.length; },
    vider() { noeuds.length = 0; prix.length = 0; },
    ajouter(noeud, f) {
      let i = noeuds.length;
      noeuds.push(noeud);
      prix.push(f);
      while (i > 0) {
        const pere = (i - 1) >> 1;
        if (prix[pere] <= prix[i]) break;
        [noeuds[pere], noeuds[i]] = [noeuds[i], noeuds[pere]];
        [prix[pere], prix[i]] = [prix[i], prix[pere]];
        i = pere;
      }
    },
    retirer() {
      const noeud = noeuds[0];
      const dernierNoeud = noeuds.pop();
      const dernierPrix = prix.pop();
      if (noeuds.length > 0) {
        noeuds[0] = dernierNoeud;
        prix[0] = dernierPrix;
        let i = 0;
        for (;;) {
          const gauche = 2 * i + 1;
          const droite = gauche + 1;
          let plusPetit = i;
          if (gauche < noeuds.length && prix[gauche] < prix[plusPetit]) plusPetit = gauche;
          if (droite < noeuds.length && prix[droite] < prix[plusPetit]) plusPetit = droite;
          if (plusPetit === i) break;
          [noeuds[plusPetit], noeuds[i]] = [noeuds[i], noeuds[plusPetit]];
          [prix[plusPetit], prix[i]] = [prix[i], prix[plusPetit]];
          i = plusPetit;
        }
      }
      return noeud;
    },
  };
}
const tas = creerTas();

const VOISINS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, RACINE_2], [1, -1, RACINE_2], [-1, 1, RACINE_2], [-1, -1, RACINE_2],
];

// Chemin le plus court de depart à arrivee (deux points { x, z }).
// Renvoie la liste des points à suivre (sans le point de départ, le dernier est l'arrivée), ou null
// s'il n'y a aucun chemin (cible enfermée, hors de la carte...).
function chercherChemin(grille, depart, arrivee) {
  // 1. Cases de départ et d'arrivée (si on est collé à un mur, on repart de la case libre la plus proche).
  let caseDepart = -1;
  let caseArrivee = -1;
  {
    const i = colonne(grille, depart.x);
    const j = ligne(grille, depart.z);
    if (!dansLaGrille(grille, i, j)) return null;
    caseDepart = grille.bloque[j * grille.nx + i] ? caseLibreProche(grille, depart.x, depart.z, RAYON_DEPART, depart) : j * grille.nx + i;
    const k = colonne(grille, arrivee.x);
    const l = ligne(grille, arrivee.z);
    if (!dansLaGrille(grille, k, l)) return null;
    caseArrivee = grille.bloque[l * grille.nx + k] ? caseLibreProche(grille, arrivee.x, arrivee.z, RAYON_ARRIVEE) : l * grille.nx + k;
  }
  if (caseDepart < 0 || caseArrivee < 0) return null;

  // Le point d'arrivée exact si le bot peut s'y tenir, sinon le centre de la case libre choisie.
  const nx = grille.nx;
  const exact = pointLibre(grille, arrivee.x, arrivee.z) && !grille.bloque[ligne(grille, arrivee.z) * nx + colonne(grille, arrivee.x)];
  const but = exact ? { x: arrivee.x, z: arrivee.z } : { x: centreX(grille, caseArrivee % nx), z: centreZ(grille, Math.floor(caseArrivee / nx)) };

  // 2. Raccourci : si la ligne droite est libre, pas besoin de chercher.
  if (segmentLibre(grille, depart.x, depart.z, but.x, but.z)) return [but];

  // 3. A*
  const { g, parent, vu, ferme, bloque } = grille;
  const etiquette = ++grille.etiquette;
  const iArrivee = caseArrivee % nx;
  const jArrivee = Math.floor(caseArrivee / nx);
  const heuristique = (i, j) => {
    const dx = Math.abs(i - iArrivee);
    const dz = Math.abs(j - jArrivee);
    return (dx + dz) + (RACINE_2 - 2) * Math.min(dx, dz);
  };

  tas.vider();
  g[caseDepart] = 0;
  parent[caseDepart] = -1;
  vu[caseDepart] = etiquette;
  tas.ajouter(caseDepart, heuristique(caseDepart % nx, Math.floor(caseDepart / nx)));
  let trouve = false;
  while (tas.taille > 0) {
    const courant = tas.retirer();
    if (ferme[courant] === etiquette) continue; // doublon périmé dans la file
    ferme[courant] = etiquette;
    if (courant === caseArrivee) { trouve = true; break; }
    const ci = courant % nx;
    const cj = (courant - ci) / nx;
    for (const [di, dj, cout] of VOISINS) {
      const i = ci + di;
      const j = cj + dj;
      if (!dansLaGrille(grille, i, j)) continue;
      const voisin = j * nx + i;
      if (bloque[voisin] || ferme[voisin] === etiquette) continue;
      // En diagonale, on ne "coupe" pas le coin d'un obstacle : les deux cases à côté doivent être libres.
      if (di !== 0 && dj !== 0 && (bloque[cj * nx + i] || bloque[j * nx + ci])) continue;
      const nouveauG = g[courant] + cout;
      if (vu[voisin] === etiquette && nouveauG >= g[voisin]) continue;
      vu[voisin] = etiquette;
      g[voisin] = nouveauG;
      parent[voisin] = courant;
      tas.ajouter(voisin, nouveauG + heuristique(i, j));
    }
  }
  if (!trouve) return null;

  // 4. On remonte le chemin, de l'arrivée vers le départ.
  const cases = [];
  for (let c = caseArrivee; c !== -1; c = parent[c]) cases.push(c);
  cases.reverse();
  const points = [{ x: depart.x, z: depart.z }];
  // Si le bot est parti d'une autre case que la sienne (il était collé à un mur), le centre de cette case est
  // le premier point du chemin : c'est lui qu'on a vérifié atteignable en ligne droite.
  const departSubstitue = grille.bloque[ligne(grille, depart.z) * nx + colonne(grille, depart.x)] === 1;
  const departDansEau = eauEn(grille, depart.x, depart.z);
  for (let k = departSubstitue ? 0 : 1; k < cases.length - 1; k++) points.push({ x: centreX(grille, cases[k] % nx), z: centreZ(grille, Math.floor(cases[k] / nx)) });
  points.push(but);

  // 5. On supprime les détours : depuis chaque point, on va le plus loin possible en ligne droite.
  const lisse = [];
  let i = 0;
  while (i < points.length - 1) {
    let j = points.length - 1;
    while (j > i + 1 && !segmentLibre(grille, points[i].x, points[i].z, points[j].x, points[j].z)) j--;
    lisse.push(points[j]);
    i = j;
  }
  // Dernière vérification : le premier pas doit être praticable (sinon le bot pousserait contre un mur).
  if (!segmentLibre(grille, depart.x, depart.z, lisse[0].x, lisse[0].z, TOLERANCE_DEPART, departDansEau && lisse[0] === points[1])) return null;
  return lisse;
}

// (étape 66) Les portes étroites et les fenêtres tombent entre deux cases de la grille (cases de 1 m, bloquées à 60 cm d'un mur) :
// pour la grille, elles sont fermées, alors qu'un bot de 80 cm de large passe très bien. Quand aucun chemin n'existe, on essaie donc
// de passer par un des passages les plus proches : chemin jusqu'à 1,6 m devant, tout droit à travers, puis chemin depuis l'autre côté.
const DISTANCE_PASSAGE = 1.6;
const PASSAGES_ESSAYES = 2;
const longueurChemin = (pts) => pts.reduce((somme, p, k) => (k ? somme + Math.hypot(p.x - pts[k - 1].x, p.z - pts[k - 1].z) : 0), 0);
function parUnPassage(grille, depart, arrivee) {
  const proches = grille.passages
    .map((p) => ({ p, d: Math.hypot(p.x - depart.x, p.z - depart.z) + Math.hypot(p.x - arrivee.x, p.z - arrivee.z) }))
    .filter((c) => c.d < 250)
    .sort((a, b) => a.d - b.d)
    .slice(0, PASSAGES_ESSAYES);
  let meilleur = null;
  let meilleureLongueur = Infinity;
  for (const { p } of proches) {
    const a = { x: p.x - p.nx * DISTANCE_PASSAGE, z: p.z - p.nz * DISTANCE_PASSAGE };
    const b = { x: p.x + p.nx * DISTANCE_PASSAGE, z: p.z + p.nz * DISTANCE_PASSAGE };
    const milieu = { x: p.x, z: p.z };
    if (!segmentLibre(grille, a.x, a.z, milieu.x, milieu.z) || !segmentLibre(grille, milieu.x, milieu.z, b.x, b.z)) continue;
    // on essaie les deux sens (de a vers b, de b vers a) : celui dont le chemin d'approche existe et est le plus court gagne
    for (const [avant, apres] of [[a, b], [b, a]]) {
      const aller = chercherChemin(grille, depart, avant);
      if (!aller) continue;
      const bout = aller[aller.length - 1];
      if (Math.hypot(bout.x - avant.x, bout.z - avant.z) > 0.05 && !segmentLibre(grille, bout.x, bout.z, avant.x, avant.z)) continue;
      const suite = chercherChemin(grille, apres, arrivee);
      if (!suite) continue;
      const points = [...aller];
      for (const q of [avant, milieu, apres, ...suite]) { // sans points en double
        const dernier = points[points.length - 1];
        if (!dernier || Math.hypot(dernier.x - q.x, dernier.z - q.z) > 0.05) points.push(q);
      }
      const longueur = longueurChemin([{ x: depart.x, z: depart.z }, ...points]);
      if (longueur < meilleureLongueur) { meilleureLongueur = longueur; meilleur = points; }
    }
  }
  return meilleur;
}

export function trouverChemin(grille, depart, arrivee) {
  const direct = chercherChemin(grille, depart, arrivee);
  if (direct || !grille.passages?.length) return direct;
  return parUnPassage(grille, depart, arrivee);
}

// ---------------------------------------------------------------------------
// Le service utilisé par les bots
// ---------------------------------------------------------------------------

// lireColliders : fonction qui renvoie la liste des boîtes du monde (game.world.colliders).
// hauteurSol    : (facultatif) (x, z) -> hauteur du terrain (game.world.hauteurSol).
// lireLimites   : (facultatif) fonction qui renvoie { minX, minZ, maxX, maxZ } : l'étendue de la carte.
// recherchesParImage : nombre maximum de recherches de chemin par image, pour tous les bots ensemble
//                      (une recherche prend quelques millisecondes : on les étale pour ne pas faire saccader le jeu).
// lireLimites peut renvoyer { ..., strict: true } : la grille ne couvre alors que ce rectangle (secteur).
export function creerNavigation(lireColliders, { recherchesParImage = 2, hauteurSol = null, lireLimites = null, lirePassages = null } = {}) {
  let grille = null;
  let cle = ''; // les limites avec lesquelles la grille a été faite : si le secteur change, on la refait
  let liste = null; // la liste de boîtes avec laquelle la grille a été faite...
  let nombre = -1; // ...et sa taille à ce moment-là : si elle change, on refait la grille
  let restantes = recherchesParImage;

  function grilleAJour() {
    const colliders = lireColliders() ?? [];
    const limites = lireLimites ? lireLimites() : null;
    const cleActuelle = limites ? `${limites.minX},${limites.maxX},${limites.minZ},${limites.maxZ},${limites.strict ? 1 : 0}` : '';
    if (colliders !== liste || colliders.length !== nombre || cleActuelle !== cle) {
      liste = colliders;
      nombre = colliders.length;
      cle = cleActuelle;
      grille = creerGrille(colliders, { hauteurSol, limites, seulementLimites: Boolean(limites?.strict), passages: lirePassages ? lirePassages() : [] });
    }
    return grille;
  }

  return {
    // La carte a changé : les boîtes et le relief ne sont plus les mêmes (même si la liste de boîtes est le même tableau,
    // vidé puis rempli sur place, avec le même nombre de boîtes par hasard). La grille sera refaite.
    invalider() {
      liste = null;
      nombre = -1;
    },

    // Fait la grille maintenant, sans attendre la première recherche (pour ne pas saccader en pleine partie).
    preparer() {
      grilleAJour();
    },

    // À appeler une fois au début de chaque image.
    debutImage() {
      restantes = recherchesParImage;
    },

    // Un bot peut-il aller en ligne droite de (x1, z1) à (x2, z2) sans toucher d'obstacle ?
    segmentLibre(x1, z1, x2, z2) {
      const g = grilleAJour();
      return g ? segmentLibre(g, x1, z1, x2, z2) : true;
    },

    // Cherche un chemin. Renvoie { etat, points } :
    //   'ok'         : points = la liste des points à suivre
    //   'aucun'      : pas de chemin possible
    //   'plus_tard'  : trop de recherches déjà faites dans cette image, réessayer à la suivante
    chemin(depart, arrivee) {
      if (restantes <= 0) return { etat: 'plus_tard', points: null };
      restantes -= 1;
      const g = grilleAJour();
      if (!g) return { etat: 'ok', points: [{ x: arrivee.x, z: arrivee.z }] }; // aucun obstacle connu : tout droit
      const points = trouverChemin(g, depart, arrivee);
      return points ? { etat: 'ok', points } : { etat: 'aucun', points: null };
    },
  };
}
