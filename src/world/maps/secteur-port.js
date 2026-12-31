// Secteur « port » (Claude B) : quai en béton au bord de la mer, conteneurs bien alignés avec TES images (container_*_cote / _bout), 2 portiques, un cargo à quai,
// un entrepôt entrable, 2 cuves, tonneaux et caisses. Posé sur un plateau (niveau 0,6 m) ; le bassin devant le quai est creusé dans monde.js (plateauVillage).
import * as THREE from 'three';
import { chargerTexture, solide, plancher as plancher0, escalier as escalier0, batiment } from './outils.js';
const plancher = (ctx, x0, z0, x1, z1, y) => plancher0(ctx, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y);

export const PORT = { cx: 272, cz: 20, demiX: 65, demiZ: 60, niveau: 0.6, miroir: true };   // quai à l'EST (le bassin donne sur l'océan, comme sur l'image) : tout le repère local est inversé en x
const N0 = PORT.niveau;

const COULEURS = ['bleu', 'brun', 'cma', 'cyan', 'gris', 'jaune', 'msc', 'orange', 'rouge', 'vert'];
const CW = 2.44, CH = 2.59, CL = 6.06;                    // conteneur de 20 pieds

function tex(nom, rx = 1, ry = 1, miroir = false) {
  const t = chargerTexture(nom, { miroir });
  if (t.repeat?.set) t.repeat.set(rx, ry);
  if (t.anisotropy !== undefined) t.anisotropy = 8;
  return t;
}
const mat = (o) => new THREE.MeshLambertMaterial(o);

export function construireConteneurs() { throw new Error('remplacé par construirePort'); }

