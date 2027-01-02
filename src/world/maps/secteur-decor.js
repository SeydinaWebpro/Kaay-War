// Décors de l'image de référence (Claude B) : pontons du lac, cascade, tour radio du nord-ouest, camp de la forêt.
// Tout est fait de boîtes (peu de collisions). Chaque fonction est indépendante : si une position ne convient pas, on change ses nombres ici seulement.
import * as THREE from 'three';
import { solide, plancher, batiment, MaillageBoites } from './outils.js';

const mat = (o) => new THREE.MeshLambertMaterial(o);

export function construireDecor(ctx, rand, { hauteur, camp }) {
  const { scene } = ctx;
  const loot = [], zonesButin = [], animations = [];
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
    // nappe animée : texture de filets d'eau qui défile vers le bas (si le canvas n'existe pas : nappe simple)
    let tex = null;
    try {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
      g.fillStyle = '#9fd3ea'; g.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 26; i++) { const px = rand() * 64, ln = 30 + rand() * 90, py = rand() * 256; g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.75)' : 'rgba(70,140,180,0.45)'; g.fillRect(px, py, 1 + rand() * 2.5, ln); g.fillRect(px, py - 256, 1 + rand() * 2.5, ln); }
      tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 2);
    } catch (e) { tex = null; }
    const nappe = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 8.5), new THREE.MeshBasicMaterial({ color: tex ? 0xffffff : 0xbfe6f5, map: tex || null, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    nappe.position.set(x, h0 + 3.8, z + 1.08); scene.add(nappe);
    const ecume = new THREE.Mesh(new THREE.CircleGeometry(4, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    ecume.rotation.x = -Math.PI / 2; ecume.position.set(x, -0.55, z + 3.5); scene.add(ecume);
    const brume = new THREE.Mesh(new THREE.CircleGeometry(5.5, 20), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.22, depthWrite: false }));
    brume.rotation.x = -Math.PI / 2; brume.position.set(x, -0.5, z + 3.5); scene.add(brume);
    let t = 0;
    animations.push((dt) => {
      t += dt;
      if (tex) tex.offset.y = (tex.offset.y + dt * 0.9) % 1;
      const p = 1 + Math.sin(t * 3) * 0.06; ecume.scale.set(p, p, p); ecume.material.opacity = 0.5 + Math.sin(t * 4.3) * 0.1;
      const q = 1 + Math.sin(t * 1.7) * 0.1; brume.scale.set(q, q, q);
    });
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
  return { zonesButin, update: (dt) => { for (const f of animations) f(dt); }, pointsButin: loot.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, zone: p.zone })) };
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

  // grues de quai (portiques) : 4 pieds entretoisés, poutre haute, cabine, flèche en treillis vers la mer (+x), contrepoids, chariot avec conteneur suspendu, bout rouge/blanc
  const jaune = new MaillageBoites(3), bit = new MaillageBoites(3);
  for (const zj of [-46, 2, 28]) {
    let xe = null; for (let x = 445; x > 340; x -= 1) if (hauteur(x, zj) > 0.5) { xe = x; break; }
    if (xe === null) continue;
    const x = xe - 5, J = 0xe3b72a, G = 0x5a5a5a, T = N0 + 15;
    for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) jaune.ajouter(x + dx - 0.3, N0, zj + dz - 0.3, x + dx + 0.3, T, zj + dz + 0.3, J);
    for (const hy of [5, 10]) { // entretoises horizontales entre les pieds
      jaune.ajouter(x - 1.7, N0 + hy, zj - 1.85, x + 1.7, N0 + hy + 0.25, zj - 1.55, J); jaune.ajouter(x - 1.7, N0 + hy, zj + 1.55, x + 1.7, N0 + hy + 0.25, zj + 1.85, J);
      jaune.ajouter(x - 1.85, N0 + hy, zj - 1.7, x - 1.55, N0 + hy + 0.25, zj + 1.7, J); jaune.ajouter(x + 1.55, N0 + hy, zj - 1.7, x + 1.85, N0 + hy + 0.25, zj + 1.7, J);
    }
    jaune.ajouter(x - 2.4, T, zj - 2.4, x + 2.4, T + 1.3, zj + 2.4, J);                                   // tête de portique
    jaune.ajouter(x - 0.3, T + 1.3, zj - 1.6, x + 1.7, T + 3.6, zj - 0.2, 0x2f3b44);                     // cabine (vitrée sombre)
    jaune.ajouter(x - 0.4, T + 3.6, zj - 1.7, x + 1.8, T + 3.8, zj - 0.1, G);
    const bx0 = x - 13, bx1 = x + 24, yb = T + 1.3;                                                        // flèche en treillis : 2 membrures + montants
    for (const dz of [-0.9, 0.9]) { jaune.ajouter(bx0, yb + 1.9, zj + dz - 0.12, bx1, yb + 2.15, zj + dz + 0.12, J); jaune.ajouter(bx0, yb, zj + dz - 0.12, bx1, yb + 0.25, zj + dz + 0.12, J); }
    for (let bx = bx0 + 1; bx < bx1; bx += 2.5) jaune.ajouter(bx - 0.1, yb, zj - 0.9, bx + 0.1, yb + 2.15, zj + 0.9, J);
    jaune.ajouter(bx1 - 3.5, yb, zj - 1, bx1, yb + 2.15, zj + 1, 0xd8342a); jaune.ajouter(bx1 - 2.2, yb, zj - 1, bx1 - 1.5, yb + 2.15, zj + 1, 0xf2f2f2);   // bout signalé
    jaune.ajouter(bx0, yb - 0.1, zj - 1.3, bx0 + 4, yb + 2.3, zj + 1.3, G);                                // contrepoids
    const tx = x + 14;                                                                                      // chariot, câbles, conteneur suspendu
    jaune.ajouter(tx - 1, yb - 0.6, zj - 0.8, tx + 1, yb, zj + 0.8, G);
    for (const dz of [-0.5, 0.5]) jaune.ajouter(tx - 0.04, N0 + 7.2, zj + dz - 0.04, tx + 0.04, yb - 0.6, zj + dz + 0.04, 0x222222);
    jaune.ajouter(tx - 3, N0 + 6.6, zj - 1.2, tx + 3, N0 + 7.2, zj + 1.2, G);                              // palonnier
    jaune.ajouter(tx - 3, N0 + 4, zj - 1.2, tx + 3, N0 + 6.6, zj + 1.2, [0xb5412f, 0x2f5f8f, 0x3f7a4a][(Math.round(zj) + 99) % 3]);
    solide(ctx, x - 2.2, zj - 2.2, x + 2.2, zj + 2.2, N0, N0 + 15);
    for (let k = 0; k < 3; k++) bit.ajouter(xe - 1 - 0.3, N0, zj - 6 + k * 6 - 0.3, xe - 1 + 0.3, N0 + 0.7, zj - 6 + k * 6 + 0.3, 0x2a2a2a);
  }
  for (const m of [jaune, bit]) { const mesh = m.construire(mat({ vertexColors: true })); if (mesh) scene.add(mesh); }

  // navires amarrés dans l'eau (d'après les 3 navires de l'image) : coque effilée (bande rouge sous la ligne de flottaison), pont, gaillard avant, château à 3 étages avec cheminée et mât, piles de conteneurs, grues de bord
  const navires = new MaillageBoites(4);
  const navire = (x, z, L, Lg, coul) => {
    const W0 = -0.6, z0 = z - L / 2, nb = 10, sz = L / nb;
    for (let i = 0; i < nb; i++) {                                                                        // coque par tranches : pleine jusqu'à 65 %, puis s'effile vers la proue (+z)
      const t = (i + 0.5) / nb, f = t < 0.65 ? 1 : Math.max(0.18, 1 - (t - 0.65) / 0.35 * 0.82), w = Lg / 2 * f, za = z0 + i * sz, zb = za + sz + 0.02;
      navires.ajouter(x - w * 0.85, W0 - 2.2, za, x + w * 0.85, W0 + 0.4, zb, 0x8a2a22);              // carène rouge
      navires.ajouter(x - w, W0 + 0.4, za, x + w, W0 + 3.3, zb, 0x2b2b35);                              // flanc sombre
      navires.ajouter(x - w, W0 + 3.3, za, x + w, W0 + 3.55, zb, 0xc9c5b8);                             // plat-bord clair
    }
    const yp = W0 + 3.55, zs = z0 + L * 0.02;
    navires.ajouter(x - Lg / 2 * 0.2, yp, z0 + L * 0.9, x + Lg / 2 * 0.2, yp + 1.4, z0 + L - 0.5, 0x2b2b35);  // gaillard avant
    const zc = z0 + L * 0.13;                                                                              // château à l'arrière
    navires.ajouter(x - Lg * 0.4, yp, zc - L * 0.09, x + Lg * 0.4, yp + 3.2, zc + L * 0.09, 0xe9e9e4);
    navires.ajouter(x - Lg * 0.37, yp + 3.2, zc - L * 0.08, x + Lg * 0.37, yp + 6.2, zc + L * 0.08, 0xeeeeea);
    navires.ajouter(x - Lg * 0.34, yp + 6.2, zc - L * 0.07, x + Lg * 0.34, yp + 8.6, zc + L * 0.07, 0xe9e9e4);
    for (const lv of [1.4, 4.4, 7.4]) navires.ajouter(x - Lg * 0.4 - 0.02, yp + lv, zc + L * 0.09 - 0.02, x + Lg * 0.4 + 0.02, yp + lv + 0.7, zc + L * 0.09 + 0.05, 0x22303a);   // bandes de vitres vers l'avant
    navires.ajouter(x - Lg * 0.36, yp + 8.6, zc - L * 0.075, x + Lg * 0.36, yp + 9.4, zc + L * 0.075, 0x22303a); // passerelle vitrée
    navires.ajouter(x - Lg * 0.38, yp + 9.4, zc - L * 0.08, x + Lg * 0.38, yp + 9.6, zc + L * 0.08, 0xd9d9d4);
    navires.ajouter(x - 1.1, yp + 6.2, zc - L * 0.06 - 3, x + 1.1, yp + 10.5, zc - L * 0.06 - 0.5, coul);  // cheminée
    navires.ajouter(x - 1.1, yp + 10.5, zc - L * 0.06 - 3, x + 1.1, yp + 11, zc - L * 0.06 - 0.5, 0x222222);
    navires.ajouter(x - 0.08, yp + 9.6, zc, x + 0.08, yp + 14, zc + 0.16, 0xcfcfcf); navires.ajouter(x - 1.2, yp + 12, zc - 0.05, x + 1.2, yp + 12.15, zc + 0.1, 0xcfcfcf);   // mât + vergue
    const nC = Math.max(2, Math.floor(L / 9));                                                              // conteneurs : rangées de 3 piles, 1 à 3 hauts
    for (let a = 0; a < nC; a++) { const cz = zc + L * 0.13 + 4 + a * 7; if (cz + 3.2 > z0 + L * 0.86) break;
      for (let c = -1; c <= 1; c++) { const hh = 1 + (a * 3 + c + 5) % 3, cc = PAL[(a * 2 + c + 3) % PAL.length];
        for (let k = 0; k < hh; k++) navires.ajouter(x + c * Lg * 0.27 - Lg * 0.12, yp + k * 2.62, cz - 3, x + c * Lg * 0.27 + Lg * 0.12, yp + k * 2.62 + 2.55, cz + 3, PAL[(PAL.indexOf(cc) + k) % PAL.length]); } }
    navires.ajouter(x - Lg * 0.46, yp, z0 + L * 0.5, x - Lg * 0.42, yp + 0.9, z0 + L * 0.5 + 0.2, 0xcfcfcf);
    for (const sg of [-1, 1]) navires.ajouter(x + sg * Lg * 0.47 - 0.05, yp, z0 + L * 0.2, x + sg * Lg * 0.47 + 0.05, yp + 0.9, z0 + L * 0.85, 0xcfcfcf);   // garde-corps
  };
  navire(470, 8, 64, 15, 0xb5412f); navire(432, 27, 44, 11, 0xc9a03a); navire(447, 90, 34, 9, 0xc9a03a);
  { const nm = navires.construire(mat({ vertexColors: true })); if (nm) { nm.castShadow = nm.receiveShadow = true; scene.add(nm); } }
  return { zonesButin: [{ x: 400, z: 40, rayon: 70, nom: 'Port : jetées' }], pointsButin: loot.map((p) => ({ x: Math.round(p.x * 10) / 10, y: p.y, z: Math.round(p.z * 10) / 10, zone: p.zone })) };
}

