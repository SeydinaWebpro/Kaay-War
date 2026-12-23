// Le plan de la carte (Claude C) : une vue du dessus dessinée à partir des vrais obstacles du monde de B (world.colliders).
// Rien n'est inventé ni copié : si le monde change, le plan change avec lui.
//   - les bâtiments hauts (3 m et plus) en sable, les petits obstacles en acier clair ;
//   - le sol (une boîte qui couvre presque tout le monde) n'est pas dessiné : on ne voit que son cadre ;
//   - le point de départ du joueur (world.spawnPoints[0]) en turquoise.
import { COULEURS, TEINTES } from './style.js';

const HAUTEUR_BATIMENT = 3; // mètres : à partir de là, c'est un bâtiment
const PART_DU_SOL = 0.5; // une boîte qui couvre plus de la moitié du monde est le sol : on ne la remplit pas

const fini = (v) => typeof v === 'number' && Number.isFinite(v);

// canvas   : un élément <canvas> (sa taille interne est celle du dessin)
// colliders: world.colliders (des boîtes { min: {x, y, z}, max: {x, y, z} })
// depart   : le point de départ du joueur { x, z } (facultatif)
// Renvoie true si le plan est dessiné, false s'il n'y a rien à dessiner (pas de canvas, pas d'obstacle utilisable).
export function dessinerCarte(canvas, colliders, depart) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx || !(canvas.width > 0) || !(canvas.height > 0)) return false;

  const boites = [];
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const b of Array.isArray(colliders) ? colliders : []) {
    const min = b?.min;
    const max = b?.max;
    if (!min || !max || ![min.x, min.z, max.x, max.z].every(fini) || max.x < min.x || max.z < min.z) continue;
    boites.push([min.x, min.z, max.x, max.z, fini(max.y) ? max.y : 0]);
    minX = Math.min(minX, min.x);
    minZ = Math.min(minZ, min.z);
    maxX = Math.max(maxX, max.x);
    maxZ = Math.max(maxZ, max.z);
  }

  const L = canvas.width;
  const H = canvas.height;
  ctx.globalAlpha = 1;
  ctx.fillStyle = COULEURS.charbon;
  ctx.fillRect(0, 0, L, H);
  const largeur = maxX - minX;
  const profondeur = maxZ - minZ;
  if (boites.length === 0 || !(largeur > 0) || !(profondeur > 0)) return false;

  // L'échelle : le monde entier tient dans le dessin, centré, avec une petite marge
  const cote = Math.min(L, H);
  const marge = cote * 0.05;
  const echelle = (cote - 2 * marge) / Math.max(largeur, profondeur);
  const ox = (L - largeur * echelle) / 2 - minX * echelle;
  const oz = (H - profondeur * echelle) / 2 - minZ * echelle;
  const X = (x) => ox + x * echelle;
  const Z = (z) => oz + z * echelle;

  // Le cadre du monde
  ctx.strokeStyle = COULEURS.acier;
  ctx.lineWidth = 1;
  ctx.strokeRect(X(minX), Z(minZ), largeur * echelle, profondeur * echelle);

  // Les obstacles (au moins 1 pixel, pour que les arbres et les lampadaires se voient)
  const aireMonde = largeur * profondeur;
  for (const [x0, z0, x1, z1, hauteur] of boites) {
    if ((x1 - x0) * (z1 - z0) > aireMonde * PART_DU_SOL) continue; // le sol
    const batiment = hauteur >= HAUTEUR_BATIMENT;
    ctx.fillStyle = batiment ? COULEURS.sable : TEINTES.acierClair;
    ctx.globalAlpha = batiment ? 0.8 : 1;
    ctx.fillRect(X(x0), Z(z0), Math.max((x1 - x0) * echelle, 1), Math.max((z1 - z0) * echelle, 1));
  }
  ctx.globalAlpha = 1;

  // Le point de départ du joueur
  if (fini(depart?.x) && fini(depart?.z)) {
    const rayon = Math.max(3, cote * 0.02);
    ctx.beginPath();
    ctx.arc(X(depart.x), Z(depart.z), rayon, 0, Math.PI * 2);
    ctx.fillStyle = COULEURS.turquoise;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COULEURS.charbon;
    ctx.stroke();
  }
  return true;
}
