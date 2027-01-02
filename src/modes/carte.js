// Lecture de la carte courante pour les modes de jeu (Claude C).
// Les cartes sont à Claude B : game.world.carte décrit la carte chargée (voir src/world/maps/LISEZMOI.md).
// Ici on ne fait que LIRE, proprement : jamais de coordonnée écrite en dur, et jamais de plantage si une donnée manque.
//
//   lireCarte(world)                 -> la carte « nettoyée » : { id, nom, demiTaille, modes, apparitions, zonesButin, pointsButin, zonePrincipale }
//   pointsApparition(world, genre)   -> où les bots peuvent apparaître : [{ x, y, z, equipe, zone }], y = hauteur du sol
//
// genre :
//   'entrainement'   : les points d'apparition de la carte, sauf le premier (c'est celui du joueur)
//   'classique'      : tous les points d'apparition de la carte, avec leur équipe (repartirEquipes() les sépare en deux camps)
//   'battle-royale'  : des points de butin répartis sur toute la carte (au plus "nombre" points, les plus éloignés les uns des autres)

import { limitesDuSecteur, dansLesLimites } from './secteur.js';

const fini = Number.isFinite;
const pointValide = (p) => fini(p?.x) && fini(p?.z);

// L'équipe d'un point : B met 0 ou 1 (ou 'A' / 'B'). On ramène tout à 0, 1 ou null (pas d'équipe : carte de Battle Royale).
export function normaliserEquipe(equipe) {
  if (equipe === 0 || equipe === 'A' || equipe === 'a') return 0;
  if (equipe === 1 || equipe === 'B' || equipe === 'b') return 1;
  return null;
}

export function lireCarte(world) {
  const carte = world?.carte ?? null;
  const depuisCarte = Array.isArray(carte?.apparitions) ? carte.apparitions.filter(pointValide) : [];
  const depuisMonde = Array.isArray(world?.spawnPoints) ? world.spawnPoints.filter(pointValide) : [];
  // Avec un secteur (mode Classique sur la grande carte), les points du secteur sont world.spawnPoints
  // (ou secteur.apparitions) : carte.apparitions serait ceux de toute la carte, pas ceux du secteur.
  const depuisSecteur = Array.isArray(world?.secteur?.apparitions) ? world.secteur.apparitions.filter(pointValide) : [];
  const choisis = world?.secteur
    ? (depuisSecteur.length > 0 ? depuisSecteur : depuisMonde.length > 0 ? depuisMonde : depuisCarte)
    : (depuisCarte.length > 0 ? depuisCarte : depuisMonde);
  const apparitions = choisis.map((p) => ({
    x: p.x,
    z: p.z,
    y: fini(p.y) ? p.y : null,
    equipe: normaliserEquipe(p.equipe),
  }));
  return {
    id: typeof carte?.id === 'string' ? carte.id : null,
    nom: typeof carte?.nom === 'string' ? carte.nom : null,
    demiTaille: fini(carte?.demiTaille) ? carte.demiTaille : fini(world?.demiTaille) ? world.demiTaille : null,
    modes: Array.isArray(carte?.modes) ? carte.modes.filter((m) => typeof m === 'string') : [],
    apparitions,
    zonesButin: (Array.isArray(carte?.zonesButin) ? carte.zonesButin : []).filter(pointValide).map((z) => ({ x: z.x, z: z.z, rayon: fini(z.rayon) ? z.rayon : 0, nom: z.nom ?? null })),
    pointsButin: (Array.isArray(carte?.pointsButin) ? carte.pointsButin : []).filter(pointValide).map((p) => ({ x: p.x, z: p.z, y: fini(p.y) ? p.y : null, zone: p.zone ?? null })),
    zonePrincipale: pointValide(carte?.zonePrincipale) ? { x: carte.zonePrincipale.x, z: carte.zonePrincipale.z, rayon: fini(carte.zonePrincipale.rayon) ? carte.zonePrincipale.rayon : 0 } : null,
  };
}

