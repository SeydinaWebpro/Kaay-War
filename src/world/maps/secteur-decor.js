// Décors de l'image de référence (Claude B) : pontons du lac, cascade, tour radio du nord-ouest, camp de la forêt.
// Tout est fait de boîtes (peu de collisions). Chaque fonction est indépendante : si une position ne convient pas, on change ses nombres ici seulement.
import * as THREE from 'three';
import { solide, plancher, batiment, MaillageBoites } from './outils.js';

const mat = (o) => new THREE.MeshLambertMaterial(o);

export function construireDecor(ctx, rand, { hauteur, camp }) {
  const { scene } = ctx;
  const loot = [], zonesButin = [];
  const bois = new MaillageBoites(2), metal = new MaillageBoites(3), pierre = new MaillageBoites(4);

  // ---- pontons du lac : planches à 0,3 m (au-dessus de l'eau à -0,6) qui relient la rive aux îles ----
  const ponton = (x0, z0, x1, z1, axe) => {                              // rectangle du plancher ; axe : 'x' ou 'z' = sens de la longueur
    bois.ajouter(x0, 0.18, z0, x1, 0.3, z1, 0x7a5c3a);
    plancher(ctx, x0, z0, x1, z1, 0.3);
    const n = Math.floor(((axe === 'z' ? z1 - z0 : x1 - x0)) / 3) + 1;
    for (let k = 0; k < n; k++) for (const s of [0, 1]) {
      const px = axe === 'z' ? (s ? x1 - 0.2 : x0 + 0.05) : x0 + 0.2 + k * 3, pz = axe === 'z' ? z0 + 0.2 + k * 3 : (s ? z1 - 0.2 : z0 + 0.05);
      bois.ajouter(px - 0.08, -1.7, pz - 0.08, px + 0.08, 0.9, pz + 0.08, 0x5a4229);                   // poteaux (déco)
    }
  };
  ponton(-190.6, 67, -187.4, 89, 'z');                                    // île du nord-est du lac
  ponton(-176.5, 191.4, -163.5, 194.6, 'x');                              // grande île du sud
  // une cabane de pêcheur sur la grande île, un bidon et des caisses
  batiment(ctx, { x: -214, y: hauteur(-214, 190), z: 190, W: 6, D: 5, H: 2.8, rot: 0, porte: { l: 1.2, h: 2.2, dec: 0 }, mur: { couleur: 0x8a6a48 }, toit: { type: 'pignon', h: 1.6, couleur: 0x4a3a2a }, sol: 0x6a5a46, fenetres: true });
  zonesButin.push({ x: -200, z: 150, rayon: 60, nom: 'Lac : îles' });
  loot.push({ x: -214, z: 190, y: hauteur(-214, 190) + 0.05, zone: 'Lac : îles' }, { x: -189, z: 100, y: hauteur(-189, 100) + 0.05, zone: 'Lac : îles' }, { x: -170, z: 193, y: 0.35, zone: 'Lac : îles' });

  // ---- cascade : falaise de roche au nord du lac et nappe d'eau claire qui tombe dedans ----
  {
    const x = -247, z = 30, h0 = hauteur(x, z);
    pierre.ajouter(x - 9, h0 - 1, z - 6, x + 9, h0 + 5, z + 1, 0x7b7f82); pierre.ajouter(x - 6, h0 + 5, z - 5, x + 6, h0 + 8, z, 0x8a8e90); pierre.ajouter(x - 13, h0 - 1, z - 4, x - 9, h0 + 3, z + 2, 0x6f7376); pierre.ajouter(x + 9, h0 - 1, z - 4, x + 13, h0 + 2.5, z + 2, 0x6f7376);
    solide(ctx, x - 13, z - 6, x + 13, z + 1, h0 - 1, h0 + 8);
    const nappe = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 8.5), new THREE.MeshBasicMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
    nappe.position.set(x, h0 + 3.8, z + 1.08); scene.add(nappe);
    const ecume = new THREE.Mesh(new THREE.CircleGeometry(4, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    ecume.rotation.x = -Math.PI / 2; ecume.position.set(x, -0.55, z + 3.5); scene.add(ecume);
  }

  // ---- tour radio (nord-ouest) : pylône de 42 m en treillis, socle plein + cabane ----
  {
    const x = -232, z = -304, h0 = hauteur(x, z);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) metal.ajouter(x + sx * 2.4 - 0.15, h0, z + sz * 2.4 - 0.15, x + sx * 2.4 + 0.15, h0 + 42, z + sz * 2.4 + 0.15, 0xc8302a);
    for (let k = 1; k <= 7; k++) { const y = h0 + k * 5.6, r = 2.4 - k * 0.15; metal.ajouter(x - r, y, z - r - 0.05, x + r, y + 0.2, z - r + 0.05, 0xd9d9d9); metal.ajouter(x - r, y, z + r - 0.05, x + r, y + 0.2, z + r + 0.05, 0xd9d9d9); metal.ajouter(x - r - 0.05, y, z - r, x - r + 0.05, y + 0.2, z + r, 0xd9d9d9); metal.ajouter(x + r - 0.05, y, z - r, x + r + 0.05, y + 0.2, z + r, 0xd9d9d9); }
    solide(ctx, x - 2.7, z - 2.7, x + 2.7, z + 2.7, h0, h0 + 6);                    // on ne traverse pas le pied (le haut est décor)
    batiment(ctx, { x: x + 9, y: h0, z: z + 4, W: 5, D: 4, H: 2.8, rot: 0, porte: { l: 1.2, h: 2.2 }, mur: { couleur: 0xb9b5a8 }, toit: { type: 'plat', couleur: 0x6a6a66 }, sol: 0x6a6a66, fenetres: false });
    zonesButin.push({ x, z, rayon: 15, nom: 'Tour radio' });
    loot.push({ x: x + 9, z: z + 3, y: h0 + 0.05, zone: 'Tour radio' }, { x: x + 9, z: z + 5.5, y: h0 + 0.05, zone: 'Tour radio' });
  }

  // ---- camp de la forêt : 4 cabanes, tentes, feu de camp, troncs (autour du centre, en laissant libres les colonnes d'apparition) ----
  {
    const { cx, cz } = camp;
    for (const [dx, dz] of [[-48, -50], [-16, -54], [16, -54], [48, -50]]) {
      batiment(ctx, { x: cx + dx, y: 0.5, z: cz + dz, W: 7, D: 5.5, H: 2.8, rot: 0, porte: { l: 1.3, h: 2.2, dec: -1.5 }, mur: { couleur: 0x7a5a3a }, toit: { type: 'pignon', h: 1.8, couleur: 0x4a3a2a }, sol: 0x5a4a36, fenetres: true });
      loot.push({ x: cx + dx + 1.5, z: cz + dz, y: 0.55, zone: 'Camp' });
    }
    for (const [dx, dz] of [[-50, 48], [-20, 52], [20, 52], [50, 48]]) {              // tentes (prismes simples : boîtes en escalier)
      bois.ajouter(cx + dx - 2, 0.5, cz + dz - 1.6, cx + dx + 2, 1.3, cz + dz + 1.6, 0x6b7a4a); bois.ajouter(cx + dx - 1.4, 1.3, cz + dz - 1.2, cx + dx + 1.4, 1.9, cz + dz + 1.2, 0x6b7a4a);
      solide(ctx, cx + dx - 2, cz + dz - 1.6, cx + dx + 2, cz + dz + 1.6, 0.5, 1.9);
    }
    for (const [dx, dz, l] of [[-8, -30, 3], [9, -31, 2.4], [-9, 30, 2.6], [8, 29, 3]]) { bois.ajouter(cx + dx - l / 2, 0.5, cz + dz - 0.3, cx + dx + l / 2, 1.1, cz + dz + 0.3, 0x5a4229); solide(ctx, cx + dx - l / 2, cz + dz - 0.3, cx + dx + l / 2, cz + dz + 0.3, 0.5, 1.1); }
    const feu = new THREE.Mesh(new THREE.ConeGeometry ? new THREE.ConeGeometry(0.7, 1.4, 8) : new THREE.CylinderGeometry(0.05, 0.7, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0xff8a1f })); feu.position.set(cx, 1.2, cz); scene.add(feu);
    bois.ajouter(cx - 1, 0.5, cz - 1, cx + 1, 0.8, cz + 1, 0x3a2a1a);
  }

  for (const [m, c] of [[bois, { vertexColors: true }], [metal, { vertexColors: true }], [pierre, { vertexColors: true }]]) { const o = m.construire(mat(c)); if (o) scene.add(o); }
  return { zonesButin, pointsButin: loot.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, zone: p.zone })) };
}

