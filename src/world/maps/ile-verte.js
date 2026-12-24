// Carte 1 : l'Île Verte (Claude B). Terrain vierge de 380 x 380 m : prairies, collines douces (12 m au plus), un lac, un sentier de terre,
// 6 zones à butin (Ferme, Colline, Lac, Bois, Ruines, Port). Battle Royale : avion + largages comme sur la Grande Île.
// Budget visé (voir PLAN_MAPS.md) : environ 60 000 triangles, aucune ombre par défaut, brume à 90-260 m.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { creerAmbiance, aleatoire, lisse, chargerTexture, materiauTexture, matCouleur, solide, plancher, escalier, batiment } from './outils.js';

export const info = { id: 'ile-verte', nom: 'Île Verte', demiTaille: 190, modes: ['battle-royale'] };
const L = 190;
const NIVEAU_MER = -0.6; // le lac et la mer sont un seul plan d'eau à cette hauteur : le lac est simplement un creux du terrain

// ---------- le terrain : une fonction hauteur(x, z) ----------
const COLLINES = [[50, -80, 60, 12], [-95, -30, 48, 7], [95, 85, 46, 8], [-40, 118, 40, 5], [10, -150, 42, 4]]; // x, z, rayon, hauteur
const LAC = { x: -10, z: 10, r: 28 };
const PLATEAUX = [ // zones aplanies pour les bâtiments : x, z, rayon
  [-122, 84, 26], [115, -12, 20], [150, 72, 17], [-100, -115, 12], [-24, 40, 7],
];
const SENTIER = [
  [-120, 85], [-78, 62], [-36, 54], [6, 52], [40, 28], [58, -8], [54, -48], [50, -72],       // Ferme -> Lac (rive sud) -> Colline
  [58, -8], [88, -10], [115, -12], [126, 30], [150, 72],                                        // -> Ruines -> Port
  [58, -8], [30, -24], [-10, -34], [-45, -22], [-72, -62], [-100, -115],                        // -> Bois
];
function bruit(x, z) { return Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) * 0.5 + Math.sin((x + z) * 0.047) * 0.5 + Math.sin(x * 0.31) * Math.sin(z * 0.27) * 0.25; }
function brut(x, z) {
  let h = 0.5 * bruit(x, z) + 0.35 * bruit(x * 2.3 + 40, z * 2.3 - 11);
  for (const [cx, cz, r, ht] of COLLINES) { const s = r / 2.4, d2 = (x - cx) ** 2 + (z - cz) ** 2; h += ht * Math.exp(-d2 / (2 * s * s)); }
  const e = Math.max(Math.abs(x), Math.abs(z));                   // côtes : le terrain descend vers la mer sur les 30 derniers mètres
  h += -5.5 * lisse(158, L, e) - 0.5 * lisse(150, 165, e);
  const dl = Math.hypot(x - LAC.x, z - LAC.z);                    // creux du lac
  h = h * lisse(LAC.r - 2, LAC.r + 16, dl) + (-1.5) * (1 - lisse(LAC.r - 6, LAC.r + 4, dl)) * (1 - lisse(LAC.r - 2, LAC.r + 16, dl)) + 0.3 * (1 - lisse(LAC.r - 2, LAC.r + 16, dl)) * lisse(LAC.r - 6, LAC.r + 4, dl);
  return h;
}
const PLATEAUX_H = PLATEAUX.map(([x, z]) => Math.max(0.5, brut(x, z)));
export function hauteur(x, z) {
  let h = brut(x, z);
  PLATEAUX.forEach(([px, pz, r], i) => { const w = 1 - lisse(r, r + 14, Math.hypot(x - px, z - pz)); if (w > 0) h = h * (1 - w) + PLATEAUX_H[i] * w; });
  return h;
}
function distanceSentier(x, z) {
  let m = 1e9;
  for (let i = 0; i < SENTIER.length - 1; i++) {
    const [ax, az] = SENTIER[i], [bx, bz] = SENTIER[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 > 1500 * 1500) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    m = Math.min(m, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return m;
}

export const ZONES = [
  { nom: 'Ferme', x: -122, z: 84, rayon: 30 },
  { nom: 'Colline', x: 50, z: -80, rayon: 30 },
  { nom: 'Lac', x: -10, z: 10, rayon: 46 },
  { nom: 'Bois', x: -100, z: -115, rayon: 44 },
  { nom: 'Ruines', x: 115, z: -12, rayon: 28 },
  { nom: 'Port', x: 150, z: 72, rayon: 26 },
];

export function construire(ctx) {
  const { scene, jeuCarte, colliders, collision } = ctx;
  const rand = aleatoire(20241224);
  ctx.definirTerrain(hauteur);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 90, brumeFin: 260 });

  // --- terrain (96 x 96 cases, couleurs par sommet : sable, herbe variée, terre du sentier, roche sur les pentes) ---
  {
    const N = 96, g = new THREE.PlaneGeometry(L * 2, L * 2, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hauteur(x, z);
      pos.setY(i, h); uv.setXY(i, x / 9, z / 9);
      const pente = Math.hypot(hauteur(x + 2, z) - h, hauteur(x, z + 2) - h) / 2;
      const n1 = bruit(x * 0.7 + 9, z * 0.7), n2 = bruit(x * 0.23, z * 0.23 + 50);
      let r = 0.38 + 0.1 * n1, gr = 0.56 + 0.1 * n1 + 0.05 * n2, b = 0.2 + 0.04 * n1;    // herbe
      if (n2 > 0.35) { r += 0.2 * (n2 - 0.35); gr += 0.04 * (n2 - 0.35); }                   // herbe sèche par plaques
      const sable = 1 - lisse(0.15, 0.9, h);                                                 // plage
      r += (0.85 - r) * sable; gr += (0.77 - gr) * sable; b += (0.55 - b) * sable;
      const fond = 1 - lisse(-1.1, -0.5, h);                                                 // fond du lac et de la mer
      r += (0.5 - r) * fond; gr += (0.48 - gr) * fond; b += (0.36 - b) * fond;
      const roche = lisse(0.3, 0.55, pente); r += (0.52 - r) * roche; gr += (0.5 - gr) * roche; b += (0.45 - b) * roche;
      const dp = distanceSentier(x, z), sentier = 1 - lisse(1.3, 2.6, dp);                  // sentier de terre
      r += (0.56 - r) * sentier; gr += (0.43 - gr) * sentier; b += (0.29 - b) * sentier;
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const detail = chargerTexture('terrain_detail.jpg', { miroir: false });
    const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: detail }));
    sol.receiveShadow = true; scene.add(sol);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = NIVEAU_MER; scene.add(eau);
  }
  const libre = (x, z, r = 1.5) => { // pas dans l'eau, pas dans un obstacle
    if (hauteur(x, z) < 0.1) return false;
    return !colliders.some((b) => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.max.y > hauteur(x, z) + 0.4);
  };
  const sol = (x, z) => hauteur(x, z);

  // --- petits constructeurs communs ---
  const boite = (x, z, w, h, d, couleur, { y = sol(x, z), rot = 0, matSpecial = null, plein = true } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matSpecial ?? matCouleur(couleur)); m.position.set(x, y + h / 2, z); m.rotation.y = rot; scene.add(m);
    if (plein) { const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)); const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2; solide(ctx, x - hw, z - hd, x + hw, z + hd, y, y + h); }
    return m;
  };
  const clotureBois = (x0, z0, x1, z1) => { // piquets et deux lisses
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.5)), ang = Math.atan2(z1 - z0, x1 - x0);
    const mb = materiauTexture('bois_planches.jpg', 0xffffff, 1, 1, 1);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), mb); p.position.set(x, sol(x, z) + 0.6, z); scene.add(p); }
    const long = Math.hypot(x1 - x0, z1 - z0);
    for (const hh of [0.5, 0.95]) { const r = new THREE.Mesh(new THREE.BoxGeometry(long, 0.08, 0.06), mb); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; r.position.set(mx, sol(mx, mz) + hh, mz); r.rotation.y = -ang; scene.add(r); }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang));
    solide(ctx, mx - (long * c) / 2 - 0.1, mz - (long * s) / 2 - 0.1, mx + (long * c) / 2 + 0.1, mz + (long * s) / 2 + 0.1, sol(mx, mz), sol(mx, mz) + 1.1);
  };

  // =============== FERME (-122, 84) ===============
  {
    const fy = PLATEAUX_H[0];
    batiment(ctx, { x: -128, z: 78, y: fy, W: 14, D: 10, H: 4.5, rot: 0, porte: { l: 3.6, h: 3.4, dec: 0 }, mur: { texture: 'bois_planches.jpg', couleur: 0xb08868, metres: 3 }, toit: { type: 'pignon', h: 3, couleur: 0x7a3f33 }, sol: 0x8a7550 });   // grange
    batiment(ctx, { x: -108, z: 94, y: fy, W: 8, D: 6.5, H: 3, rot: 270, porte: { l: 1.1, h: 2.2, dec: 0 }, mur: { couleur: 0xd8cbb0 }, toit: { type: 'pignon', h: 2.2, couleur: 0x9a4a38 } });                        // maison
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 10, 14), matCouleur(0xb8bcc0)); silo.position.set(-140, fy + 5, 92); scene.add(silo);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), matCouleur(0x8c9096)); dome.position.set(-140, fy + 10, 92); scene.add(dome);
    solide(ctx, -142.4, 89.6, -137.6, 94.4, fy, fy + 10);
    clotureBois(-146, 64, -110, 64); clotureBois(-146, 64, -146, 74); clotureBois(-110, 64, -110, 70);       // enclos devant la grange (ouvert au sud)
    const foin = materiauTexture('foin.jpg', 0xffffff, 1, 1, 1);
    for (let i = 0; i < 14; i++) {                                                                              // bottes de foin dans les champs
      const x = -150 + rand() * 62, z = 100 + rand() * 30, h = sol(x, z);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 14), foin); b.rotation.z = Math.PI / 2; b.rotation.y = rand() * 3; b.position.set(x, h + 0.9, z); scene.add(b);
      solide(ctx, x - 1, z - 1, x + 1, z + 1, h, h + 1.8);
    }
    for (let i = 0; i < 5; i++) { const x = -100 + i * 2.3, z = 70; boite(x, z, 1.4, 1.1, 1.4, 0x8a6a40); }          // caisses devant la maison
  }

  // =============== COLLINE (50, -80) : tour de guet en bois au sommet ===============
  {
    const ty = hauteur(50, -80), bois = materiauTexture('bois_planches.jpg', 0xffffff, 1, 1, 1);
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.4, 0.35), bois); p.position.set(50 + dx, ty + 3.2, -80 + dz); scene.add(p); }
    const plat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.2), bois); plat.position.set(50, ty + 6, -80); scene.add(plat);
    plancher(ctx, 47.9, -82.1, 52.1, -77.9, ty + 6.1);
    for (const [px, pz, w, d] of [[50, -82, 4.2, 0.1], [50, -78, 4.2, 0.1], [48, -80, 0.1, 4.2], [52, -80, 0.1, 4.2]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), bois); r.position.set(px, ty + 6.7, pz); scene.add(r); }
    const toit = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), matCouleur(0x7a3f33)); toit.position.set(50, ty + 9.4, -80); toit.rotation.y = Math.PI / 4; scene.add(toit);
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), bois); p.position.set(50 + dx, ty + 7.5, -80 + dz); scene.add(p); }
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) solide(ctx, 50 + dx - 0.2, -80 + dz - 0.2, 50 + dx + 0.2, -80 + dz + 0.2, ty, ty + 6.4);
    const g0 = hauteur(52.7, -86.5);                                                                   // le bas de l'escalier suit la pente de la colline
    escalier(ctx, 52.7, -86, 0, 1, 12, (ty + 6 - g0) / 12, 0.5, 1.2, g0, 0x8a6a40);   // escalier le long de la tour : sa dernière marche touche le bord de la plateforme
    boite(47, -76, 3.2, 2.2, 2.4, 0x6a7a55, {});                       // petite cabane de berger à côté
  }

  // =============== LAC (-10, 10) : ponton et deux cabanes ===============
  {
    const bois = materiauTexture('bois_planches.jpg', 0xffffff, 3, 14, 3);
    const pont = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 16), bois); pont.position.set(-10, 0.35, 28 + 4); scene.add(pont);   // du bord sud vers l'eau
    plancher(ctx, -11.1, 24, -8.9, 40, 0.45);
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.16), bois); p.position.set(-10 + sx * 1.0, -0.2, 26 + i * 2.8); scene.add(p); }
    const px = 28, pz = 22;
    batiment(ctx, { x: px, z: pz, y: Math.max(0.6, sol(px, pz)), W: 5, D: 4.5, H: 2.6, rot: 90, porte: { l: 1.0, h: 2.1 }, mur: { texture: 'bois_planches.jpg', couleur: 0xa88866, metres: 2.5 }, toit: { type: 'pignon', h: 1.4, couleur: 0x4f5a46 } });
    batiment(ctx, { x: -42, z: 44, y: Math.max(0.6, sol(-42, 44)), W: 4.5, D: 4, H: 2.5, rot: 180, porte: { l: 1.0, h: 2.1 }, mur: { texture: 'bois_planches.jpg', couleur: 0xa88866, metres: 2.5 }, toit: { type: 'pignon', h: 1.3, couleur: 0x6a4a3a } });
  }

  // =============== RUINES (115, -12) : murs fissurés, arche, maison en ruine ===============
  {
    const ry = PLATEAUX_H[1], mf = (w, h) => materiauTexture(Math.random() < 0.5 ? 'mur_fissure1.jpg' : 'mur_fissure2.jpg', 0xffffff, w, h, 5, { side: THREE.DoubleSide });
    const morceau = (x, z, long, haut, rot) => { // un pan de mur cassé (la hauteur varie)
      const m = new THREE.Mesh(new THREE.BoxGeometry(long, haut, 0.5), mf(long, haut)); m.position.set(x, ry + haut / 2, z); m.rotation.y = rot; scene.add(m);
      const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)), hw = (long * c + 0.5 * s) / 2, hd = (long * s + 0.5 * c) / 2;
      solide(ctx, x - hw, z - hd, x + hw, z + hd, ry, ry + haut);
    };
    morceau(100, -24, 7, 3.4, 0); morceau(106, -24, 4, 1.6, 0); morceau(122, -26, 8, 4.2, 0.2); morceau(132, -12, 9, 2.6, Math.PI / 2); morceau(128, 2, 7, 3.8, 0.1);
    morceau(98, -8, 6, 2.2, Math.PI / 2); morceau(108, 6, 10, 3.0, 0); morceau(114, -4, 3, 1.2, 0.5); morceau(118, -14, 3.5, 1.0, 1.2);
    for (const cx of [110, 116]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 5.2, 10), mf(2, 5)); c.position.set(cx, ry + 2.6, -12); scene.add(c); solide(ctx, cx - 0.7, -12.7, cx + 0.7, -11.3, ry, ry + 5.2); }
    const lin = new THREE.Mesh(new THREE.BoxGeometry(8, 0.8, 1.2), mf(8, 1)); lin.position.set(113, ry + 5.6, -12); scene.add(lin); solide(ctx, 109, -12.6, 117, -11.4, ry + 5.2, ry + 6.0);
    batiment(ctx, { x: 124, z: 12, y: ry, W: 8, D: 6, H: 3.2, rot: 90, porte: { l: 1.3, h: 2.2 }, mur: { texture: 'mur_fissure2.jpg', couleur: 0xffffff, metres: 5 }, toit: { type: null } });
    for (let i = 0; i < 14; i++) { const x = 100 + rand() * 32, z = -24 + rand() * 40; if (!libre(x, z, 1.2)) continue; boite(x, z, 0.6 + rand() * 1.2, 0.4 + rand() * 0.8, 0.6 + rand() * 1.2, 0x8a8478, { rot: rand() * 3 }); }   // gravats
  }

  // =============== PORT (150, 72) : quai, entrepôt, conteneurs ===============
  {
    const py = PLATEAUX_H[2], bois = materiauTexture('bois_planches.jpg', 0xffffff, 6, 40, 3);
    const quai = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 6), bois); quai.position.set(174, 0.5, 72); scene.add(quai); plancher(ctx, 157, 69, 191, 75, 0.65);
    for (let i = 0; i < 10; i++) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), bois); p.position.set(159 + i * 3.4, -0.8, 72 + sz * 2.8); scene.add(p); }
    batiment(ctx, { x: 138, z: 58, y: py, W: 16, D: 10, H: 5, rot: 90, porte: { l: 4, h: 3.8 }, mur: { couleur: 0x7e8a92 }, toit: { type: 'pignon', h: 2.4, couleur: 0x6a727a }, sol: 0x777770 });
    const CONT = [0xa83a2e, 0x2f5a8a, 0x3a7a4a, 0xc08a2a, 0x7a3a6a, 0x777b80];
    let k = 0;
    for (const [cx, cz, niv] of [[146, 84, 1], [146, 87.5, 2], [150, 84, 2], [150, 87.5, 1], [154, 84, 1], [154, 87.5, 1], [158, 84, 2], [146, 91, 1]]) {
      for (let n = 0; n < niv; n++) boite(cx, cz, 6, 2.6, 2.4, CONT[k++ % CONT.length], { y: py + n * 2.6, plein: n === niv - 1 });
      plancher(ctx, cx - 3, cz - 1.2, cx + 3, cz + 1.2, py + niv * 2.6);
    }
    escalier(ctx, 142.5, 83, 0, 1, 6, 0.43, 0.7, 1.4, py, 0x4a4e52);
    for (let i = 0; i < 7; i++) boite(128 + rand() * 12, 72 + rand() * 6, 1.2, 1.1, 1.2, 0x8a6a3a, {});
  }

  // =============== BOIS (-100, -115) : forêt dense et camp ===============
  // ---------- arbres et rochers (instanciés : un seul modèle répété) ----------
  const arbres = [];
  const ajouterArbre = (x, z) => arbres.push([x, z, 0.8 + rand() * 0.5]);
  for (let i = 0; i < 230; i++) { // forêt
    const a = rand() * 6.283, r = Math.sqrt(rand()) * 46, x = -100 + Math.cos(a) * r, z = -115 + Math.sin(a) * r;
    if (Math.abs(x) < L - 10 && Math.abs(z) < L - 10 && hauteur(x, z) > 0.4 && distanceSentier(x, z) > 3 && Math.hypot(x + 100, z + 115) > 7) ajouterArbre(x, z);
  }
  for (let i = 0; i < 150; i++) { // arbres isolés dans les prairies
    const x = (rand() * 2 - 1) * 168, z = (rand() * 2 - 1) * 168;
    if (hauteur(x, z) < 0.5 || distanceSentier(x, z) < 3.5) continue;
    if (ZONES.some((zn) => zn.nom !== 'Bois' && Math.hypot(x - zn.x, z - zn.z) < zn.rayon * 0.8)) continue;
    if (Math.hypot(x - LAC.x, z - LAC.z) < LAC.r + 6) continue;
    ajouterArbre(x, z);
  }
  const NOMS_ARBRES = ['couronne_1', 'couronne_2', 'couronne_a_clair', 'couronne_a_sombre', 'couronne_b_clair', 'couronne_b_sombre', 'couronne_a_automne', 'couronne_rose'];
  {
    const o = new THREE.Object3D(), troncs = [];
    const parVariante = NOMS_ARBRES.map(() => []);
    arbres.forEach((a, i) => parVariante[i % NOMS_ARBRES.length].push(a));
    NOMS_ARBRES.forEach((nom, v) => {
      const liste = parVariante[v]; if (!liste.length) return;
      const tex = chargerTexture(nom + '.png', { miroir: false });
      const plan = new THREE.PlaneGeometry(1, 1); plan.translate(0, 0.5, 0);
      const croix = plan.clone(); croix.rotateY(Math.PI / 2);
      const fusion = mergeDeux(plan, croix);
      const mesh = new THREE.InstancedMesh(fusion, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
      liste.forEach(([x, z, s], i) => {
        const haut = s * (5 + rand() * 4.5), couronne = haut * 0.78, base = haut - couronne, h = hauteur(x, z);
        o.position.set(x, h + base, z); o.rotation.set(0, rand() * 3.14, 0); const larg = couronne * (0.75 + rand() * 0.25); o.scale.set(larg, couronne, larg); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        troncs.push([x, z, h, base + couronne * 0.35, 0.16 + haut * 0.018]);
        solide(ctx, x - 0.3, z - 0.3, x + 0.3, z + 0.3, h, h + haut * 0.8);
      });
      mesh.frustumCulled = false; scene.add(mesh);
    });
    const tronc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1, 1, 7), matCouleur(0x5b4129), troncs.length);
    troncs.forEach(([x, z, h, hh, r], i) => { o.position.set(x, h + hh / 2, z); o.rotation.set(0, 0, 0); o.scale.set(r, hh, r); o.updateMatrix(); tronc.setMatrixAt(i, o.matrix); });
    tronc.frustumCulled = false; scene.add(tronc);
  }
  { // rochers : images découpées en plans croisés (comme sur la Grande Île)
    const ROCHES = ['roche_photo.png', 'roche_dalle.png', 'roche_styl0.png', 'roche_styl1.png'], pos = [];
    for (let i = 0; i < 46; i++) {
      const x = (rand() * 2 - 1) * 170, z = (rand() * 2 - 1) * 170, h = hauteur(x, z);
      if (h < 0.5 || distanceSentier(x, z) < 4 || !libre(x, z, 2) || Math.hypot(x - LAC.x, z - LAC.z) < LAC.r + 4) continue;
      if (ZONES.some((zn) => (zn.nom === 'Ferme' || zn.nom === 'Port') && Math.hypot(x - zn.x, z - zn.z) < zn.rayon)) continue;
      pos.push({ x, z, h, t: i % ROCHES.length, haut: 1.5 + rand() * 3.5, yaw: rand() * 3 });
    }
    ROCHES.forEach((nom, t) => {
      const liste = pos.filter((p) => p.t === t); if (!liste.length) return;
      const plan = new THREE.PlaneGeometry(1.2, 1); plan.translate(0, 0.5, 0); const croix = plan.clone(); croix.rotateY(Math.PI / 2);
      const mesh = new THREE.InstancedMesh(mergeDeux(plan, croix), new THREE.MeshLambertMaterial({ map: chargerTexture(nom, { miroir: false }), alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
      const o = new THREE.Object3D();
      liste.forEach((p, i) => { o.position.set(p.x, p.h - 0.1, p.z); o.rotation.set(0, p.yaw, 0); o.scale.set(p.haut, p.haut, p.haut); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); const r = p.haut * 0.45; solide(ctx, p.x - r, p.z - r, p.x + r, p.z + r, p.h, p.h + p.haut * 0.8); });
      mesh.frustumCulled = false; scene.add(mesh);
    });
  }
  { // camp du bois : 3 tentes, foyer, troncs
    const cy = PLATEAUX_H[3];
    for (const [dx, dz, c] of [[-6, -3, 0x6a7a4a], [5, -5, 0x8a7a4a], [1, 7, 0x5a6a7a]]) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 4), matCouleur(c)); t.position.set(-100 + dx, cy + 1.1, -115 + dz); t.rotation.y = rand() * 3; scene.add(t);
      solide(ctx, -100 + dx - 1.4, -115 + dz - 1.4, -100 + dx + 1.4, -115 + dz + 1.4, cy, cy + 1.6);
    }
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.3, 8), matCouleur(0x3a3a38)); f.position.set(-100, cy + 0.15, -115); scene.add(f);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.4, 8), matCouleur(0x6a4a30)); tr.rotation.z = Math.PI / 2; tr.rotation.y = a; tr.position.set(-100 + Math.cos(a) * 2.2, cy + 0.3, -115 - Math.sin(a) * 2.2); scene.add(tr); }
  }

  // --- points de butin : 6 par zone, sur un sol libre (C y place les objets) ---
  const pointsButin = [];
  for (const zn of ZONES) {
    let n = 0, essais = 0;
    while (n < 6 && essais++ < 400) {
      const a = rand() * 6.283, r = 6 + Math.sqrt(rand()) * (zn.rayon - 6), x = zn.x + Math.cos(a) * r, z = zn.z + Math.sin(a) * r;
      if (!libre(x, z, 1.6) || hauteur(x, z) < 0.3) continue;
      if (pointsButin.some((p) => p.zone === zn.nom && Math.hypot(p.x - x, p.z - z) < 7)) continue;
      pointsButin.push({ x: Math.round(x * 10) / 10, y: Math.round(hauteur(x, z) * 100) / 100, z: Math.round(z * 10) / 10, zone: zn.nom }); n++;
    }
  }

  // --- points d'apparition : le premier (le joueur) à la ferme, les autres répartis sur un sol libre ---
  const spawnPoints = [];
  const poser = (x, z) => spawnPoints.push(new THREE.Vector3(x, hauteur(x, z), z));
  poser(-118, 66);
  for (let i = 0, essais = 0; i < 40 && essais < 3000; essais++) {
    const x = (rand() * 2 - 1) * 165, z = (rand() * 2 - 1) * 165;
    if (hauteur(x, z) < 0.5 || !libre(x, z, 2) || spawnPoints.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) continue;
    poser(x, z); i++;
  }

  // --- avion et largages (Battle Royale) : le terrain a des collines, les caisses atterrissent sur le sol ---
  const avion = createAvion(jeuCarte, L);
  const largages = createLargages(jeuCarte, avion, colliders, collision, hauteur);

  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'ile-verte', nom: 'Île Verte', demiTaille: L, modes: ['battle-royale'],
      apparitions: spawnPoints.map((p) => ({ x: p.x, z: p.z, equipe: 0 })),
      zonesButin: ZONES.map((z) => ({ ...z })),
      pointsButin,
      zonePrincipale: { x: 0, z: 0, rayon: 80 },
      zones: ZONES.map((z) => ({ nom: z.nom, x: z.x, z: z.z })),      // pour la carte de A (touche M)
      lac: { x: LAC.x, z: LAC.z, rayon: LAC.r },
      riviere: null,
      sentier: SENTIER.map(([x, z]) => ({ x, z })),
    },
    update(dt) { ambiance.update(dt); avion.update(dt); largages.update(dt); },
  };
}

// Assemble deux géométries identiques en une (pour les plans croisés des arbres), sans dépendance externe.
function mergeDeux(a, b) {
  const g = new THREE.BufferGeometry();
  const pa = a.attributes.position.array, pb = b.attributes.position.array, ua = a.attributes.uv.array, ub = b.attributes.uv.array;
  const pos = new Float32Array(pa.length + pb.length); pos.set(pa); pos.set(pb, pa.length);
  const uv = new Float32Array(ua.length + ub.length); uv.set(ua); uv.set(ub, ua.length);
  const n = a.attributes.position.count, ia = a.index.array, ib = b.index.array, idx = [];
  for (const i of ia) idx.push(i); for (const i of ib) idx.push(i + n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
