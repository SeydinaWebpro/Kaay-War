// Secteur « base militaire » (Claude B), d'après l'image de référence : route de ceinture, 2 grands hangars (entrables), dôme radar, héliport (« H »),
// 4 casernes, 3 entrepôts, 4 miradors à escalier (postes de snipers), véhicules militaires, dépôt de butin (caisse jaune), sacs de sable aux 4 portes.
// Posée sur un plateau (niveau 0,8 m) fait dans monde.js. Tout est fait de boîtes simples (peu de collisions, rien de lourd).
import * as THREE from 'three';
import { chargerTexture, solide, plancher, escalier, batiment, MaillageBoites } from './outils.js';

export const BASE = { id: 'base', nom: 'Base militaire', cx: 140, cz: 224, demiX: 150, demiZ: 93, niveau: 0.8 };
const N0 = BASE.niveau;
const mat = (o) => new THREE.MeshLambertMaterial(o);
function tex(nom, rx, ry) { const t = chargerTexture(nom, { miroir: false }); if (t.repeat?.set) t.repeat.set(rx, ry); return t; }

export function construireBase(ctx, rand) {
  const { scene, colliders } = ctx, { cx, cz } = BASE;
  const W = (lx) => cx + lx, Z = (lz) => cz + lz;
  const occ = [];                                                       // zones occupées [lx0, lz0, lx1, lz1] (repère local)
  const loot = [], zonesButin = [];
  const olive = 0x5b6444, sable = 0x9c8f6a, gris = 0x777b7e, beton = 0xa8a8a0;

  // --- sol : dalle de béton, route de ceinture et route centrale (bitume), marquage jaune ---
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(2 * BASE.demiX, 2 * BASE.demiZ), mat({ map: tex('sol_trottoir.jpg', 2 * BASE.demiX / 5, 2 * BASE.demiZ / 5), color: 0xb5b5ad }));
  dalle.rotation.x = -Math.PI / 2; dalle.position.set(cx, N0 + 0.04, cz); dalle.receiveShadow = true; scene.add(dalle);
  const route = (lx0, lz0, lx1, lz1) => {
    const w = lx1 - lx0, d = lz1 - lz0, m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat({ map: tex('sol_asphalte.jpg', w / 6, d / 6) }));
    m.rotation.x = -Math.PI / 2; m.position.set(W((lx0 + lx1) / 2), N0 + 0.07, Z((lz0 + lz1) / 2)); m.receiveShadow = true; scene.add(m);
  };
  const RX = 138, RZ = 82, RL = 8;                                       // ceinture : à 138 m / 82 m du centre, 8 m de large
  route(-RX - RL / 2, -RZ - RL / 2, RX + RL / 2, -RZ + RL / 2); route(-RX - RL / 2, RZ - RL / 2, RX + RL / 2, RZ + RL / 2);
  route(-RX - RL / 2, -RZ, -RX + RL / 2, RZ); route(RX - RL / 2, -RZ, RX + RL / 2, RZ);
  route(-RX, -RL / 2, RX, RL / 2); route(-RL / 2, -RZ, RL / 2, RZ);        // croix centrale

  // --- sacs de sable aux 4 portes (on contourne) ---
  const sac = new MaillageBoites(2);
  for (const [lx, lz] of [[-RX - 12, -14], [-RX - 12, 14], [RX + 12, -14], [RX + 12, 14]]) { sac.ajouter(lx - 1.5, N0, lz - 0.6, lx + 1.5, N0 + 1.0, lz + 0.6, 0x9a8b62); solide(ctx, W(lx - 1.5), Z(lz - 0.6), W(lx + 1.5), Z(lz + 0.6), N0, N0 + 1.0); occ.push([lx - 2, lz - 1, lx + 2, lz + 1]); }

  // --- 2 grands hangars entrables (long axe nord-sud, porte côté sud) ---
  const MUR = { texture: 'hangar_mur.jpg', metres: 6 }, TOIT = { type: 'voute', h: 4.5, texture: 'hangar_toit.jpg', couleur: 0xffffff };
  for (const [lx, lz, nom] of [[-98, -8, 'Hangar ouest'], [88, -8, 'Hangar est']]) {
    batiment(ctx, { x: W(lx), y: N0, z: Z(lz), W: 24, D: 66, H: 10, rot: 0, porte: { l: 16, h: 8 }, mur: MUR, toit: TOIT, sol: 0x6a6a66, fenetres: false });
    occ.push([lx - 14, lz - 35, lx + 14, lz + 37]);
    zonesButin.push({ x: W(lx), z: Z(lz), rayon: 24, nom: 'Base : ' + nom.toLowerCase() });
    for (const [dx, dz] of [[-6, -22], [6, -10], [-5, 6], [6, 20], [0, 28]]) loot.push({ x: W(lx + dx), y: N0 + 0.05, z: Z(lz + dz), zone: 'Base : ' + nom.toLowerCase() });
    for (const dz of [-24, 0]) { const hx = lx + (dz ? 7 : -7); solide(ctx, W(hx - 2.5), Z(lz + dz - 1.2), W(hx + 2.5), Z(lz + dz + 1.2), N0, N0 + 1.6); const b = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 2.4), mat({ color: 0x6b5a3a })); b.position.set(W(hx), N0 + 0.8, Z(lz + dz)); scene.add(b); }   // palettes de caisses
  }

  // --- dôme radar : socle plein + dôme blanc (décor solide) ---
  {
    const lx = -62, lz = -42;
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 8, 20), mat({ color: 0xd8d8d2 })); socle.position.set(W(lx), N0 + 4, Z(lz)); scene.add(socle);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0xf0f0ec })); dome.position.set(W(lx), N0 + 8, Z(lz)); scene.add(dome);
    solide(ctx, W(lx - 4.6), Z(lz - 4.6), W(lx + 4.6), Z(lz + 4.6), N0, N0 + 14); occ.push([lx - 8, lz - 8, lx + 8, lz + 8]);
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 8), mat({ color: 0x555555 })); g.position.set(W(lx), N0 + 17, Z(lz)); scene.add(g);
  }

  // --- héliport : disque gris, cercle blanc et « H » jaune ---
  {
    const lx = 5, lz = 52, disque = new THREE.Mesh(new THREE.CircleGeometry(15, 40), mat({ color: 0x5f6366 }));
    disque.rotation.x = -Math.PI / 2; disque.position.set(W(lx), N0 + 0.1, Z(lz)); scene.add(disque);
    const anneau = new THREE.Mesh(new THREE.RingGeometry(13, 13.6, 40), mat({ color: 0xf2f2f2 })); anneau.rotation.x = -Math.PI / 2; anneau.position.set(W(lx), N0 + 0.12, Z(lz)); scene.add(anneau);
    const jaune = mat({ color: 0xe3b72a });
    for (const [bx, bz, bw, bd] of [[-3, 0, 1.4, 9], [3, 0, 1.4, 9], [0, 0, 6, 1.4]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), jaune); b.rotation.x = -Math.PI / 2; b.position.set(W(lx + bx), N0 + 0.13, Z(lz + bz)); scene.add(b); }
    occ.push([lx - 16, lz - 16, lx + 16, lz + 16]);
    zonesButin.push({ x: W(lx), z: Z(lz), rayon: 18, nom: 'Base : héliport' });
    for (const [dx, dz] of [[-10, 0], [10, 2], [0, -11]]) loot.push({ x: W(lx + dx), y: N0 + 0.1, z: Z(lz + dz), zone: 'Base : héliport' });
  }

  // --- casernes (4) et entrepôts (3) entrables ---
  const bat = (lx, lz, w, d, h, couleur, toit, nom, zoneNom) => {
    batiment(ctx, { x: W(lx), y: N0, z: Z(lz), W: w, D: d, H: h, rot: 0, porte: { l: 2.4, h: 2.4, dec: -w / 4 }, mur: { couleur }, toit, sol: 0x6a6a66, fenetres: true });
    occ.push([lx - w / 2 - 1, lz - d / 2 - 1, lx + w / 2 + 1, lz + d / 2 + 1]);
    for (const k of [-0.25, 0.25]) loot.push({ x: W(lx + k * w), y: N0 + 0.05, z: Z(lz - d / 4), zone: zoneNom });
  };
  zonesButin.push({ x: W(-10), z: Z(-62), rayon: 40, nom: 'Base : casernes' }, { x: W(10), z: Z(8), rayon: 26, nom: 'Base : entrepôts' });
  for (const lx of [-50, -15, 20, 55]) bat(lx, -62, 26, 11, 3.4, sable, { type: 'plat', couleur: 0x6a6a66 }, 'caserne', 'Base : casernes');
  for (const [lx, lz] of [[-40, 14], [-5, 14], [30, 14]]) bat(lx, lz, 22, 14, 6, olive, { type: 'pignon', h: 2.5, couleur: 0x4a5236 }, 'entrepôt', 'Base : entrepôts');
  // le dépôt (caisse jaune de l'image) : au sud-est, caisse de butin + butin autour
  {
    const lx = 72, lz = 40, c = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 3), mat({ color: 0xe3b72a })); c.position.set(W(lx), N0 + 0.8, Z(lz)); scene.add(c);
    solide(ctx, W(lx - 1.5), Z(lz - 1.5), W(lx + 1.5), Z(lz + 1.5), N0, N0 + 1.6); occ.push([lx - 6, lz - 6, lx + 6, lz + 6]);
    zonesButin.push({ x: W(lx), z: Z(lz), rayon: 14, nom: 'Base : dépôt' });
    for (const [dx, dz] of [[-4, 0], [4, 0], [0, 4], [0, -4], [4, 4]]) loot.push({ x: W(lx + dx), y: N0 + 0.05, z: Z(lz + dz), zone: 'Base : dépôt' });
  }

  // --- 4 miradors (postes de snipers) : pilier plein, plate-forme à 6 m, escalier extérieur de 30 marches ---
  const miradors = [[-120, -68, 1], [120, -68, -1], [-120, 68, 1], [120, 68, -1]];
  for (const [lx, lz, sx] of miradors) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(3, 5.7, 3), mat({ color: 0x8a8a84 })); pil.position.set(W(lx), N0 + 2.85, Z(lz)); scene.add(pil);
    solide(ctx, W(lx - 1.5), Z(lz - 1.5), W(lx + 1.5), Z(lz + 1.5), N0, N0 + 5.7);
    const pf = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 6), mat({ color: 0x6a6a66 })); pf.position.set(W(lx), N0 + 5.85, Z(lz)); scene.add(pf);
    plancher(ctx, W(lx - 3), Z(lz - 3), W(lx + 3), Z(lz + 3), N0 + 6.0);
    // garde-corps (le côté de l'escalier reste ouvert) et toit léger
    for (const [x0, z0, x1, z1] of [[-3, -3, 3, -2.8], [-3, 2.8, 3, 3], [sx > 0 ? -3 : 2.8, -3, sx > 0 ? -2.8 : 3, 3]]) solide(ctx, W(lx + x0), Z(lz + z0), W(lx + x1), Z(lz + z1), N0 + 6.0, N0 + 7.1);
    const toit = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.25, 6.6), mat({ color: olive })); toit.position.set(W(lx), N0 + 9.2, Z(lz)); scene.add(toit);
    for (const [px, pz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), mat({ color: 0x444444 })); p.position.set(W(lx + px), N0 + 7.6, Z(lz + pz)); scene.add(p); }
    // escalier : part du sol, vers le pilier ; l'escalier arrive au bord de la plate-forme
    const ex = lx + sx * (3 + 30 * 0.3);            // bas de l'escalier (30 marches de 0,3 m de profondeur : 9 m)
    escalier(ctx, W(ex), Z(lz), -sx, 0, 30, 0.2, 0.3, 1.6, N0, 0x8a8f95);
    occ.push([Math.min(lx, ex) - 4, lz - 4, Math.max(lx, ex) + 4, lz + 4]);
    loot.push({ x: W(lx), y: N0 + 6.0, z: Z(lz), zone: 'Base : mirador' });
  }
  zonesButin.push({ x: W(0), z: Z(0), rayon: 160, nom: 'Base : miradors' });

  // --- véhicules militaires (décor solide) : camions, jeeps et 2 chars ---
  const vehicules = new MaillageBoites(3);
  const veh = (lx, lz, w, d, h, c) => { vehicules.ajouter(lx - w / 2, N0, lz - d / 2, lx + w / 2, N0 + h, lz + d / 2, c); vehicules.ajouter(lx - w / 2 + 0.3, N0 + h, lz - d / 2 + (d > w ? 0.3 : 0), lx + w / 2 - 0.3, N0 + h + 0.9, lz - d / 2 + (d > w ? d * 0.35 : d * 0.8), c); solide(ctx, W(lx - w / 2), Z(lz - d / 2), W(lx + w / 2), Z(lz + d / 2), N0, N0 + h + 0.9); occ.push([lx - w / 2 - 1, lz - d / 2 - 1, lx + w / 2 + 1, lz + d / 2 + 1]); };
  for (const [lx, lz] of [[-110, 40], [-96, 40], [-82, 40]]) veh(lx, lz, 2.6, 7, 2.4, olive);        // camions
  for (const [lx, lz] of [[100, 40], [112, 44]]) veh(lx, lz, 2.0, 4.2, 1.6, sable);                    // jeeps
  for (const [lx, lz] of [[-30, 52], [38, 56]]) {                                                       // chars
    vehicules.ajouter(lx - 1.8, N0, lz - 3.4, lx + 1.8, N0 + 1.7, lz + 3.4, olive); vehicules.ajouter(lx - 1.4, N0 + 1.7, lz - 1.2, lx + 1.4, N0 + 2.6, lz + 2, olive);
    vehicules.ajouter(lx - 0.15, N0 + 2.0, lz - 6.2, lx + 0.15, N0 + 2.3, lz - 1.2, 0x3e4430);
    solide(ctx, W(lx - 1.8), Z(lz - 3.4), W(lx + 1.8), Z(lz + 3.4), N0, N0 + 2.6); occ.push([lx - 3, lz - 7, lx + 3, lz + 4]);
  }
  for (const m of [sac, vehicules]) { const o = m.construire(mat({ vertexColors: true })); if (o) scene.add(o); }

  // --- apparitions (classique : 8 par camp, face à face : côté ouest / côté est, plus de 200 m d'écart) et butin ---
  const libre = (x, z, r = 1) => !colliders.some((b) => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r && b.min.y < N0 + 1.6 && b.max.y > N0 + 0.2);
  const apparitions = [];
  for (const [sx, base] of [[-1, -125], [1, 125]]) {
    let n = 0;
    for (let j = 0; j < 20 && n < 8; j++) for (let i = 0; i < 2 && n < 8; i++) {
      const x = W(base + (sx < 0 ? 1 : -1) * i * 3.5), z = Z(-30 + j * 3.4);
      if (!libre(x, z)) continue;
      apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const pointsButin = loot.filter((p) => libre(p.x, p.z, 0.3) || p.y > N0 + 1).map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, zone: p.zone }));
  return { apparitions, zonesButin, pointsButin };
}
