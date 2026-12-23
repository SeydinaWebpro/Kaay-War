// La carte « île » (Claude B) : un grand terrain de 380 m x 380 m entouré d'océan, avec la ville au centre.
//   Nord : forêt et camp          Est : port (conteneurs, entrepôts, quai)
//   Sud : base militaire          Ouest : ferme, champs, village et lac
//   Coins : rochers, dépôt de pétrole. Des routes relient tout (4 avenues + une route circulaire).
// Tout est plat (y = 0) : les bots de Claude C marchent sur un sol plat. Les arbres, bâtiments, conteneurs, etc. sont des obstacles.
// Les modèles 3D sont ceux du catalogue ; s'ils manquent, les formes simples (boîtes) restent.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCity } from './city.js';
import { loadModel, MODELS } from './models.js';

export const ILE_DEMI_TAILLE = 190; // l'île va de -190 à +190 (m)
const RING = 124;                   // route circulaire à ±124 m du centre

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createIsland(game, colliders, collision) {
  const scene = game.scene;
  const L = ILE_DEMI_TAILLE;
  const rand = mulberry32(2026);

  // La ville est au centre ; ses points d'apparition sont les premiers (le premier est celui du joueur).
  const city = createCity(game, colliders, collision, { ile: true });
  const spawnPoints = [...city.spawnPoints];

  // ---------- aides ----------
  const materials = new Map();
  const mat = (color, extra = {}) => {
    const key = color + JSON.stringify(extra);
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra }));
    return materials.get(key);
  };
  // Images posées sur les conteneurs et les arbres : dossier public/models/private/textures/ (local, jamais publié).
  // S'il manque une image, les conteneurs gardent leur couleur unie et les arbres restent de simples formes.
  const TEXTURES = './models/private/textures/';
  const textureLoader = new THREE.TextureLoader();
  const chargerImage = (nom) => new Promise((ok, erreur) => textureLoader.load(TEXTURES + nom, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    ok(t);
  }, undefined, erreur));

  // Sol : images qui se répètent (herbe, terre, gravier, sable, asphalte). Tant que l'image n'est pas chargée (ou si elle manque), la couleur unie reste.
  const basesSol = new Map();
  function appliquerSol(materiau, nom, largeur, profondeur, metres = 3, teinte = 0xffffff) {
    if (!basesSol.has(nom)) basesSol.set(nom, chargerImage(nom));
    basesSol.get(nom).then((base) => {
      const t = base.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(largeur / metres, profondeur / metres);
      t.anisotropy = 8;
      t.needsUpdate = true;
      materiau.map = t;
      materiau.color.set(teinte);
      materiau.needsUpdate = true;
    }).catch((e) => console.warn('[sol]', nom, e && e.message));
  }
  const solid = (minX, minZ, maxX, maxZ, height) => {
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, height, maxZ)));
    collision.addBox(minX, minZ, maxX, maxZ, 0, height);
  };
  const shaded = (mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };
  // boîte visible (et obstacle si collide) ; y0 = hauteur du dessous
  const box = (cx, cz, w, h, d, color, { y0 = 0, collide = true, rotY = 0 } = {}) => {
    const mesh = shaded(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)));
    mesh.position.set(cx, y0 + h / 2, cz);
    if (rotY) mesh.rotation.y = rotY;
    scene.add(mesh);
    if (collide) solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0 + h);
    return mesh;
  };
  const plateau = (cx, cz, w, d, y, materiau, ordre = 0) => { // plaque plate avec son propre matériau
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), materiau);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    mesh.renderOrder = ordre;
    scene.add(mesh);
    return mesh;
  };
  const flat = (cx, cz, w, d, y, color, extra = {}) => { // plaque plate posée à plat
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, extra));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const blocked = (x, z, r) => colliders.some((b) => b.max.y > 0.5 && x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r);

  // Modèle 3D : obstacle tout de suite (80 % de l'emprise), modèle dès qu'il est chargé
  const lointains = [];
  function model(id, x, z, degrees, { collide = true, distance = 150 } = {}) {
    const info = MODELS[id];
    if (!info) return;
    const [w, h, d] = info.size;
    const a = (degrees * Math.PI) / 180;
    const hx = ((Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d) / 2) * 0.85;
    const hz = ((Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d) / 2) * 0.85;
    if (collide) solid(x - hx, z - hz, x + hx, z + hz, h);
    loadModel(id)
      .then((m) => {
        m.position.set(x, 0, z);
        m.rotation.y = a;
        m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        scene.add(m);
        if (distance) lointains.push([m, x, z, distance * distance]);
      })
      .catch(() => {
        const mesh = shaded(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(0x777777)));
        mesh.position.set(x, h / 2, z);
        mesh.rotation.y = a;
        scene.add(mesh);
      });
  }

  // ---------- sol, plage, océan ----------
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), mat(0x1f5e8c, { roughness: 0.25, metalness: 0.1 }));
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.35;
  scene.add(ocean);
  // L'île est une dalle : dessus d'herbe à y = -0.12, bords visibles de sable jusque sous l'eau
  const sableMat = new THREE.MeshStandardMaterial({ color: 0xd9c892, roughness: 1 });
  appliquerSol(sableMat, 'sol_sable.jpg', L * 2 + 24, L * 2 + 24, 3);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(L * 2 + 24, 0.5, L * 2 + 24), sableMat);
  slab.position.set(0, -0.12 - 0.25 - 0.02, 0);
  slab.receiveShadow = true;
  scene.add(slab);
  // herbe : l'image de pelouse se répète tous les 3 m ; par-dessus, de grandes taches de teinte cassent la répétition
  const herbeMat = new THREE.MeshStandardMaterial({ color: 0x5d8a3a, roughness: 1 });
  plateau(0, 0, L * 2 - 24, L * 2 - 24, -0.12, herbeMat); // la plage fait 12 m de large sur les 4 côtés
  appliquerSol(herbeMat, 'sol_herbe2.jpg', L * 2 - 24, L * 2 - 24, 4); // vraie pelouse (photo) répétée tous les 4 m
  chargerImage('sol_taches.png').then((t) => {
    plateau(0, 0, L * 2 - 24, L * 2 - 24, -0.118, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1);
  }).catch(() => {});
  // zones de terre ou de gravier (bord irrégulier) posées sur l'herbe : [x, z, largeur, profondeur, image]
  const masque = chargerImage('sol_masque.png');
  const zoneSol = (x, z, w, d, nom) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a7a60, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    appliquerSol(mat, nom, w, d, 3);
    masque.then((m) => { mat.alphaMap = m; mat.needsUpdate = true; plateau(x, z, w, d, -0.11, mat, 2); }).catch(() => {});
  };
  for (const [x, z, w, d, nom] of [
    [142, -142, 125, 108, 'sol_gravier.jpg'], // rochers
    [155, 0, 70, 195, 'sol_gravier.jpg'],     // port
    [0, 158, 155, 70, 'sol_terre.jpg'],       // base militaire
    [149, 159, 80, 68, 'sol_gravier.jpg'],    // dépôt de pétrole
    [-95, -115, 55, 43, 'sol_terre.jpg'],     // camp de chasseurs
    [-140, 55, 88, 88, 'sol_terre.jpg'],      // cour de la ferme
  ]) zoneSol(x, z, w, d, nom);

  // Murs invisibles tout autour : on ne tombe pas à l'eau
  for (const [cx, cz, w, d] of [[0, -(L + 1), L * 2 + 4, 2], [0, L + 1, L * 2 + 4, 2], [-(L + 1), 0, 2, L * 2 + 4], [L + 1, 0, 2, L * 2 + 4]]) {
    solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 8);
  }

  // ---------- routes ----------
  const road = (cx, cz, w, d) => { // bande d'asphalte
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.95 });
    appliquerSol(asphaltMat, 'sol_asphalte_fissures.jpg', w, d, 6); // asphalte avec fissures et rapiéçages
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphaltMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, -0.02, cz);
    m.receiveShadow = true;
    scene.add(m);
  };
  const dashes = []; // [x, z, tourné]
  const lane = (x0, z0, x1, z1, width) => {
    road((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) || width, Math.abs(z1 - z0) || width);
    if (x0 === x1) for (let z = Math.min(z0, z1) + 2; z < Math.max(z0, z1) - 1; z += 6) dashes.push([x0, z, false]);
    else for (let x = Math.min(x0, x1) + 2; x < Math.max(x0, x1) - 1; x += 6) dashes.push([x, z0, true]);
  };
  const CITY = 72, EDGE = L - 12;
  lane(0, -EDGE, 0, -CITY, 14); lane(0, CITY, 0, EDGE, 14); lane(-EDGE, 0, -CITY, 0, 14); lane(CITY, 0, EDGE, 0, 14);
  lane(-RING, -RING, RING, -RING, 8); lane(-RING, RING, RING, RING, 8); lane(-RING, -RING, -RING, RING, 8); lane(RING, -RING, RING, RING, 8);
  if (dashes.length) {
    const dashMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.25, 3), new THREE.MeshBasicMaterial({ color: 0xeeeeee, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), dashes.length);
    const o = new THREE.Object3D();
    dashes.forEach(([x, z, turned], i) => {
      o.position.set(x, -0.005, z);
      o.rotation.set(-Math.PI / 2, 0, turned ? Math.PI / 2 : 0);
      o.updateMatrix();
      dashMesh.setMatrixAt(i, o.matrix);
    });
    dashMesh.frustumCulled = false;
    scene.add(dashMesh);
  }
  // ---------- bordures, trottoirs (quelques centimètres de haut) et voie ferrée ----------
  const TROTTOIR = 1.8; // largeur du trottoir en mètres ; il dépasse de 10 cm au-dessus de l'asphalte
  const dalle = (cx, cz, w, d) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.95 });
    appliquerSol(m, 'sol_trottoir.jpg', w, d, 1.5);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), m);
    mesh.position.set(cx, -0.01, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  const morceaux = (a, b, trous) => { // coupe [a, b] en retirant les intervalles « trous » (croisements de routes)
    let parts = [[a, b]];
    for (const [t0, t1] of trous) {
      parts = parts.flatMap(([p, q]) => (t1 <= p || t0 >= q) ? [[p, q]] : [[p, Math.min(q, t0)], [Math.max(p, t1), q]]).filter(([p, q]) => q - p > 0.5);
    }
    return parts;
  };
  const MOITIE_AVENUE = 7 + TROTTOIR / 2, MOITIE_RING = 4 + TROTTOIR / 2;
  const CROIS = RING + 4 + TROTTOIR; // l'avenue traverse la route circulaire entre ±CROIS
  for (const sg of [-1, 1]) {
    for (const cote of [-1, 1]) {
      // avenues nord-sud (x = 0) et est-ouest (z = 0)
      for (const [a, b] of morceaux(CITY, EDGE, [[RING - 4 - TROTTOIR, CROIS]])) {
        dalle(cote * MOITIE_AVENUE, sg * (a + b) / 2, TROTTOIR, b - a);
        dalle(sg * (a + b) / 2, cote * MOITIE_AVENUE, b - a, TROTTOIR);
      }
      // route circulaire : bord extérieur (cote = 1) et bord intérieur (cote = -1)
      const demi = RING + cote * 4;
      for (const [a, b] of morceaux(-demi, demi, [[-(7 + TROTTOIR), 7 + TROTTOIR]])) {
        dalle((a + b) / 2, sg * (RING + cote * MOITIE_RING), b - a, TROTTOIR); // côtés nord et sud
        dalle(sg * (RING + cote * MOITIE_RING), (a + b) / 2, TROTTOIR, b - a); // côtés ouest et est
      }
    }
  }
  // voie ferrée du port, sous les wagons (x = 108)
  const railsMat = new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  chargerImage('sol_rails.jpg').then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 72 / 5.6); // 3,6 m de large, un motif tous les 5,6 m
    railsMat.map = t; railsMat.color.set(0xffffff); railsMat.needsUpdate = true;
  }).catch((e) => console.warn('[rails]', e && e.message));
  plateau(108, 0, 3.6, 72, -0.085, railsMat, 3);
  const onRoad = (x, z, margin = 0) =>
    Math.abs(x) < 8 + margin || Math.abs(z) < 8 + margin || Math.abs(Math.abs(x) - RING) < 5 + margin || Math.abs(Math.abs(z) - RING) < 5 + margin;

  // ---------- zone EST : le port ----------
  // Variantes de conteneurs : [couleur unie, image du côté long, image du bout (portes)]
  const conteneurGeo = new THREE.BoxGeometry(2.4, 2.6, 6);
  const VARIANTES = [
    [0x8a3a2f, 'rouge'], [0x2f5f8a, 'bleu'], [0x3f6f3a, 'vert'], [0xa8842a, 'jaune'], [0x2f4f7a, 'cma'], [0xb08a2a, 'msc'],
    [0xb5632a, 'orange'], [0x6b6b72, 'gris'], [0x2f7f8a, 'cyan'], [0x7a4a2a, 'brun'],
  ].map(([couleur, nom]) => {
    // ordre des faces d'une boîte : +x, -x, dessus, dessous, +z, -z
    const flanc = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8 });
    const toit = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8 });
    const portes = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.8 });
    chargerImage('container_' + nom + '_cote.jpg').then((t) => { flanc.map = t; flanc.color.set(0xffffff); flanc.needsUpdate = true; }).catch(() => {});
    chargerImage('container_' + nom + '_bout.jpg').then((t) => { portes.map = t; portes.color.set(0xffffff); portes.needsUpdate = true; }).catch(() => {});
    return [flanc, flanc, toit, toit, portes, portes];
  });
  const container = (cx, cz, along, stacks) => { // un conteneur 2,4 x 6 m (along 'z' ou 'x'), empilé sur 1 à 2 niveaux
    const w = along === 'z' ? 2.4 : 6, d = along === 'z' ? 6 : 2.4;
    const materiaux = VARIANTES[Math.floor(rand() * VARIANTES.length)];
    for (let k = 0; k < stacks; k++) {
      const mesh = shaded(new THREE.Mesh(conteneurGeo, materiaux));
      mesh.position.set(cx, k * 2.6 + 1.3, cz);
      if (along === 'x') mesh.rotation.y = Math.PI / 2;
      scene.add(mesh);
    }
    solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, stacks * 2.6);
  };
  for (const bx of [140, 162]) {
    for (const bz of [-62, -36, 14, 40]) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) container(bx + i * 2.9, bz + j * 6.3, 'z', rand() < 0.45 ? 2 : 1);
    }
  }
  box(L - 7, 0, 14, 0.3, 150, 0x8c8c86, { y0: -0.1, collide: false }); // quai (14 m, sur la plage)
  model('warehouse', 100, -45, 90); model('warehouse', 100, 45, 90);
  model('railway_tank', 108, -22, 0); model('railway_tank', 108, 22, 0);
  model('peterbilt_truck', 132, -30, 0); model('citroen_t45_truck', 132, 36, 180);
  model('ship_support_mbk161', L + 14, -40, 90, { collide: false }); // navire amarré au quai, dans l'eau

  // ---------- zone SUD : la base militaire (x -60..60, z 132..184) ----------
  const FENCE = 0x6c6f72;
  const BZ0 = 132, BZ1 = 184, BX = 60;
  box(0, BZ1, BX * 2, 2.2, 0.4, FENCE); // clôture : fond, côtés, devant avec portail au centre (avenue)
  box(-BX, (BZ0 + BZ1) / 2, 0.4, 2.2, BZ1 - BZ0, FENCE); box(BX, (BZ0 + BZ1) / 2, 0.4, 2.2, BZ1 - BZ0, FENCE);
  box(-33, BZ0, 54, 2.2, 0.4, FENCE); box(33, BZ0, 54, 2.2, 0.4, FENCE); // portail : 12 m libres au centre (l'avenue)
  for (const [tx, tz] of [[-BX + 2, BZ0 + 2], [BX - 2, BZ0 + 2], [-BX + 2, BZ1 - 2], [BX - 2, BZ1 - 2]]) { // miradors
    box(tx, tz, 3, 7, 3, 0x5a5f55);
    box(tx, tz, 5, 0.4, 5, 0x3d4238, { y0: 7, collide: false });
    box(tx, tz, 3.6, 2, 3.6, 0x4a5043, { y0: 7.4, collide: false });
  }
  for (const [bx, bz] of [[-36, 150], [-36, 168], [36, 150], [36, 168]]) { // casernes
    box(bx, bz, 20, 4, 8, 0x5a6b45);
    box(bx, bz, 21, 0.4, 9, 0x3a4430, { y0: 4, collide: false });
  }
  for (const [tx, tz] of [[-16, 176], [16, 176], [-16, 140], [16, 140]]) box(tx, tz, 4, 2.4, 6, 0x8b7d4e); // tentes
  for (const [sx, sz, w, d] of [[-9, 134, 4, 0.9], [9, 134, 4, 0.9], [-12, 138, 0.9, 4], [12, 138, 0.9, 4]]) box(sx, sz, w, 1.1, d, 0x8b7355); // sacs de sable
  model('military_truck', -12, 150, 0); model('military_truck', 12, 152, 180); model('military_car', -14, 162, 90); model('military_car', 14, 164, 270);
  model('harrier_av8b', 0, 172, 90);
  model('himars_m142', -48, 142, 0); // lourd : n'apparaît que si le modèle est dans le catalogue

  // ---------- zone OUEST : ferme, champs, village, lac ----------
  const fields = [[-150, -50, 0x7d9a3c], [-110, -50, 0xb59a3a], [-150, -10, 0x6a8a3c], [-110, -10, 0x8a7a3a]];
  const teintesChamps = [0xffffff, 0xd6c9a0, 0xa9c27a, 0xc8b078];
  fields.forEach(([fx, fz], i) => {
    const champ = new THREE.MeshStandardMaterial({ color: fields[i][2], roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    appliquerSol(champ, 'sol_terre.jpg', 36, 30, 3, teintesChamps[i % teintesChamps.length]);
    plateau(fx, fz, 36, 30, -0.09, champ, 3);
  });
  box(-150, 38, 16, 8, 11, 0xa03a2a); box(-150, 38, 17.5, 0.5, 12.5, 0x3a2a24, { y0: 8, collide: false }); // grange
  for (const [hx, hz] of [[-120, 50], [-120, 72]]) { box(hx, hz, 10, 4.5, 8, 0xd8c9a0); box(hx, hz, 11, 0.5, 9, 0x7a3a2a, { y0: 4.5, collide: false }); } // maisons
  for (const [sx, sz] of [[-170, 30], [-170, 44]]) box(sx, sz, 4.4, 10, 4.4, 0xb8b8b0); // silos
  for (let i = 0; i < 14; i++) box(-170 + rand() * 80, -60 + rand() * 60, 1.8, 1.2, 1.2, 0xc8a84a, { rotY: rand() * 3 }); // bottes de foin (couverture)
  model('wooden_village', -150, 85, 0);
  // ---------- ajouts B28 (modèles Google Drive) ----------
  model('water_tower_building', -75, 62, 0);               // maison à château d'eau (centre-ouest)
  model('lockers_row', -38, 138, 0); model('lockers_row', 38, 138, 180); // casiers de la base
  for (const bx of [-9, 9]) model('concrete_barrier', bx, 131, 0);        // barrières de part et d'autre du portail
  model('concrete_barrier', 99, -3, 90); model('concrete_barrier', 99, 3, 90);
  model('plymouth_volaire', -121, -60, 0); model('dodge_challenger', -127, -30, 5);
  model('cyberpunk_togg', 121, 92, 180); model('scifi_buggy', -97, -100, 40);
  model('inflatable_dinghy', -99, 132, 100);
  // lac au sud-ouest
  const LAKE = [-130, 140, 56, 36];
  const riveMat = new THREE.MeshStandardMaterial({ color: 0xd9c892, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  appliquerSol(riveMat, 'sol_sable.jpg', LAKE[2] + 8, LAKE[3] + 8, 3);
  plateau(LAKE[0], LAKE[1], LAKE[2] + 8, LAKE[3] + 8, -0.1, riveMat, 3);
  flat(LAKE[0], LAKE[1], LAKE[2], LAKE[3], -0.07, 0x2d6fa3, { roughness: 0.1, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  solid(LAKE[0] - LAKE[2] / 2, LAKE[1] - LAKE[3] / 2, LAKE[0] + LAKE[2] / 2, LAKE[1] + LAKE[3] / 2, 4);

  // ---------- coins : rochers (NE) et dépôt de pétrole (SE) ----------
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < 16; i++) {
    const x = 105 + rand() * 70, z = -175 + rand() * 60;
    const rx = 2 + rand() * 3, ry = 1.5 + rand() * 3, rz = 2 + rand() * 3;
    if (blocked(x, z, Math.max(rx, rz))) continue;
    const rock = shaded(new THREE.Mesh(rockGeo, mat(0x80807a + Math.floor(rand() * 0x151515))));
    rock.scale.set(rx, ry, rz);
    rock.position.set(x, ry * 0.55, z);
    rock.rotation.y = rand() * 3;
    scene.add(rock);
    solid(x - rx * 0.8, z - rz * 0.8, x + rx * 0.8, z + rz * 0.8, ry * 1.4);
  }
  const tankGeo = new THREE.CylinderGeometry(6, 6, 8, 16);
  for (const [tx, tz] of [[140, 150], [158, 150], [140, 168], [158, 168]]) {
    const tank = shaded(new THREE.Mesh(tankGeo, mat(0xc9ccc9, { metalness: 0.3 })));
    tank.position.set(tx, 4, tz);
    scene.add(tank);
    solid(tx - 5.6, tz - 5.6, tx + 5.6, tz + 5.6, 8);
  }
  box(149, 159, 30, 0.6, 0.6, 0x7a4a2a, { y0: 1.2, collide: false });

  // ---------- passants et décor vivant ----------
  const PASSANTS = [
    ['futuristic_soldier', -20, 146, 180], ['red_moon_sniper', 22, 146, 180], ['scifi_warrior_armor', 0, 138, 0], ['futuristic_soldier', -30, 176, 90],
    ['hazmat_suit', 150, 140, 90], ['biker', 125, 20, 270], ['fashionable_girl', -135, 60, 90], ['teenager_hoodie', -118, 62, 0],
    ['male_base_mesh', -100, 45, 270], ['biker', 0, -118, 0],
  ];
  for (const [id, x, z, deg] of PASSANTS) if (MODELS[id] && !blocked(x, z, 0.8)) model(id, x, z, deg, { distance: 120 });

  // camp de chasseurs au nord-ouest, dans une clairière (posé avant les arbres)
  for (const [tx, tz] of [[-95, -112], [-88, -118], [-102, -118]]) box(tx, tz, 3.6, 2.2, 3, 0x5a6b45);
  box(-95, -122, 1.2, 0.5, 1.2, 0xd8782a, { collide: false });

  // ---------- poteaux électriques (image en deux plans croisés) et fils ----------
  const poteaux = []; // [x, z]
  const lignes = []; // suites de poteaux reliés par des fils
  const ligne = (points) => {
    const ok = points.filter(([x, z]) => !blocked(x, z, 0.8));
    if (ok.length < 2) return;
    ok.forEach(([x, z]) => { poteaux.push([x, z]); solid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 9); });
    lignes.push(ok);
  };
  const BORD = RING + 4 + TROTTOIR + 1.5; // juste après le trottoir de la route circulaire
  const pas = [];
  for (let v = -108; v <= 108; v += 36) if (Math.abs(v) > 12) pas.push(v);
  ligne(pas.map((z) => [-BORD, z])); ligne(pas.map((z) => [BORD, z]));
  ligne(pas.map((x) => [x, -BORD])); ligne(pas.map((x) => [x, BORD]));
  if (poteaux.length) {
    chargerImage('poteau.png').then((texture) => {
      const ratio = texture.image.width / texture.image.height;
      const plan = new THREE.PlaneGeometry(ratio, 1); plan.translate(0, 0.5, 0);
      const croix = new THREE.PlaneGeometry(ratio, 1); croix.translate(0, 0.5, 0); croix.rotateY(Math.PI / 2);
      const maillage = new THREE.InstancedMesh(mergeGeometries([plan, croix]), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide }), poteaux.length);
      const o = new THREE.Object3D();
      poteaux.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.setScalar(9.5); o.updateMatrix(); maillage.setMatrixAt(i, o.matrix); });
      maillage.frustumCulled = false;
      scene.add(maillage);
    }).catch((e) => console.warn('[poteaux]', e && e.message));
    const sommets = []; // paires de points : un segment de fil
    for (const pts of lignes) {
      for (let k = 0; k + 1 < pts.length; k++) {
        const [x0, z0] = pts[k], [x1, z1] = pts[k + 1];
        for (const [h, decal] of [[8.9, -0.5], [8.9, 0.5], [7.6, 0]]) {
          const nx = Math.abs(x1 - x0) < 0.1 ? decal : 0, nz = Math.abs(z1 - z0) < 0.1 ? decal : 0; // fils côte à côte, de part et d'autre du poteau
          let prec = null;
          for (let t = 0; t <= 8; t++) {
            const u = t / 8, pt = [x0 + (x1 - x0) * u + nx, h - 1.2 * Math.sin(Math.PI * u), z0 + (z1 - z0) * u + nz];
            if (prec) sommets.push(...prec, ...pt);
            prec = pt;
          }
        }
      }
    }
    const geoFils = new THREE.BufferGeometry();
    geoFils.setAttribute('position', new THREE.Float32BufferAttribute(sommets, 3));
    const fils = new THREE.LineSegments(geoFils, new THREE.LineBasicMaterial({ color: 0x1a1a1a }));
    fils.frustumCulled = false;
    scene.add(fils);
  }

  // ---------- tonneaux rouillés (cylindres avec la photo d'un vrai tonneau) ----------
  const tonneauMat = new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.85, metalness: 0.3 });
  chargerImage('tonneau.jpg').then((t) => { tonneauMat.map = t; tonneauMat.color.set(0xffffff); tonneauMat.needsUpdate = true; }).catch(() => {});
  const tonneauGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14);
  const tonneaux = (ax, az, nombre) => {
    for (let n = 0, essais = 0; n < nombre && essais < 40; essais++) {
      const x = ax + (rand() - 0.5) * 4, z = az + (rand() - 0.5) * 4;
      if (blocked(x, z, 0.7) || onRoad(x, z, 1)) continue;
      const m = shaded(new THREE.Mesh(tonneauGeo, tonneauMat));
      m.position.set(x, 0.45, z); m.rotation.y = rand() * 6.28;
      scene.add(m);
      solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0.9);
      n++;
    }
  };
  for (const [x, z, n] of [[135, -82, 5], [135, 72, 4], [172, -80, 4], [-52, 140, 4], [52, 140, 4], [148, 148, 6], [-88, -104, 3], [-138, 72, 4], [100, -62, 3]]) tonneaux(x, z, n);

  // ---------- forêt (InstancedMesh : 2 objets pour des centaines d'arbres) ----------
  const reserve = []; // endroits à laisser libres (apparitions du joueur et des bots)
  const CANDIDATES = [
    // nord (forêt et camp)
    [-100, -120], [-40, -140], [30, -100], [80, -150], [150, -100], [-150, -100], [60, -125], [-70, -95], [10, -165], [-120, -160],
    // est (port)
    [130, -70], [130, 0], [128, 60], [112, -25], [112, 25], [175, -70], [178, 40],
    // sud (base militaire)
    [-20, 156], [20, 158], [0, 145], [-50, 160], [50, 160], [-30, 125], [30, 125],
    // ouest (fermes, village, lac)
    [-130, 0], [-100, 20], [-165, -30], [-135, 100], [-100, 100], [-95, 60], [-170, 70], [-105, 150], [-125, 100],
    // coins
    [120, -150], [165, 120], [-165, -150], [-170, 160],
  ];
  CANDIDATES.forEach(([x, z]) => reserve.push([x, z]));
  const trunks = [], crowns = [];
  const spots = new Map();
  const cellKey = (x, z) => Math.round(x / 6) + ',' + Math.round(z / 6);
  const TREE_ZONES = [[-L + 8, -L + 8, L - 8, -84, 1 / 70], [-L + 8, -84, -92, 90, 1 / 400], [-L + 8, 90, -150, L - 8, 1 / 250], [92, 74, L - 8, L - 8, 1 / 600]];
  for (const [x0, z0, x1, z1, density] of TREE_ZONES) {
    const count = Math.floor((x1 - x0) * (z1 - z0) * density);
    for (let n = 0; n < count; n++) {
      const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0);
      if (onRoad(x, z, 4) || blocked(x, z, 2.2) || reserve.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < 4)) continue;
      if (x > 100 && x < 178 && z > -176 && z < -110) continue; // rochers
      if (Math.hypot(x + 130, z - 140) < 48) continue;          // lac
      const key = cellKey(x, z);
      if (spots.has(key)) continue;
      spots.set(key, true);
      const s = 0.8 + rand() * 0.7;
      trunks.push([x, z, s]);
      crowns.push([x, z, s, rand()]);
    }
  }
  // Les troncs sont des obstacles tout de suite. Visuellement : arbres en images (deux plans croisés) si les images sont là, sinon formes simples.
  for (const [x, z, s] of trunks) solid(x - 0.4 * s, z - 0.4 * s, x + 0.4 * s, z + 0.4 * s, 8);
  function arbresFormesSimples() {
    const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.42, 3, 6), mat(0x6b4a2e), trunks.length);
    const crownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 6.5, 7), mat(0xffffff), crowns.length);
    trunkMesh.castShadow = crownMesh.castShadow = true;
    const o = new THREE.Object3D();
    const green = new THREE.Color();
    trunks.forEach(([x, z, s], i) => {
      o.position.set(x, 1.5 * s, z);
      o.scale.set(s, s, s);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      trunkMesh.setMatrixAt(i, o.matrix);
      const [cx, cz, cs, t] = crowns[i];
      o.position.set(cx, 3 * cs + 3.2 * cs, cz);
      o.updateMatrix();
      crownMesh.setMatrixAt(i, o.matrix);
      green.setHSL(0.27 + t * 0.06, 0.45, 0.2 + t * 0.12);
      crownMesh.setColorAt(i, green);
    });
    trunkMesh.frustumCulled = crownMesh.frustumCulled = false;
    scene.add(trunkMesh, crownMesh);
  }
  function arbresEnImages(images) {
    const o = new THREE.Object3D();
    images.forEach((texture, variante) => {
      const ratio = texture.image.width / texture.image.height;
      const plan = new THREE.PlaneGeometry(ratio, 1);
      plan.translate(0, 0.5, 0); // le pied de l'arbre est en bas de l'image
      const croix = new THREE.PlaneGeometry(ratio, 1);
      croix.translate(0, 0.5, 0);
      croix.rotateY(Math.PI / 2);
      const liste = trunks.filter((_, i) => i % images.length === variante);
      const maillage = new THREE.InstancedMesh(mergeGeometries([plan, croix]), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
      const teinte = new THREE.Color();
      liste.forEach(([x, z, s], i) => {
        o.position.set(x, 0, z);
        o.rotation.set(0, rand() * Math.PI, 0);
        const haut = s * (6 + rand() * 6.5); // hauteur : 5 à 13 m, chaque arbre a sa taille
        o.scale.set(haut * (0.8 + rand() * 0.45), haut, haut * (0.8 + rand() * 0.45)); // plus ou moins large
        o.updateMatrix();
        maillage.setMatrixAt(i, o.matrix);
        teinte.setHSL(0.02 * (rand() - 0.5), 0.1 * rand(), 0.78 + rand() * 0.22); // petite variation de ton
        maillage.setColorAt(i, teinte);
      });
      maillage.frustumCulled = false;
      scene.add(maillage);
    });
  }
  if (trunks.length) {
    const NOMS_ARBRES = ['arbre_rose', 'arbre_1', 'arbre_2', 'arbre_a_automne', 'arbre_a_clair', 'arbre_a_sombre', 'arbre_b_automne', 'arbre_b_clair', 'arbre_b_sombre'];
    // chaque image absente est simplement ignorée ; s'il n'y en a aucune, on garde les formes simples
    Promise.all(NOMS_ARBRES.map((n) => chargerImage(n + '.png').catch(() => null))).then((liste) => {
      const ok = liste.filter(Boolean);
      if (ok.length) arbresEnImages(ok); else arbresFormesSimples();
    });
  }

  // ---------- herbe : petites touffes (image) éparpillées sur toute l'île, par carrés de 60 m (on ne dessine que ceux qu'on voit) ----------
  // Désactivées par défaut (le sol en image suffit) : ?touffes=1 dans l'adresse du jeu pour les ajouter.
  const HERBE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('touffes') === '1';
  function herbe(images) {
    const CARRE = 60, par = new Map();
    const lac = (x, z) => Math.abs(x - LAKE[0]) < LAKE[2] / 2 + 6 && Math.abs(z - LAKE[1]) < LAKE[3] / 2 + 6;
    for (let x = -L + 14; x < L - 14; x += 2) {
      for (let z = -L + 14; z < L - 14; z += 2) {
        if (rand() > 0.5) continue; // une touffe pour 4 m² environ
        const px = x + (rand() - 0.5) * 2, pz = z + (rand() - 0.5) * 2;
        if ((Math.abs(px) < 76 && Math.abs(pz) < 76) || onRoad(px, pz, 1.5) || lac(px, pz) || blocked(px, pz, 0.8)) continue;
        if (px > 170 && Math.abs(pz) < 78) continue; // quai
        const cle = Math.floor((px + L) / CARRE) + ',' + Math.floor((pz + L) / CARRE);
        if (!par.has(cle)) par.set(cle, []);
        par.get(cle).push([px, pz]);
      }
    }
    const o = new THREE.Object3D();
    const teinte = new THREE.Color();
    images.forEach((texture, variante) => {
      const ratio = texture.image.width / texture.image.height;
      const plan = new THREE.PlaneGeometry(ratio, 1);
      plan.translate(0, 0.5, 0);
      const croix = new THREE.PlaneGeometry(ratio, 1);
      croix.translate(0, 0.5, 0);
      croix.rotateY(Math.PI / 2);
      const geometrie = mergeGeometries([plan, croix]);
      const materiau = new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide });
      for (const liste of par.values()) {
        const miens = liste.filter((_, i) => i % images.length === variante);
        if (!miens.length) continue;
        const maillage = new THREE.InstancedMesh(geometrie, materiau, miens.length);
        miens.forEach(([x, z], i) => {
          o.position.set(x, -0.12, z);
          o.rotation.set(0, rand() * Math.PI, 0);
          o.scale.setScalar(0.55 + rand() * 0.55); // hauteur de 0,55 à 1,1 m
          o.updateMatrix();
          maillage.setMatrixAt(i, o.matrix);
          teinte.setHSL(0.24 + rand() * 0.05, 0.45 + rand() * 0.2, 0.62 + rand() * 0.25);
          maillage.setColorAt(i, teinte); // un peu de variété de vert
        });
        maillage.computeBoundingSphere();
        scene.add(maillage);
      }
    });
  }
  if (HERBE) Promise.all(['herbe_1.png', 'herbe_2.png', 'herbe_3.png'].map(chargerImage)).then(herbe).catch((e) => console.warn('[herbe]', e.message));

  // ---------- points d'apparition : on garde ceux qui sont libres ----------
  for (const [x, z] of CANDIDATES) if (!blocked(x, z, 1.0)) spawnPoints.push(new THREE.Vector3(x, 0, z));

  // ---------- mise à jour : ville (ciel, ombres, objets lointains) + objets lointains de l'île ----------
  let temps = 0;
  return {
    spawnPoints,
    update(dt) {
      city.update(dt);
      temps += dt;
      if (temps > 0.3 && game.camera) {
        temps = 0;
        const c = game.camera.position;
        for (const [m, x, z, d2] of lointains) m.visible = !!game.vueLibre || (x - c.x) ** 2 + (z - c.z) ** 2 < d2;
      }
    },
  };
}