// ---- port, côté mer (image : 3 jetées à conteneurs, grues jaunes, navires amarrés) ----
// Les jetées elles-mêmes sont faites par le terrain (monde.js : tout ce que l'image montre comme terre dans la zone du port est du béton plat à 0,6 m).
// Ici : piles de conteneurs sur les jetées, grues jaunes au bout de chaque jetée, navires dans l'eau (décor, sans collision).
export function construirePortEst(ctx, rand, { hauteur }) {
  const { scene } = ctx, N0 = 0.6, loot = [];
  const terre = (x, z, m = 0) => [[-m, -m], [m, -m], [-m, m], [m, m], [0, 0]].every(([dx, dz]) => { const h = hauteur(x + dx, z + dz); return h > 0.5 && h < 0.7; });
  const cont = new THREE.InstancedMesh(new THREE.BoxGeometry(2.44, 2.59, 6.06), mat({ color: 0xffffff }), 200), col = new THREE.Color(), o = new THREE.Object3D();
  const PAL = [0xb5412f, 0x2f5f8f, 0x3f7a4a, 0xc9a03a, 0x7a7a7a, 0xd9792a, 0x2a8a9a];
  let n = 0;
  for (let x = 347; x <= 440 && n < 190; x += 8.5) for (let z = -72; z <= 138 && n < 190; z += 8.5) {
    const along = rand() < 0.5, jx = (rand() - 0.5) * 1.5, jz = (rand() - 0.5) * 1.5, cx = x + jx, cz = z + jz;
    if (rand() < 0.35 || !terre(cx, cz, 4.2)) continue;
    const hauteurPile = 1 + Math.floor(rand() * 3), c = PAL[Math.floor(rand() * PAL.length)];
    for (let k = 0; k < hauteurPile && n < 200; k++) { o.position.set(cx, N0 + 1.3 + k * 2.59, cz); o.rotation.set(0, along ? Math.PI / 2 : 0, 0); o.updateMatrix(); cont.setMatrixAt(n, o.matrix); cont.setColorAt?.(n, col.set(PAL[(PAL.indexOf(c) + k) % PAL.length])); n++; }
    const w = along ? 3.1 : 1.3, d = along ? 1.3 : 3.1;
    solide(ctx, cx - w, cz - d, cx + w, cz + d, N0, N0 + hauteurPile * 2.59);
    if (rand() < 0.2) loot.push({ x: cx + (along ? 0 : 3.2), z: cz + (along ? 3.2 : 0), y: N0 + 0.05, zone: 'Port : jetées' });
  }
  cont.count = n; cont.castShadow = cont.receiveShadow = true; cont.frustumCulled = false; scene.add(cont);

  // grues jaunes : au bout de chaque jetée (on cherche le dernier point de terre en partant de la mer)
  const jaune = new MaillageBoites(3), bit = new MaillageBoites(3);
  for (const zj of [-46, 2, 28]) {
    let xe = null; for (let x = 445; x > 340; x -= 1) if (hauteur(x, zj) > 0.5) { xe = x; break; }
    if (xe === null) continue;
    const x = xe - 5;
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) jaune.ajouter(x + dx - 0.25, N0, zj + dz - 0.25, x + dx + 0.25, N0 + 14, zj + dz + 0.25, 0xe3b72a);
    jaune.ajouter(x - 2, N0 + 13.5, zj - 2, x + 2, N0 + 15, zj + 2, 0xe3b72a); jaune.ajouter(x - 0.6, N0 + 14.3, zj - 0.6, x + 22, N0 + 15.6, zj + 0.6, 0xe3b72a); jaune.ajouter(x - 9, N0 + 14.3, zj - 0.5, x, N0 + 15.2, zj + 0.5, 0x555555);
    solide(ctx, x - 2, zj - 2, x + 2, zj + 2, N0, N0 + 15);
    for (let k = 0; k < 3; k++) bit.ajouter(xe - 1 - 0.3, N0, zj - 6 + k * 6 - 0.3, xe - 1 + 0.3, N0 + 0.7, zj - 6 + k * 6 + 0.3, 0x2a2a2a);
  }
  for (const m of [jaune, bit]) { const mesh = m.construire(mat({ vertexColors: true })); if (mesh) scene.add(mesh); }

  // navires amarrés dans l'eau (d'après les 3 navires de l'image) : coque sombre, pont, château blanc et conteneurs colorés ; à l'avant une proue en pointe
  const navire = (x, z, L, Lg, coul) => {
    const g = new THREE.Group(), coque = mat({ color: 0x2b2b35 }), rouge = mat({ color: coul }), blanc = mat({ color: 0xe9e9e4 });
    const b = (w, h, d, m, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(px, py, pz); g.add(q); return q; };
    b(Lg, 4.2, L * 0.82, coque, 0, 0.3, -L * 0.09); b(Lg, 0.4, L * 0.82, rouge, 0, 2.6, -L * 0.09);
    const proue = new THREE.Mesh(new THREE.CylinderGeometry(Lg / 2 / Math.SQRT2, Lg / 2 / Math.SQRT2 * 0.05, L * 0.18, 4), coque); proue.rotation.set(Math.PI / 2, Math.PI / 4, 0); proue.scale.set(1, 1, 0.72); proue.position.set(0, 0.3, L * 0.41 - L * 0.09 + L * 0.09 + 0.0); proue.position.z = L * 0.32 + L * 0.09; g.add(proue);
    b(Lg * 0.8, 9, L * 0.14, blanc, 0, 7, -L * 0.42); b(Lg * 0.3, 3, Lg * 0.3, rouge, 0, 13, -L * 0.42);
    for (let a = 0; a < 3; a++) for (let c = -1; c <= 1; c += 2) b(Lg * 0.36, 2.6, L * 0.17, mat({ color: PAL[(a * 2 + (c > 0 ? 1 : 0)) % PAL.length] }), c * Lg * 0.2, 4.1, -L * 0.22 + a * L * 0.2);
    g.position.set(x, -0.6, z); scene.add(g);
  };
  navire(470, 8, 64, 15, 0xb5412f); navire(432, 27, 44, 11, 0xc9a03a); navire(447, 90, 34, 9, 0xc9a03a);
  return { zonesButin: [{ x: 400, z: 40, rayon: 70, nom: 'Port : jetées' }], pointsButin: loot.map((p) => ({ x: Math.round(p.x * 10) / 10, y: p.y, z: Math.round(p.z * 10) / 10, zone: p.zone })) };
}