// ---- place ronde de la Grande Ville (image : place avec fontaine au centre) : disque pavé de 11 m de rayon au carrefour central, fontaine, 4 bancs, arbres en bacs ----
export function construirePlace(ctx, rand, { cx, cz, y }) {
  const { scene } = ctx;
  const pave = new THREE.Mesh(new THREE.CircleGeometry(11, 40), mat({ map: null, color: 0xc9c1ad }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(cx, y + 0.09, cz); pave.receiveShadow = true; scene.add(pave);
  const anneau = new THREE.Mesh(new THREE.RingGeometry(10.2, 11, 40), mat({ color: 0x8f8877 })); anneau.rotation.x = -Math.PI / 2; anneau.position.set(cx, y + 0.1, cz); scene.add(anneau);
  const bassin = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.9, 28), mat({ color: 0xb8b4a8 })); bassin.position.set(cx, y + 0.45, cz); scene.add(bassin);
  const eau = new THREE.Mesh(new THREE.CircleGeometry(3.5, 28), new THREE.MeshBasicMaterial({ color: 0x5aa6c9 })); eau.rotation.x = -Math.PI / 2; eau.position.set(cx, y + 0.86, cz); scene.add(eau);
  const pilier = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.6, 12), mat({ color: 0xb8b4a8 })); pilier.position.set(cx, y + 1.3, cz); scene.add(pilier);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.5, 1.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfeaf5, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); jet.position.set(cx, y + 3.4, cz); scene.add(jet);
  solide(ctx, cx - 4.2, cz - 4.2, cx + 4.2, cz + 4.2, y, y + 0.9);
  const bancs = new MaillageBoites(2);
  for (const a of [0, 1, 2, 3]) { const ang = a * Math.PI / 2 + Math.PI / 4, bx = cx + Math.cos(ang) * 8, bz = cz + Math.sin(ang) * 8; bancs.ajouter(bx - 1, y, bz - 0.3, bx + 1, y + 0.5, bz + 0.3, 0x6b4f32); solide(ctx, bx - 1, bz - 0.3, bx + 1, bz + 0.3, y, y + 0.5); }
  const o = bancs.construire(mat({ vertexColors: true })); if (o) scene.add(o);
}
