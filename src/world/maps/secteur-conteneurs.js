// Secteur « zone industrielle » : blocs de conteneurs (1 objet instancié), 2 hangars entrables, 2 cuves, grillages, béton. Posé sur un plateau plat (voir monde.js).
import * as THREE from 'three';
import { chargerTexture, solide, plancher, escalier, batiment, MaillageBoites } from './outils.js';

export const INDUS = { cx: -370, cz: 90, demiX: 60, demiZ: 60, niveau: 0 };

export function construireConteneurs(ctx, rand) {
  const { scene, colliders } = ctx, { cx, cz } = INDUS;
  const S1 = { demi: 50 };
  const occupe = [];
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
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

  const apparitions = [];
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < 1.5);
  for (const sx of [-1, 1]) {
    let n = 0;
    for (let j = 0; j < 8 && n < 8; j++) for (let i = 0; i < 3 && n < 8; i++) {
      const x = cx + sx * (46 - i * 3.5), z = cz - 8 + j * 3.4;
      if (!libre(x, z)) continue;
      apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const pointsButin = [], zonesButin = [{ x: cx, z: cz + 18, rayon: 30, nom: 'Parc à conteneurs' }, ...hangars.map((h, k) => ({ x: h.x, z: h.z, rayon: 10, nom: 'Hangar ' + (k ? 'est' : 'ouest') }))];
  const ajouterButin = (zn, x, z, y = 0) => pointsButin.push({ x: Math.round(x * 10) / 10, y, z: Math.round(z * 10) / 10, zone: zn });
  for (const h of hangars) for (let n = 0, e = 0; n < 5 && e < 100; e++) { const x = h.x + (rand() - 0.5) * 18, z = h.z + (rand() - 0.5) * 24; if (libre(x, z)) { ajouterButin(zonesButin[1 + hangars.indexOf(h)].nom, x, z); n++; } }
  for (let n = 0, e = 0; n < 16 && e < 400; e++) { const x = cx + (rand() * 2 - 1) * 42, z = cz + 2 + rand() * 42; if (libre(x, z)) { ajouterButin('Parc à conteneurs', x, z); n++; } }
  for (const t of toitsAccessibles.filter((q) => q.escalier).slice(0, 4)) ajouterButin('Parc à conteneurs', t.x, t.z, CH);

  return { apparitions, zonesButin, pointsButin };
}
