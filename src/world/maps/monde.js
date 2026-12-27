// LA grande carte unique (Claude B) : île d'environ 1 km, terrain VIERGE : collines, forêt naturelle, plages. Rien d'autre pour l'instant :
// les secteurs (conteneurs, village, villes...) seront ajoutés un par un. La zone industrielle déjà faite est gardée à part (monde-conteneurs-sauvegarde.js, livrée dans le ZIP).
//  - Battle Royale : toute la carte.   - Classique : UN secteur (carte.secteurs) ; pour l'instant une clairière plate au centre.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { creerAmbiance, aleatoire, lisse, chargerTexture, solide, semerArbres } from './outils.js';

const H = 500;                     // demi-taille jouable (carte de 1 km)
export const info = { id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'] };

function bruit(x, z) { return Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) * 0.5 + Math.sin((x + z) * 0.047) * 0.5 + Math.sin(x * 0.31) * Math.sin(z * 0.27) * 0.25; }
const dist = (x, z) => Math.sqrt(Math.sqrt(x ** 4 + z ** 4));    // forme arrondie de l'île

// collines : [x, z, rayon, hauteur] — tirées une fois pour toutes (graine fixe), à l'écart de la clairière centrale
const COLLINES = (() => {
  const r = aleatoire(31415), l = [];
  while (l.length < 22) {
    const x = (r() * 2 - 1) * 400, z = (r() * 2 - 1) * 400;
    if (Math.hypot(x, z) < 110 || dist(x, z) > 400) continue;
    l.push([x, z, 80 + r() * 80, 6 + r() * 9]);
  }
  return l;
})();
export function hauteur(x, z) {
  let h = 1.4 * bruit(x * 0.35, z * 0.35) + 0.45 * bruit(x * 1.7 + 40, z * 1.7 - 11);                 // ondulations douces
  for (const [cx, cz, r, ht] of COLLINES) { const s = r / 2.2, d2 = (x - cx) ** 2 + (z - cz) ** 2; h += ht * Math.exp(-d2 / (2 * s * s)); }
  const d = dist(x, z);
  h = h * lisse(50, 130, Math.hypot(x, z)) + 0.4 * (1 - lisse(50, 130, Math.hypot(x, z)));              // clairière centrale presque plate
  h = h * (1 - 0.8 * lisse(H - 130, H - 40, d)) + 0.5;                                                  // reliefs adoucis près de la côte
  h += -1.6 * lisse(H - 50, H - 8, d) - 6 * lisse(H - 8, H + 30, d);                                    // plage puis mer
  return h;
}

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(777);
  ctx.definirTerrain(hauteur);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 90, brumeFin: 260 });

  // --- terrain : maillage de 6 m, couleurs par sommet (sable, herbe variée, roche sur les pentes) ---
  {
    const L = H + 60, N = Math.round(2 * L / 6), g = new THREE.PlaneGeometry(L * 2, L * 2, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hauteur(x, z); pos.setY(i, h); uv.setXY(i, x / 9, z / 9);
      const pente = Math.hypot(hauteur(x + 3, z) - h, hauteur(x, z + 3) - h) / 3;
      const n1 = bruit(x * 0.7 + 9, z * 0.7), n2 = bruit(x * 0.13, z * 0.13 + 50);
      let r = 0.38 + 0.08 * n1, gr = 0.58 + 0.08 * n1 + 0.05 * n2, b = 0.22 + 0.04 * n1;                   // herbe
      if (n2 > 0.3) { r += 0.18 * (n2 - 0.3); gr += 0.03 * (n2 - 0.3); }                                    // herbe sèche par plaques
      const haut = lisse(14, 26, h); r += (0.5 - r) * haut * 0.35; gr += (0.55 - gr) * haut * 0.3;          // sommets un peu plus pâles
      const sable = lisse(0.2, -0.3, h); r += (0.86 - r) * sable; gr += (0.78 - gr) * sable; b += (0.56 - b) * sable;
      const fond = lisse(-0.7, -1.6, h); r += (0.5 - r) * fond; gr += (0.48 - gr) * fond; b += (0.38 - b) * fond;
      const roche = lisse(0.38, 0.6, pente); r += (0.52 - r) * roche; gr += (0.5 - gr) * roche; b += (0.45 - b) * roche;
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('terrain_detail.jpg', { miroir: false }) })); sol.receiveShadow = true; scene.add(sol);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = -0.6; scene.add(eau);
    const B = H + 50;
    for (const [x0, z0, x1, z1] of [[-B, -B, B, -B + 1], [-B, B - 1, B, B], [-B, -B, -B + 1, B], [B - 1, -B, B, B]]) solide(ctx, x0, z0, x1, z1, -12, 60);   // barrière invisible au large
  }

  // --- forêt naturelle : des massifs denses, des clairières, jamais sur la plage, très peu sur les pentes raides ---
  const arbres = [];
  const dens = (x, z) => 0.5 + 0.5 * bruit(x * 0.02 + 5, z * 0.02 - 8) + 0.25 * bruit(x * 0.06, z * 0.06);
  for (let essais = 0; arbres.length < 900 && essais < 30000; essais++) {
    const x = (rand() * 2 - 1) * (H - 30), z = (rand() * 2 - 1) * (H - 30), h = hauteur(x, z);
    if (h < 0.7 || Math.hypot(x, z) < 60) continue;
    if (rand() > dens(x, z) ** 2) continue;                                                              // massifs et clairières
    if (Math.hypot(hauteur(x + 2, z) - h, hauteur(x, z + 2) - h) / 2 > 0.7) continue;                    // pas sur les falaises
    if (arbres.some(([ax, az]) => (ax - x) ** 2 + (az - z) ** 2 < 9)) continue;                          // 3 m d'écart minimum
    arbres.push([x, z]);
  }
  semerArbres(ctx, arbres, { rand, sol: hauteur, hauteurMin: 5, hauteurMax: 11 });

  // --- apparitions (classique) : 8 par camp, face à face dans la clairière centrale, 70 m d'écart ---
  const spawnPoints = [], apparitions = [];
  for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const x = sx * (35 - i * 3.5), z = -7 + j * 4.6;
    spawnPoints.push(new THREE.Vector3(x, hauteur(x, z), z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 });
  }
  const pointsButin = [], zonesButin = [{ x: 0, z: 0, rayon: 20, nom: 'Clairière' }];
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2, x = Math.cos(a) * 12, z = Math.sin(a) * 12; pointsButin.push({ x: Math.round(x * 10) / 10, y: Math.round(hauteur(x, z) * 10) / 10, z: Math.round(z * 10) / 10, zone: 'Clairière' }); }

  const avion = createAvion(jeuCarte, H);
  const largages = createLargages(jeuCarte, avion, colliders, ctx.collision);
  const secteurs = [{ id: 'clairiere', nom: 'Clairière', modes: ['classique'], limites: { minX: -70, maxX: 70, minZ: -70, maxZ: 70 }, apparitions }];
  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'],
      apparitions, secteurs, zonesButin, pointsButin, zonePrincipale: { x: 0, z: 0, rayon: 40 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: 0, z: 0, rayon: 0 }, riviere: [],
    },
    update(dt) { ambiance.update(dt); avion.update(dt); largages.update(dt); },
  };
}
