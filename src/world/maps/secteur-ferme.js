// Secteur « ferme » (Claude B), d'après l'image de référence : un grand terrain plat de champs (vert, blé, ocre, terre labourée) séparés par des chemins de terre,
// avec des fermes (maisons entrables), des granges, des silos, des tracteurs et des bottes de foin. Les champs sont PEINTS dans la couleur du terrain (couleurSol),
// donc aucun objet de plus : rien ne flotte au-dessus du sol. Le village du pack se trouve juste au sud.
import * as THREE from 'three';
import { solide, batiment, MaillageBoites } from './outils.js';

export const FERME = { id: 'ferme', nom: 'Ferme', cx: -276, cz: -200, demiX: 116, demiZ: 68, niveau: 0.5 };
const N0 = FERME.niveau;
const CW = 40, CD = 34, TRACK = 7;                                   // champs de 40 x 34 m, chemins de terre de 7 m

const hache = (a, b) => { let h = Math.imul(a * 73856093 ^ b * 19349663, 0x9e3779b1); h ^= h >>> 15; return ((h >>> 0) % 1000) / 1000; };
const CULTURES = [[0.34, 0.58, 0.2], [0.5, 0.7, 0.24], [0.78, 0.62, 0.26], [0.45, 0.31, 0.2], [0.82, 0.72, 0.32], [0.3, 0.52, 0.22], [0.62, 0.5, 0.25]];
const TERRE = [0.58, 0.47, 0.32];
// Couleur du terrain à (x, z) : renvoie [r, g, b, poids] ; poids 0 = hors de la ferme (le terrain garde sa couleur normale)
export function couleurSol(x, z) {
  const lx = x - FERME.cx, lz = z - FERME.cz;
  const dx = FERME.demiX - Math.abs(lx), dz = FERME.demiZ - Math.abs(lz);
  const d = Math.min(dx, dz); if (d < -6) return [0, 0, 0, 0];
  const w = Math.max(0, Math.min(1, (d + 6) / 8));
  const u = lx + FERME.demiX, v = lz + FERME.demiZ, iu = Math.floor(u / (CW + TRACK)), iv = Math.floor(v / (CD + TRACK));
  const fu = u - iu * (CW + TRACK), fv = v - iv * (CD + TRACK);
  if (fu > CW || fv > CD) return [TERRE[0], TERRE[1], TERRE[2], w];     // chemin de terre
  const c = CULTURES[Math.floor(hache(iu, iv) * CULTURES.length)], sillon = 0.06 * Math.sin((hache(iu, iv) > 0.5 ? fu : fv) * 1.7);   // sillons
  return [c[0] + sillon, c[1] + sillon, c[2] + sillon * 0.5, w];
}

export function construireFerme(ctx, rand) {
  const { scene, colliders } = ctx, { cx, cz } = FERME;
  const loot = [], zonesButin = [{ x: cx, z: cz, rayon: 110, nom: 'Ferme' }];
  const mats = new MaillageBoites(3);
  const mat = (o) => new THREE.MeshLambertMaterial(o);
  const occ = [];
  // maisons de ferme (toit rouge) et granges (grandes, entrables) : positions dans les champs, au bord des chemins
  const MAISONS = [[-340, -245], [-320, -258], [-240, -246], [-196, -226], [-325, -160], [-300, -160], [-210, -170]];
  const GRANGES = [[-262, -190], [-290, -195], [-180, -180]];
  for (const [x, z] of MAISONS) {
    batiment(ctx, { x, y: N0, z, W: 10, D: 8, H: 3.2, rot: 0, porte: { l: 1.4, h: 2.3, dec: -2 }, mur: { couleur: 0xc9b99a }, toit: { type: 'pignon', h: 2.6, couleur: 0x8e3d2a }, sol: 0x6a5a46, fenetres: true });
    occ.push([x - 8, z - 7, x + 8, z + 7]);
    for (const k of [-2.5, 2.5]) loot.push({ x: x + k, y: N0 + 0.05, z: z - 1, zone: 'Ferme' });
  }
  for (const [x, z] of GRANGES) {
    batiment(ctx, { x, y: N0, z, W: 18, D: 12, H: 6, rot: 0, porte: { l: 5, h: 4.2 }, mur: { couleur: 0x8c4b36 }, toit: { type: 'pignon', h: 3.4, couleur: 0x4a4038 }, sol: 0x6a5a46, fenetres: false });
    occ.push([x - 12, z - 9, x + 12, z + 9]);
    for (const [dx, dz] of [[-5, -3], [5, -2], [0, 3]]) loot.push({ x: x + dx, y: N0 + 0.05, z: z + dz, zone: 'Ferme' });
  }
  // silos (cylindres pleins), tracteurs et remorques (boîtes), bottes de foin rondes
  for (const [x, z] of [[-248, -212], [-241, -212], [-296, -228]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 13, 18), mat({ color: 0xb8bcc0 })); s.position.set(x, N0 + 6.5, z); scene.add(s);
    const t = new THREE.Mesh(new THREE.ConeGeometry ? new THREE.ConeGeometry(3.2, 2, 18) : new THREE.CylinderGeometry(0.2, 3.2, 2, 18), mat({ color: 0x8a8f94 })); t.position.set(x, N0 + 14, z); scene.add(t);
    solide(ctx, x - 3, z - 3, x + 3, z + 3, N0, N0 + 14); occ.push([x - 5, z - 5, x + 5, z + 5]);
  }
  const vert = 0x3f7a3a, rouge = 0xb23a2a;
  for (const [x, z, c] of [[-270, -165, vert], [-228, -165, rouge], [-355, -150, vert], [-165, -208, rouge]]) {
    mats.ajouter(x - 1.1, N0, z - 1.8, x + 1.1, N0 + 1.6, z + 1.8, c); mats.ajouter(x - 0.9, N0 + 1.6, z - 0.2, x + 0.9, N0 + 2.7, z + 1.2, c);
    mats.ajouter(x - 1.2, N0, z + 2.0, x + 1.2, N0 + 0.7, z + 6.0, 0x6b5a3a);
    solide(ctx, x - 1.2, z - 1.8, x + 1.2, z + 6.0, N0, N0 + 2.7); occ.push([x - 3, z - 3, x + 3, z + 8]);
  }
  const o = mats.construire(mat({ vertexColors: true })); if (o) scene.add(o);

  const libre = (x, z, r = 1) => !colliders.some((b) => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.min.y < N0 + 1.6 && b.max.y > N0 + 0.2);
  // apparitions : 8 par camp, ouest contre est (≈ 200 m)
  const apparitions = [];
  for (const [sx, base] of [[-1, FERME.cx - FERME.demiX + 8], [1, FERME.cx + FERME.demiX - 8]]) {
    let n = 0;
    for (let j = 0; j < 30 && n < 8; j++) for (let i = 0; i < 2 && n < 8; i++) {
      const x = base + (sx < 0 ? 1 : -1) * i * 3.5, z = cz - 40 + j * 3.4;
      if (!libre(x, z)) continue;
      apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const pointsButin = loot.filter((p) => libre(p.x, p.z, 0.3)).map((p) => ({ x: Math.round(p.x * 10) / 10, y: p.y, z: Math.round(p.z * 10) / 10, zone: p.zone }));
  return { apparitions, zonesButin, pointsButin };
}
