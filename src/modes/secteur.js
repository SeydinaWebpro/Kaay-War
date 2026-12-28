// Le secteur de jeu (Claude C). Il n'y a plus qu'une seule grande carte : en mode Classique, le monde tire au hasard
// un SECTEUR (une partie de la carte) et les bots doivent y rester. B le décrit dans game.world.secteur :
//   world.secteur.limites     le rectangle du secteur : { minX, maxX, minZ, maxZ }
//   world.spawnPoints         les points d'apparition DU SECTEUR (le premier est celui du joueur)
// Ici on ne fait que LIRE, sans jamais planter : pas de secteur (Battle Royale, ancienne carte) = pas de limite.
//
// ATTENTION : la forme exacte de `limites` n'est pas encore écrite dans le code poussé (src/world/maps/LISEZMOI.md de B).
// On accepte donc les écritures les plus probables : { minX, maxX, minZ, maxZ }, { xMin, xMax, zMin, zMax },
// { x0, x1, z0, z1 } (dans n'importe quel ordre), et un cercle { x, z, rayon }. Si rien ne correspond : pas de limite, et un
// avertissement dans la console (une seule fois). À ajuster dès que B a publié sa doc.

const fini = Number.isFinite;
let averti = false;

// Ramène les limites à { minX, maxX, minZ, maxZ } (+ cx, cz, rayon pour un cercle), ou null
export function normaliserLimites(l) {
  if (!l || typeof l !== 'object') return null;
  const paires = [
    ['minX', 'maxX', 'minZ', 'maxZ'],
    ['xMin', 'xMax', 'zMin', 'zMax'],
    ['x0', 'x1', 'z0', 'z1'],
  ];
  for (const [a, b, c, d] of paires) {
    if ([l[a], l[b], l[c], l[d]].every(fini)) {
      return { minX: Math.min(l[a], l[b]), maxX: Math.max(l[a], l[b]), minZ: Math.min(l[c], l[d]), maxZ: Math.max(l[c], l[d]) };
    }
  }
  if (fini(l.x) && fini(l.z) && fini(l.rayon) && l.rayon > 0) {
    return { minX: l.x - l.rayon, maxX: l.x + l.rayon, minZ: l.z - l.rayon, maxZ: l.z + l.rayon, cx: l.x, cz: l.z, rayon: l.rayon };
  }
  return null;
}

// Les limites du secteur actuel, normalisées (relues à chaque appel : B peut les changer sur place, et c'est très léger).
export function limitesDuSecteur(world) {
  const brutes = world?.secteur?.limites;
  if (!brutes || typeof brutes !== 'object') return null;
  const n = normaliserLimites(brutes);
  if (!n && !averti) {
    averti = true;
    console.warn('Secteur : forme de world.secteur.limites inconnue (attendu { minX, maxX, minZ, maxZ }) : les bots ne sont pas limités.');
  }
  return n;
}

// Une clé courte qui change quand le secteur change (pour refaire la grille de navigation)
export function cleLimites(l) {
  return l ? `${l.minX},${l.maxX},${l.minZ},${l.maxZ}` : '';
}

export function dansLesLimites(p, l, marge = 0) {
  if (!l || !p) return true;
  if (p.x < l.minX + marge || p.x > l.maxX - marge || p.z < l.minZ + marge || p.z > l.maxZ - marge) return false;
  if (l.rayon !== undefined && Math.hypot(p.x - l.cx, p.z - l.cz) > l.rayon - marge) return false;
  return true;
}

// Ramène la position dans les limites (sur place). Renvoie true si elle a dû être déplacée.
export function garderDansLesLimites(position, l, marge = 0.6) {
  if (!l || !position) return false;
  const x = position.x;
  const z = position.z;
  position.x = Math.min(Math.max(x, l.minX + marge), l.maxX - marge);
  position.z = Math.min(Math.max(z, l.minZ + marge), l.maxZ - marge);
  if (l.rayon !== undefined) {
    const dx = position.x - l.cx;
    const dz = position.z - l.cz;
    const d = Math.hypot(dx, dz);
    const max = l.rayon - marge;
    if (d > max && d > 0) {
      position.x = l.cx + (dx / d) * max;
      position.z = l.cz + (dz / d) * max;
    }
  }
  return position.x !== x || position.z !== z;
}
