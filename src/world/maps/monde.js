// LA grande carte unique (Claude B) : une île de 480 m qui rassemblera tous les secteurs.
//  - Battle Royale : toute la carte.   - Classique : UN secteur (carte.secteurs), avec ses limites et ses 2 camps face à face.
// Étape 1 (actuelle) : secteur « conteneurs » = zone industrielle (blocs de conteneurs, 2 hangars, 2 cuves, grillages) en haut à gauche.
// Prochains secteurs (une étape chacun) : village (pack), ville (rue), ville (robot), ville cyberpunk, ...
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { creerAmbiance, aleatoire, lisse, chargerTexture, matCouleur, solide, plancher, escalier, batiment, semerArbres, MaillageBoites } from './outils.js';

const H = 240;                     // demi-taille jouable
export const info = { id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'] };

// forme de l'île : plateau plat, plage douce, puis mer
const dist = (x, z) => Math.sqrt(Math.sqrt(x ** 4 + z ** 4));
export const hauteur = (x, z) => { const d = dist(x, z); return -0.9 * lisse(H - 28, H - 4, d) - 5 * lisse(H - 4, H + 22, d); };

// ---- secteur 1 : conteneurs ----
const S1 = { id: 'conteneurs', nom: 'Zone industrielle', cx: -150, cz: -150, demi: 50 };

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(777);
  ctx.definirTerrain(hauteur);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 90, brumeFin: 260 });
  const occupe = [];
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);

  // --- terrain (maillage de 4 m, couleurs par sommet) + mer + barrière invisible au large ---
  {
    const L = 300, N = 150, g = new THREE.PlaneGeometry(L * 2, L * 2, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hauteur(x, z); pos.setY(i, h - 0.02); uv.setXY(i, x / 6, z / 6);
      const sable = lisse(-0.05, -0.35, h), fond = lisse(-0.7, -1.6, h);
      let r = 0.62, gr = 0.72, b = 0.48;
      r += (0.86 - r) * sable; gr += (0.78 - gr) * sable; b += (0.56 - b) * sable;
      r += (0.5 - r) * fond; gr += (0.48 - gr) * fond; b += (0.38 - b) * fond;
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_herbe2.jpg') })); sol.receiveShadow = true; scene.add(sol);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = -0.6; scene.add(eau);
    const B = H + 40;
    for (const [x0, z0, x1, z1] of [[-B, -B, B, -B + 1], [-B, B - 1, B, B], [-B, -B, -B + 1, B], [B - 1, -B, B, B]]) solide(ctx, x0, z0, x1, z1, -12, 20);
  }

  // =============== SECTEUR 1 : ZONE INDUSTRIELLE ===============
  const { cx, cz } = S1;
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(104, 104), new THREE.MeshLambertMaterial({ color: 0x9a9a96, map: chargerTexture('sol_paves.jpg') }));
  if (dalle.material.map?.repeat) dalle.material.map.repeat.set(104 / 6, 104 / 6);
  dalle.rotation.x = -Math.PI / 2; dalle.position.set(cx, 0.03, cz); dalle.receiveShadow = true; scene.add(dalle);

  const beton = new MaillageBoites(4), metal = new MaillageBoites(3);
  const bloc = (mm, x0, z0, x1, z1, y0, y1, couleur, { collide = true, walk = false } = {}) => {
    mm.ajouter(x0, y0, z0, x1, y1, z1, couleur); if (collide) solide(ctx, x0, z0, x1, z1, y0, y1); if (walk) plancher(ctx, x0, z0, x1, z1, y1);
    occupe.push([x0, z0, x1, z1]);
  };

  // conteneurs : un seul objet instancié (une couleur par conteneur). 6 blocs de 3 x 2, couloirs de 2 m ; 1 ou 2 niveaux ; escaliers pour monter sur les toits à 1 niveau.
  const COULEURS = [0xb5412f, 0x2f5f8f, 0x3f7a4a, 0xc9a03a, 0x7a7a7a, 0x8a3f6a, 0xd0d0c8, 0x4a4a52];
  const places = [];   // { x, z, y, rot }
  const toitsAccessibles = [];
  const CW = 2.4, CL = 6, CH = 2.6, GAP = 2;
  for (const [bi, [bx, bz]] of [[-22, 5], [0, 5], [22, 5], [-22, 31], [0, 31], [22, 31]].entries()) {
    const rot = bi % 2 ? Math.PI / 2 : 0, ccx = cx + bx, ccz = cz + bz;      // blocs alternativement orientés nord-sud / est-ouest
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const lx = (i - 1) * (CW + GAP), lz = (j - 0.5) * (CL + GAP);
      const x = ccx + (rot ? lz : lx), z = ccz + (rot ? lx : lz), w = rot ? CL : CW, d = rot ? CW : CL;
      const haut = rand() < 0.35 ? 2 : 1;
      for (let n = 0; n < haut; n++) places.push({ x, z, y: n * CH, rot });
      solide(ctx, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, haut * CH);
      plancher(ctx, x - w / 2, z - d / 2, x + w / 2, z + d / 2, haut * CH);
      occupe.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
      if (haut === 1 && (i === 2 || i === 0)) toitsAccessibles.push({ x, z, w, d, sens: i === 2 ? 1 : -1, rot });
    }
  }
  {
    const geo = new THREE.BoxGeometry(CW, CH, CL), mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const mesh = new THREE.InstancedMesh(geo, mat, places.length), o = new THREE.Object3D(), c = new THREE.Color();
    places.forEach((p, k) => { o.position.set(p.x, p.y + CH / 2, p.z); o.rotation.set(0, p.rot, 0); o.updateMatrix(); mesh.setMatrixAt(k, o.matrix); mesh.setColorAt(k, c.set(COULEURS[Math.floor(rand() * COULEURS.length)])); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  // un escalier (7 marches) sur le côté d'un conteneur à 1 niveau, dans chaque bloc (max 1 par bloc : on en prend 6)
  let nEsc = 0;
  for (const t of toitsAccessibles) {
    if (nEsc >= 8) break;
    const dx = t.rot ? 0 : t.sens, dz = t.rot ? t.sens : 0, ex = t.x + dx * ((t.rot ? t.d : t.w) / 2), ez = t.z + dz * ((t.rot ? t.d : t.w) / 2);
    if (pris(Math.min(ex, ex + dx * 3.6) - 0.6, Math.min(ez, ez + dz * 3.6) - 0.6, Math.max(ex, ex + dx * 3.6) + 0.6, Math.max(ez, ez + dz * 3.6) + 0.6, 0)) continue;
    escalier(ctx, ex, ez, dx, dz, 7, CH / 7, 0.5, 1.2, 0, 0x8a7f70); nEsc++; t.escalier = true;
  }

  // 2 hangars entrables (porte de 8 m sur la face +z) au nord, et 2 cuves entre eux
  const hangars = [];
  for (const dx of [-30, 30]) {
    const hx = cx + dx, hz = cz - 33;
    const h = batiment(ctx, { x: hx, z: hz, W: 24, D: 32, H: 8, rot: 0, porte: { l: 8, h: 4.6 }, mur: { couleur: 0x6d737a }, toit: { type: 'pignon', h: 3, couleur: 0x4f555c }, sol: 0x5a5a58, fenetres: false });
    hangars.push({ x: hx, z: hz });
    occupe.push([hx - 12, hz - 16, hx + 12, hz + 16]);
    for (const [ox, oz, w, d] of [[-8, -10, 2, 1.2], [6, -6, 1.2, 3], [8, 8, 2.4, 1.2]]) bloc(beton, hx + ox - w / 2, hz + oz - d / 2, hx + ox + w / 2, hz + oz + d / 2, 0, 1.3, 0xc9b48a);   // caisses dans le hangar (couverts)
  }
  const cuveGeo = new THREE.CylinderGeometry(6, 6, 7, 20), cuveMat = new THREE.MeshLambertMaterial({ color: 0xcfcfc8 });
  for (const dx of [-7, 7]) {
    const m = new THREE.Mesh(cuveGeo, cuveMat); m.position.set(cx + dx, 3.5, cz - 36); scene.add(m);
    solide(ctx, cx + dx - 4.8, cz - 36 - 4.8, cx + dx + 4.8, cz - 36 + 4.8, 0, 7); occupe.push([cx + dx - 6, cz - 42, cx + dx + 6, cz - 30]);
  }
  // grillages de fer (sud), avec une ouverture au milieu ; blocs de béton (jersey) dans les couloirs ; caisses de couvert
  for (const [x0, x1] of [[-48, -10], [10, 48]]) bloc(metal, cx + x0, cz + 47.7, cx + x1, cz + 48, 0, 2.4, 0x4a4f55);
  for (const [x, z, rotz] of [[-12, 18, 0], [12, 18, 0], [-33, 18, 1], [33, 18, 1], [0, 18.5, 0], [-12, 44, 0], [12, 44, 0], [0, -12, 0], [-18, -12, 0], [18, -12, 0]]) {
    const w = rotz ? 0.8 : 3, d = rotz ? 3 : 0.8; if (!pris(cx + x - w / 2, cz + z - d / 2, cx + x + w / 2, cz + z + d / 2)) bloc(beton, cx + x - w / 2, cz + z - d / 2, cx + x + w / 2, cz + z + d / 2, 0, 1.1, 0xb0aca4);
  }
  scene.add(beton.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('mur_fissure1.jpg') })));
  scene.add(metal.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));

  // arbres hors secteur
  const arbres = [];
  for (let i = 0, e = 0; i < 160 && e < 3000; e++) {
    const x = (rand() * 2 - 1) * (H - 20), z = (rand() * 2 - 1) * (H - 20);
    if (dist(x, z) > H - 34 || (Math.abs(x - cx) < S1.demi + 8 && Math.abs(z - cz) < S1.demi + 8)) continue;
    if (pris(x - 1, z - 1, x + 1, z + 1, 2)) continue;
    arbres.push([x, z]); occupe.push([x - 1, z - 1, x + 1, z + 1]); i++;
  }
  semerArbres(ctx, arbres, { rand, hauteurMin: 5, hauteurMax: 9 });

  // --- apparitions (classique : 8 par camp, face à face, 86 m d'écart) et butin ---
  const spawnPoints = [], apparitions = [];
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < 1.5);
  for (const sx of [-1, 1]) {
    let n = 0;
    for (let j = 0; j < 8 && n < 8; j++) for (let i = 0; i < 3 && n < 8; i++) {
      const x = cx + sx * (46 - i * 3.5), z = cz - 8 + j * 3.4;
      if (!libre(x, z)) continue;
      spawnPoints.push(new THREE.Vector3(x, 0, z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const pointsButin = [], zonesButin = [{ x: cx, z: cz + 18, rayon: 30, nom: 'Parc à conteneurs' }, ...hangars.map((h, k) => ({ x: h.x, z: h.z, rayon: 10, nom: 'Hangar ' + (k ? 'est' : 'ouest') }))];
  const ajouterButin = (zn, x, z, y = 0) => pointsButin.push({ x: Math.round(x * 10) / 10, y, z: Math.round(z * 10) / 10, zone: zn });
  for (const h of hangars) for (let n = 0, e = 0; n < 5 && e < 100; e++) { const x = h.x + (rand() - 0.5) * 18, z = h.z + (rand() - 0.5) * 24; if (libre(x, z)) { ajouterButin(zonesButin[1 + hangars.indexOf(h)].nom, x, z); n++; } }
  for (let n = 0, e = 0; n < 16 && e < 400; e++) { const x = cx + (rand() * 2 - 1) * 42, z = cz + 2 + rand() * 42; if (libre(x, z)) { ajouterButin('Parc à conteneurs', x, z); n++; } }
  for (const t of toitsAccessibles.filter((q) => q.escalier).slice(0, 4)) ajouterButin('Parc à conteneurs', t.x, t.z, CH);

  const avion = createAvion(jeuCarte, H);
  const largages = createLargages(jeuCarte, avion, colliders, ctx.collision);
  const secteurs = [{
    id: S1.id, nom: S1.nom, modes: ['classique'],
    limites: { minX: cx - S1.demi, maxX: cx + S1.demi, minZ: cz - S1.demi, maxZ: cz + S1.demi },
    apparitions,
  }];
  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'],
      apparitions, secteurs, zonesButin, pointsButin, zonePrincipale: { x: cx, z: cz + 10, rayon: 40 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: 0, z: 0, rayon: 0 }, riviere: [],
    },
    update(dt) { ambiance.update(dt); avion.update(dt); largages.update(dt); },
  };
}