export function construirePort(ctx, rand) {
  const { scene, colliders } = ctx, { cx, cz } = PORT;
  const W = (lx) => cx - lx, Z = (lz) => cz + lz;          // repère local -> monde
  const occupe = [];
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  const boite = (lx0, lz0, lx1, lz1, y0, y1, materiel, { collide = true, ombre = true } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(lx1 - lx0), y1 - y0, Math.abs(lz1 - lz0)), materiel);
    m.position.set(W((lx0 + lx1) / 2), (y0 + y1) / 2, Z((lz0 + lz1) / 2)); m.castShadow = m.receiveShadow = ombre; scene.add(m);
    if (collide) solide(ctx, W(lx0), Z(lz0), W(lx1), Z(lz1), y0, y1);
    occupe.push([lx0, lz0, lx1, lz1]);
  };

  // --- sol : béton craquelé (sol_trottoir) sur tout le quai, lignes jaunes, kerb et mur de quai ---
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(130, 120), mat({ map: tex('sol_trottoir.jpg', 130 / 4, 120 / 4) }));
  dalle.rotation.x = -Math.PI / 2; dalle.position.set(cx, N0 + 0.05, cz); dalle.receiveShadow = true; scene.add(dalle);
  const jaune = mat({ color: 0xd9ad1f });
  for (const lx of [-46, 46]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 118), jaune); l.rotation.x = -Math.PI / 2; l.position.set(W(lx), N0 + 0.06, cz); scene.add(l); }
  const beton = mat({ map: tex('sol_trottoir.jpg', 30, 2), color: 0xb8b8b2 });
  const mur = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.5, 120), beton); mur.position.set(W(-65.4), N0 + 0.3 - 2.75, cz); scene.add(mur);   // mur de quai (descend sous l'eau)
  const bord = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 120), mat({ color: 0x9d9d96 })); bord.position.set(W(-64.8), N0 + 0.25, cz); scene.add(bord);
  solide(ctx, W(-66), Z(-60), W(-64.2), Z(60), N0, N0 + 1.1);                                                        // garde-corps invisible : on ne tombe pas à l'eau
  for (let k = -55; k <= 55; k += 22) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 10), mat({ color: 0x2a2a2a })); b.position.set(W(-63.6), N0 + 0.5, Z(k)); scene.add(b); }   // bittes d'amarrage

  // --- rails des portiques (sol_rails) ---
  for (const lx of [-59, -51]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 116), mat({ map: tex('sol_rails.jpg', 1, 116 / 2.4) }));
    r.rotation.x = -Math.PI / 2; r.position.set(W(lx), N0 + 0.07, cz); scene.add(r);
  }

  // --- 2 portiques à conteneurs (rouge) : 4 pieds, poutres, flèche au-dessus du cargo ---
  const rouge = mat({ color: 0xc23b22 }), orange = mat({ color: 0xe8872a });
  for (const lz of [-26, 26]) {
    for (const [px, pz] of [[-60, -5], [-60, 5], [-50, -5], [-50, 5]]) boite(px - 0.6, lz + pz - 0.6, px + 0.6, lz + pz + 0.6, N0, N0 + 30, rouge);
    boite(-61, lz - 6, -49, lz + 6, N0 + 29, N0 + 31, rouge, { collide: false });                       // chevêtre
    boite(-95, lz - 1.1, -48, lz + 1.1, N0 + 30.4, N0 + 32.2, orange, { collide: false });             // flèche au-dessus de l'eau
    boite(-72, lz - 1.8, -66, lz + 1.8, N0 + 26, N0 + 30.4, rouge, { collide: false });                // chariot / cabine
  }

  // --- cargo à quai (décor) : coque, pont, passerelle, cheminée, pile de conteneurs ---
  {
    const coque = mat({ color: 0x3a1f1c }), blanc = mat({ color: 0xe9e9e4 }), ligne = mat({ color: 0xc8c8c0 });
    const hx0 = -90, hx1 = -66.5, y0 = -3.5, y1 = N0 + 5.5;
    boite(hx0, -62, hx1, 62, y0, y1, coque);
    boite(hx0 - 0.02, -62, hx1 + 0.02, 62, -0.9, -0.4, mat({ color: 0xb23a2a }), { collide: false });     // ligne de flottaison
    boite(hx0 + 0.5, -58, hx1 - 0.5, 58, y1, y1 + 0.3, mat({ color: 0x8a8a84 }), { collide: false });     // pont
    boite(-88, -58, -70, -42, y1, y1 + 14, blanc, { collide: false });                                     // château (arrière)
    boite(-86, -56, -72, -44, y1 + 14, y1 + 16, ligne, { collide: false });
    boite(-80, -50, -77, -47, y1 + 16, y1 + 21, mat({ color: 0xc23b22 }), { collide: false });             // cheminée
    for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) for (let n = 0; n < 2 + (a + b) % 2; n++) {    // conteneurs sur le pont : instanciés plus bas
      ctx._pontCargo = ctx._pontCargo ?? []; ctx._pontCargo.push([-85 + a * 6.1 * 0.4 + a * 2.6 - 0.4 * a, -34 + b * 8.2 - 0 , y1 + 0.3 + n * CH, a]);
    }
  }

  // --- conteneurs : 10 couleurs = 10 objets instanciés (côtés et bouts avec tes images), blocs alignés au cordeau ---
  const instances = COULEURS.map(() => []);
  const pose = (lx, lz, y, couleur, tourne) => instances[couleur].push([lx, lz, y, tourne]);
  const toitsBas = [];
  const COLS = [-30, -12.3, 5.4, 23.1, 40.8], ROWS = [-38, -12.2, 13.6];
  let bi = 0;
  for (const lz of ROWS) for (const lx of COLS) {
    const basse = (bi % 4 === 1);                                           // 1 bloc sur 4 : un seul niveau, avec escalier (on monte sur les toits)
    const pal = [Math.floor(rand() * 10), Math.floor(rand() * 10)];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = lx + (i - 1.5) * (CW + 0.3), z = lz + (j - 1) * (CL + 0.3);
      const n = basse ? 1 : 1 + Math.floor(rand() * 4);
      for (let k = 0; k < n; k++) pose(x, z, N0 + 0.05 + k * CH, rand() < 0.65 ? pal[0] : (rand() < 0.5 ? pal[1] : Math.floor(rand() * 10)), false);
      solide(ctx, W(x - CW / 2), Z(z - CL / 2), W(x + CW / 2), Z(z + CL / 2), N0, N0 + 0.05 + n * CH);
      plancher(ctx, W(x - CW / 2), Z(z - CL / 2), W(x + CW / 2), Z(z + CL / 2), N0 + 0.05 + n * CH);
    }
    occupe.push([lx - 5.5, lz - 9.7, lx + 5.5, lz + 9.7]);
    if (basse) toitsBas.push({ lx, lz });
    bi++;
  }
  // escalier de chaque bloc bas (côté couloir est), 7 marches
  const nEsc = [];
  for (const t of toitsBas) {
    const ex = t.lx + 1.5 * (CW + 0.3) + CW / 2 + 0.05 + 7 * 0.5;           // bas de l'escalier : il monte vers le conteneur (vers -x)
    escalier0(ctx, W(ex), Z(t.lz), 1, 0, 7, CH / 7, 0.5, 1.2, N0, 0x8a8f95); nEsc.push(t); occupe.push([ex - 3.6, t.lz - 1, ex + 0.2, t.lz + 1]);
  }
  {
    const geoms = new THREE.BoxGeometry(CW, CH, CL), top = mat({ color: 0x777777 });
    const o = new THREE.Object3D();
    COULEURS.forEach((nom, c) => {
      if (!instances[c].length) return;
      const cote = mat({ map: tex(`container_${nom}_cote.jpg`) }), bout = mat({ map: tex(`container_${nom}_bout.jpg`) });
      const mesh = new THREE.InstancedMesh(geoms, [cote, cote, top, top, bout, bout], instances[c].length);
      instances[c].forEach(([lx, lz, y], i) => { o.position.set(W(lx), y + CH / 2, Z(lz)); o.rotation.set(0, 0, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    });
    // conteneurs sur le cargo (simples boîtes colorées, décor)
    const pont = ctx._pontCargo ?? []; delete ctx._pontCargo;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(CW, CH, CL), mat({ color: 0xffffff }), Math.max(1, pont.length)), col = new THREE.Color();
    pont.forEach(([lx, lz, y, a], i) => { o.position.set(W(lx), y + CH / 2, Z(lz + 4)); o.rotation.set(0, 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt?.(i, col.set([0xb5412f, 0x2f5f8f, 0x3f7a4a, 0xc9a03a, 0x7a7a7a][(i * 7 + a) % 5])); });
    m.count = pont.length; scene.add(m);
  }

  // --- entrepôt entrable (images hangar_mur / hangar_toit), 2 cuves blanches (citerne.jpg), caisses et tonneaux ---
  const hang = batiment(ctx, { x: W(10), y: N0, z: Z(46), W: 46, D: 22, H: 9, rot: 180, porte: { l: 8, h: 5.2 }, mur: { texture: 'hangar_mur.jpg', metres: 6 }, toit: { type: 'pignon', h: 3.5, texture: 'hangar_toit.jpg', couleur: 0xffffff }, sol: 0x6a6a66, fenetres: false });
  occupe.push([-14, 34, 34, 58]);
  const matCuve = mat({ map: tex('citerne.jpg', 3, 1) });
  for (const lx of [-34, -22]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 9, 28), matCuve); c.position.set(W(lx), N0 + 4.5, Z(46)); c.castShadow = c.receiveShadow = true; scene.add(c);
    solide(ctx, W(lx - 4), Z(42), W(lx + 4), Z(50), N0, N0 + 9); occupe.push([lx - 5, 41, lx + 5, 51]);
  }
  const caisse = mat({ map: tex('bois_planches.jpg', 1, 1) }), tonneau = mat({ map: tex('tonneau.jpg') });
  let ncs = 0;
  for (let e = 0; e < 400 && ncs < 14; e++) {
    const lx = -44 + rand() * 90, lz = -58 + rand() * 80, cr = rand() < 0.6;
    const r = cr ? 0.7 : 0.35; if (pris(lx - r, lz - r, lx + r, lz + r, 1.5)) continue;
    if (cr) boite(lx - 0.7, lz - 0.7, lx + 0.7, lz + 0.7, N0, N0 + 1.4, caisse);
    else { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.95, 12), tonneau); b.position.set(W(lx), N0 + 0.48, Z(lz)); b.castShadow = true; scene.add(b); solide(ctx, W(lx - 0.35), Z(lz - 0.35), W(lx + 0.35), Z(lz + 0.35), N0, N0 + 0.95); occupe.push([lx - 0.35, lz - 0.35, lx + 0.35, lz + 0.35]); }
    ncs++;
  }

  // --- apparitions (classique : 8 par camp, face à face : quai ouest / côté terre est) et butin ---
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < N0 + 1.5 && b.max.y > N0 + 0.2);
  const apparitions = [];
  for (const [sx, base] of [[-1, -45], [1, 55]]) {
    let n = 0;
    for (let j = 0; j < 14 && n < 8; j++) for (let i = 0; i < 2 && n < 8; i++) {
      const x = cx - (sx < 0 ? base + i * 3.5 : base - i * 3.5), z = cz - 24 + j * 3.4;
      if (!libre(x, z)) continue;
      apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const zonesButin = [{ x: cx + 40, z: cz, rayon: 14, nom: 'Port : quai' }, { x: cx - 5, z: cz, rayon: 30, nom: 'Port : conteneurs' }, { x: W(10), z: Z(46), rayon: 12, nom: 'Port : entrepôt' }];
  const pointsButin = [], ajouter = (nom, x, z, y = N0) => pointsButin.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 100) / 100, z: Math.round(z * 10) / 10, zone: nom });
  for (let n = 0, e = 0; n < 5 && e < 120; e++) { const x = W(10) + (rand() - 0.5) * 38, z = Z(46) + (rand() - 0.5) * 16; if (libre(x, z)) { ajouter('Port : entrepôt', x, z); n++; } }
  for (let n = 0, e = 0; n < 8 && e < 300; e++) { const x = cx + 46 - rand() * 8, z = cz - 50 + rand() * 100; if (libre(x, z)) { ajouter('Port : quai', x, z); n++; } }
  for (let n = 0, e = 0; n < 12 && e < 500; e++) { const x = cx + 38 - rand() * 90, z = cz - 52 + rand() * 76; if (libre(x, z)) { ajouter('Port : conteneurs', x, z); n++; } }
  for (const t of nEsc.slice(0, 3)) ajouter('Port : conteneurs', W(t.lx), Z(t.lz), N0 + 0.05 + CH);
  return { apparitions, zonesButin, pointsButin };
}