// Parmi des points, en garde au plus "nombre", les plus éloignés les uns des autres : on prend le premier,
// puis à chaque fois celui qui est le plus loin de ceux déjà pris. Pas de hasard : même carte, mêmes points.
function repartir(points, nombre) {
  if (!(nombre > 0)) return [];
  if (points.length <= nombre) return points.slice();
  const pris = [points[0]];
  const distanceMin = points.map((p) => Math.hypot(p.x - points[0].x, p.z - points[0].z));
  while (pris.length < nombre) {
    let meilleur = -1;
    for (let i = 0; i < points.length; i++) {
      if (meilleur === -1 || distanceMin[i] > distanceMin[meilleur]) meilleur = i;
    }
    pris.push(points[meilleur]);
    for (let i = 0; i < points.length; i++) {
      distanceMin[i] = Math.min(distanceMin[i], Math.hypot(points[i].x - points[meilleur].x, points[i].z - points[meilleur].z));
    }
  }
  return pris;
}

// Les points où des bots peuvent apparaître sur la carte courante. "nombre" : au plus autant de points (Battle Royale seulement).
export function pointsApparition(world, genre = 'entrainement', nombre = Infinity) {
  const carte = lireCarte(world);
  let points;
  if (genre === 'battle-royale') {
    // Les points de butin, sinon le centre de chaque zone de butin.
    const butin = carte.pointsButin.length > 0
      ? carte.pointsButin.map((p) => ({ x: p.x, z: p.z, y: p.y, equipe: null, zone: p.zone }))
      : carte.zonesButin.map((z) => ({ x: z.x, z: z.z, y: null, equipe: null, zone: z.nom }));
    points = repartir(butin, Math.max(0, Math.floor(nombre)));
  } else if (genre === 'classique') {
    points = carte.apparitions.map((p) => ({ ...p, zone: null }));
  } else {
    points = carte.apparitions.slice(1).map((p) => ({ ...p, zone: null })); // le premier est celui du joueur
  }
  // Dans un secteur, un point hors des limites ne sert pas (un bot y serait ramené au bord).
  const limites = limitesDuSecteur(world);
  if (limites && genre !== 'battle-royale') points = points.filter((p) => dansLesLimites(p, limites));
  // La hauteur : toujours celle du sol de la carte (terrain + planchers), pas celle écrite dans la liste.
  return points.map((p) => ({ ...p, y: hauteurDuSol(world, p) }));
}

// Sépare les points d'apparition du mode Classique en deux camps : { equipe0, equipe1 } (mode Classique, étape M4b).
// B donne l'équipe de chaque point (0 ou 1) : on s'en sert. Si elle manque (ancienne carte), on coupe en deux : les points les plus proches
// du premier d'un côté, les autres de l'autre. Pas de hasard : même carte, mêmes camps.
export function repartirEquipes(points) {
  const liste = Array.isArray(points) ? points : [];
  const a = liste.filter((p) => p.equipe === 0);
  const b = liste.filter((p) => p.equipe === 1);
  if (a.length > 0 && b.length > 0) return { equipe0: a, equipe1: b };
  if (liste.length < 2) return { equipe0: liste.slice(), equipe1: liste.slice() };
  const ancre = liste[0];
  const tries = liste.slice().sort((p, q) => Math.hypot(p.x - ancre.x, p.z - ancre.z) - Math.hypot(q.x - ancre.x, q.z - ancre.z));
  const moitie = Math.ceil(tries.length / 2);
  return { equipe0: tries.slice(0, moitie), equipe1: tries.slice(moitie) };
}

function hauteurDuSol(world, p) {
  const depart = fini(p.y) ? p.y : 0;
  if (typeof world?.groundHeightAt !== 'function') return depart;
  const h = world.groundHeightAt(p.x, p.z, depart);
  return fini(h) ? h : depart;
}
