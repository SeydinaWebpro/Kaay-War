// La carte « île » (Claude B) : un grand terrain de 380 m x 380 m entouré d'océan, avec la ville au centre.
//   Nord : forêt et camp          Est : port (conteneurs, entrepôts, quai)
//   Sud : base militaire          Ouest : ferme, champs, village et lac
//   Coins : rochers, dépôt de pétrole. Des routes relient tout (4 avenues + une route circulaire).
// Tout est plat (y = 0) : les bots de Claude C marchent sur un sol plat. Les arbres, bâtiments, conteneurs, etc. sont des obstacles.
// Les modèles 3D sont ceux du catalogue ; s'ils manquent, les formes simples (boîtes) restent.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCity, PASSANTS as PASSANTS_VILLE, EN_RESERVE } from './city.js';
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
  // La pelouse n'a plus un bord droit : sa limite avec la plage ondule (herbe qui déborde ici, sable qui avance là)
  {
    const H = L - 12, PAR = 400, P = H * 8, pts = [];
    for (let i = 0; i < PAR; i++) {
      const s = (i / PAR) * P, c = s / P * Math.PI * 2;
      let x, z;
      const q = (i / PAR) * 4, f = q - Math.floor(q) , u = (f * 2 - 1) * H;
      if (q < 1) { x = u; z = -H; } else if (q < 2) { x = H; z = u; } else if (q < 3) { x = -u; z = H; } else { x = -H; z = -u; }
      const n = 2.6 * Math.sin(c * 24 + 1) + 1.9 * Math.sin(c * 53 + 4) + 1.2 * Math.sin(c * 111 + 2) + 0.7 * Math.sin(c * 210);
      const d = Math.max(-4.5, Math.min(7, 1.5 + n));
      const m = Math.max(Math.abs(x), Math.abs(z));
      pts.push([x + (x / m) * d, z + (z / m) * d]);
    }
    const pos = new Float32Array((PAR + 1) * 3), uv = new Float32Array((PAR + 1) * 2), idx = [];
    const W = L * 2 - 24;
    pts.forEach(([x, z], i) => { pos.set([x, -0.12, z], (i + 1) * 3); uv.set([x / W + 0.5, z / W + 0.5], (i + 1) * 2); });
    pos.set([0, -0.12, 0], 0); uv.set([0.5, 0.5], 0);
    for (let i = 0; i < PAR; i++) idx.push(0, 1 + ((i + 1) % PAR), 1 + i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); if (g.computeVertexNormals) g.computeVertexNormals();
    herbeMat.side = THREE.DoubleSide;
    const herbeMesh = new THREE.Mesh(g, herbeMat);
    herbeMesh.receiveShadow = true;
    scene.add(herbeMesh);
  }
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
  let masquerTirets = () => {}; // les tirets blancs disparaissent quand l'image de route (avec ses lignes) est chargée
  const road = (cx, cz, w, d) => { // bande de route
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.95 });
    appliquerSol(asphaltMat, 'sol_asphalte_fissures.jpg', w, d, 6); // en attendant l'image de route : asphalte fissuré
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphaltMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, -0.02, cz);
    m.receiveShadow = true;
    scene.add(m);
    // la vraie route (photo) : bandes de rive, double ligne jaune ; un motif fait environ 0,69 x la largeur de la route
    const surX = w > d, largeur = surX ? d : w, longueur = surX ? w : d;
    chargerImage(surX ? 'route_x.jpg' : 'route_z.jpg').then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      const n = longueur / (largeur * 0.687);
      if (surX) t.repeat.set(n, 1); else t.repeat.set(1, n);
      asphaltMat.map = t; asphaltMat.color.set(0xffffff); asphaltMat.needsUpdate = true;
      masquerTirets();
    }).catch(() => {});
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
    masquerTirets = () => { dashMesh.visible = false; };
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
  // ----- aides pour monter : sols plats (on peut marcher dessus) et escaliers -----
  const plancher = (x0, z0, x1, z1, y) => { collision.addFloor(x0, z0, x1, z0, x1, z1, y); collision.addFloor(x0, z0, x1, z1, x0, z1, y); };
  // escalier : n marches de profondeur p, hauteur h chacune ; il part de (x, z) et monte dans la direction (dx, dz) (-1, 0 ou 1) ; largeur l
  const escalier = (x, z, dx, dz, n, h, p, l, couleur = 0x7d7d78, visible = true) => {
    for (let k = 0; k < n; k++) {
      const cx = x + dx * (k + 0.5) * p, cz = z + dz * (k + 0.5) * p;
      const w = dx ? p : l, d = dz ? p : l, top = (k + 1) * h;
      if (visible) { const m = shaded(new THREE.Mesh(new THREE.BoxGeometry(w, top, d), mat(couleur))); m.position.set(cx, top / 2, cz); scene.add(m); }
      solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, top);
      plancher(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, top);
    }
  };
  // affiches (portraits) collées sur les côtés des conteneurs et des hangars
  const affiches = [];
  const AFFICHES = ['affiche_1.jpg', 'affiche_2.jpg', 'affiche_3.jpg', 'affiche_4.jpg', 'affiche_5.jpg', 'affiche_6.jpg'];
  const afficheMats = AFFICHES.map(() => null);
  let afficheNum = 0;
  const poserAffiche = (x, y, z, rotY, hauteur = 2.0) => { // x,y,z : centre ; rotY : orientation de la face
    const k = afficheNum++ % AFFICHES.length;
    affiches.push([k, x, y, z, rotY, hauteur]);
  };
  const conteneursMontables = []; // [cx, cz, hauteur du toit]
  const container = (cx, cz, along, stacks, { affiche = false } = {}) => { // un conteneur 2,4 x 6 m (along 'z' ou 'x'), empilé sur 1 à 2 niveaux
    const w = along === 'z' ? 2.4 : 6, d = along === 'z' ? 6 : 2.4;
    const materiaux = VARIANTES[Math.floor(rand() * VARIANTES.length)];
    for (let k = 0; k < stacks; k++) {
      const mesh = shaded(new THREE.Mesh(conteneurGeo, materiaux));
      mesh.position.set(cx, k * 2.6 + 1.3, cz);
      if (along === 'x') mesh.rotation.y = Math.PI / 2;
      scene.add(mesh);
    }
    solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, stacks * 2.6);
    plancher(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, stacks * 2.6); // on peut marcher sur le toit
    if (affiche) { const sg = rand() < 0.5 ? -1 : 1; poserAffiche(cx + sg * (w / 2 + 0.03), 1.45, cz + (rand() - 0.5) * 2, sg > 0 ? Math.PI / 2 : -Math.PI / 2); }
    return [cx, cz, stacks * 2.6];
  };
  // le port : 2 groupes de blocs de 3 x 3 conteneurs, 2 m d'espace entre eux ; certains sont à 2 niveaux
  const BLOCS_Z = [-86, -54, 8, 40];
  let nBloc = 0;
  for (const bx of [140, 162]) {
    for (const bz of BLOCS_Z) {
      nBloc++;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const x = bx + i * 4.4, z = bz + j * 8 + 3;
        const double = rand() < 0.3 && !(j === 2);          // la rangée du bout reste à 1 niveau (on y monte)
        const info = container(x, z, 'z', double ? 2 : 1, { affiche: rand() < 0.35 });
        // rampe à l'extrémité de la rangée du bout : un conteneur penché + marches, pour monter sur le toit (colonnes de gauche et de droite)
        if (j === 2 && i !== 1) {
          const zb = z + 3, h = 2.6, run = 5.8, ang = Math.atan2(h, run);
          const long = Math.hypot(run, h);
          const penche = shaded(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, long), VARIANTES[(nBloc + i) % VARIANTES.length][0]));
          penche.rotation.x = ang;                         // la plaque monte vers le toit du conteneur
          penche.position.set(x, h / 2 - 0.1, zb + run / 2);
          scene.add(penche);
          // marches invisibles sous la rampe : elles portent le joueur (le sol doit être plat pour la collision)
          escalier(x, zb + run, 0, -1, 6, h / 6, run / 6, 2.2, 0x55585c, false);
        }
        conteneursMontables.push(info);
      }
    }
  }
  box(L - 7, 0, 14, 0.3, 150, 0x8c8c86, { y0: -0.1, collide: false }); // quai (14 m, sur la plage)
  // hangars : bardage gris, base en briques, toit nervuré. On peut ENTRER : grande porte ouverte (8 m x 4,6 m) sur la face +z (avant rotation).
  const murFace = (largeur, hauteur) => { const m = new THREE.MeshStandardMaterial({ color: 0x555b62, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide }); appliquerSol(m, 'hangar_mur.jpg', largeur, hauteur, 4); return m; };
  const HW = 24, HD = 32; // taille des hangars (x, z)
  const hangar = (cx, cz, W, D, rotY) => {
    const g = new THREE.Group();
    const WH = 6, H = 3.2, E = 0.4, PORTE = 8, PH = 4.6;
    const sens = rotY === 0 ? 1 : -1;                       // rotation de 180 degrés : x et z inversés
    const dur = (lx0, lz0, lx1, lz1, yMin, yMax) => {         // obstacle en repère local -> monde
      const xa = cx + sens * lx0, xb = cx + sens * lx1, za = cz + sens * lz0, zb = cz + sens * lz1;
      const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = Math.min(za, zb), z1 = Math.max(za, zb);
      if (yMin <= 0) solid(x0, z0, x1, z1, yMax); else collision.addBox(x0, z0, x1, z1, yMin, yMax);
    };
    const brique = new THREE.MeshStandardMaterial({ color: 0xa8664a, roughness: 0.95 }); appliquerSol(brique, 'sol_paves.jpg', 6, 1.5, 1.6);
    const mur = (lx0, lz0, lx1, lz1) => {                     // un pan de mur plein de hauteur WH (+ base en briques)
      const w = Math.abs(lx1 - lx0), d = Math.abs(lz1 - lz0), mx = (lx0 + lx1) / 2, mz = (lz0 + lz1) / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, WH, d), murFace(Math.max(w, d), WH));
      m.position.set(mx, WH / 2, mz); shaded(m); g.add(m);
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 1.5, d + 0.12), brique); base.position.set(mx, 0.75, mz); shaded(base); g.add(base);
      dur(lx0, lz0, lx1, lz1, 0, WH);
    };
    mur(-W / 2, -D / 2, W / 2, -D / 2 + E);                    // fond
    mur(-W / 2, -D / 2, -W / 2 + E, D / 2);                    // côté gauche
    mur(W / 2 - E, -D / 2, W / 2, D / 2);                      // côté droit
    mur(-W / 2, D / 2 - E, -PORTE / 2, D / 2);                 // façade, à gauche de la porte
    mur(PORTE / 2, D / 2 - E, W / 2, D / 2);                   // façade, à droite de la porte
    const lin = new THREE.Mesh(new THREE.BoxGeometry(PORTE, WH - PH, E), murFace(PORTE, WH - PH));   // linteau au-dessus de la porte
    lin.position.set(0, PH + (WH - PH) / 2, D / 2 - E / 2); shaded(lin); g.add(lin);
    dur(-PORTE / 2, D / 2 - E, PORTE / 2, D / 2, PH, WH);
    // portes coulissantes ouvertes : deux vantaux repoussés contre la façade
    const porteMat = new THREE.MeshStandardMaterial({ color: 0x7a8590, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
    chargerImage('hangar_porte.jpg').then((t) => { porteMat.map = t; porteMat.color.set(0xffffff); porteMat.needsUpdate = true; }).catch(() => {});
    for (const sg of [-1, 1]) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(PORTE / 2, PH), porteMat);
      v.position.set(sg * (PORTE / 2 + PORTE / 4), PH / 2, D / 2 + 0.08); g.add(v);
    }
    // sol en béton à l'intérieur
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * E, D - 2 * E), mat(0x8c8c86));
    sol.rotation.x = -Math.PI / 2; sol.position.y = 0.02; sol.receiveShadow = true; g.add(sol);
    // toit nervuré (prisme triangulaire, faîte le long de z)
    const toitMat = new THREE.MeshStandardMaterial({ color: 0x6a7078, roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide });
    chargerImage('hangar_toit.jpg').then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, (D + 1) / 4.2); toitMat.map = t; toitMat.color.set(0xffffff); toitMat.needsUpdate = true; }).catch(() => {});
    const toit = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), [toitMat, murFace(W, H), murFace(W, H)]);
    toit.rotation.x = -Math.PI / 2;
    toit.scale.set((W + 1.2) / Math.sqrt(3), D + 1.2, H / 1.5);
    toit.position.y = WH + H / 3; shaded(toit); g.add(toit);
    g.position.set(cx, 0, cz); g.rotation.y = rotY;
    scene.add(g);
    // l'intérieur : caisses et palettes (obstacles et couvertures), rayonnages au fond
    const caisseInt = (lx, lz, w, h, d, c) => { const m = shaded(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c))); m.position.set(lx, h / 2, lz); g.add(m); dur(lx - w / 2, lz - d / 2, lx + w / 2, lz + d / 2, 0, h); plancher(cx + sens * (lx - w / 2), cz + sens * (lz - d / 2), cx + sens * (lx + w / 2), cz + sens * (lz + d / 2), h); };
    caisseInt(-7, -8, 2.2, 1.4, 2.2, 0x7a5a32); caisseInt(-7, -4.8, 2.2, 1.0, 2.2, 0x7a5a32); caisseInt(6, -9, 3.2, 1.2, 1.6, 0x4f5a3a);
    caisseInt(8, 2, 1.6, 1.6, 1.6, 0x6a4a2a); caisseInt(-8, 7, 1.8, 1.2, 1.8, 0x5a5a60); caisseInt(2, -2, 2.4, 2.0, 1.4, 0x3f5a6a);
    for (const lx of [-9, -3, 3, 9]) caisseInt(lx, -D / 2 + 1.1, 2.6, 3.0, 1.0, 0x6a6e74);   // rayonnages au fond
  };
  hangar(98, -50, HW, HD, 0); hangar(98, 50, HW, HD, Math.PI);
  for (const px of [88.5, 92]) poserAffiche(px, 2.6, -50 + HD / 2 + 0.05, 0, 2.6);         // portraits sur la façade du hangar nord (à gauche de la porte)
  for (const px of [107.5, 104]) poserAffiche(px, 2.6, 50 - HD / 2 - 0.05, Math.PI, 2.6);  // et du hangar sud
  Promise.all(AFFICHES.map((n) => chargerImage(n))).then((textures) => {
    textures.forEach((t, k) => { afficheMats[k] = new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); });
    for (const [k, x, y, z, rotY, hauteur] of affiches) {
      const img = textures[k].image, ratio = img && img.width ? img.width / img.height : 0.75;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(hauteur * ratio, hauteur), afficheMats[k]);
      p.position.set(x, y, z); p.rotation.y = rotY; p.receiveShadow = true;
      scene.add(p);
    }
  }).catch(() => {});
  model('railway_tank', 108, -22, 0); model('railway_tank', 108, 22, 0);
  model('peterbilt_truck', 132, -30, 0); model('citroen_t45_truck', 132, 36, 180);
  model('ship_support_mbk161', L + 14, -40, 90, { collide: false }); // navire amarré au quai, dans l'eau

  // ---------- grillages en fer (clôtures autour de la base militaire et du dépôt de pétrole) ----------
  const grillageMat = new THREE.MeshBasicMaterial({ color: 0x8a939c, transparent: true, alphaTest: 0.05, depthWrite: false, side: THREE.DoubleSide });
  chargerImage('grillage.png').then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; grillageMat.map = t; grillageMat.needsUpdate = true; }).catch(() => { grillageMat.color.set(0x666e76); grillageMat.opacity = 0.25; });
  const grillagesGeo = [], postesCloture = [];
  const CL_H = 2.6, CL_PAS = 3;
  const cloture = (x0, z0, x1, z1, trous = []) => { // segment droit (axe x ou z) ; trous : [debut, fin] le long du segment (portails)
    const surX = z0 === z1, len = Math.abs(surX ? x1 - x0 : z1 - z0), a0 = surX ? Math.min(x0, x1) : Math.min(z0, z1);
    const dansTrou = (t) => trous.some(([d, f]) => t >= d && t <= f);
    const panneaux = [], poteaux = [];
    for (let t = 0; t < len - 0.01; t += CL_PAS) {
      const t1 = Math.min(len, t + CL_PAS), tm = (t + t1) / 2;
      const px = surX ? a0 + tm : x0, pz = surX ? z0 : a0 + tm;
      if (dansTrou(tm)) continue;
      if (blocked(px, pz, 0.4)) continue; // un obstacle (bâtiment, rocher, arbre) : pas de clôture ici
      panneaux.push([a0 + t, a0 + t1]);
    }
    for (const [d, f] of panneaux) {
      const w = f - d;
      const cx = surX ? (d + f) / 2 : x0, cz = surX ? z0 : (d + f) / 2;
      const g = new THREE.PlaneGeometry(w, CL_H); g.translate(0, CL_H / 2, 0);
      if (!surX) g.rotateY(Math.PI / 2);
      g.translate(cx, 0, cz);
      const uv = g.attributes.uv; if (uv && uv.array) for (let i = 0; i < uv.count; i++) { uv.array[i * 2] *= w / 0.5; uv.array[i * 2 + 1] *= CL_H / 0.5; }
      grillagesGeo.push(g);
      poteaux.push([surX ? d : x0, surX ? z0 : d], [surX ? f : x0, surX ? z0 : f]);
      if (surX) solid(d, z0 - 0.1, f, z0 + 0.1, CL_H); else solid(x0 - 0.1, d, x0 + 0.1, f, CL_H);
    }
    for (const p of poteaux) postesCloture.push(p);
  };
  // ---------- zone SUD : la base militaire (x -60..60, z 132..184) ----------
  const FENCE = 0x6c6f72;
  const FB_Z0 = 132, FB_Z1 = 184, BX = 60;
  // clôture en grillage : fond, côtés, devant avec portail de 12 m au centre (l'avenue)
  cloture(-BX, FB_Z1, BX, FB_Z1); cloture(-BX, FB_Z0, -BX, FB_Z1); cloture(BX, FB_Z0, BX, FB_Z1);
  cloture(-BX, FB_Z0, BX, FB_Z0, [[BX - 6, BX + 6]]);
  for (const [tx, tz] of [[-BX + 2, FB_Z0 + 2], [BX - 2, FB_Z0 + 2], [-BX + 2, FB_Z1 - 2], [BX - 2, FB_Z1 - 2]]) { // miradors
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
  model('cyberpunk_togg', 121, 92, 180); model('scifi_buggy', -97, -82, 40);
  // rivière : elle traverse toute l'île d'ouest en est, juste au nord de la ville (on peut la traverser à pied : eau peu profonde)
  const LAKE = [-130, 140, 0, 0]; // (l'ancien lac carré a été supprimé)
  const riviereCentre = (x) => -98 + 9 * Math.sin(x / 38) + 4 * Math.sin(x / 15 + 1);
  const riviereLarge = (x) => 11 + 3 * Math.sin(x / 23 + 2);
  const RIVIERE = [];
  for (let x = -L - 10; x <= L + 10; x += 4) RIVIERE.push([x, riviereCentre(x), riviereLarge(x)]);
  const surRiviere = (x, z, marge = 0) => Math.abs(x) < L + 10 && Math.abs(z - riviereCentre(x)) < riviereLarge(x) / 2 + marge;
  let riviereTex = null;
  {
    const ruban = (largeurPlus, y, longueurUV) => {
      const n = RIVIERE.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
      let dist = 0;
      RIVIERE.forEach(([x, z, w], i) => {
        const [x2, z2] = RIVIERE[Math.min(n - 1, i + 1)], [x1, z1] = RIVIERE[Math.max(0, i - 1)];
        let tx = x2 - x1, tz = z2 - z1; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        const h = (w + largeurPlus) / 2;
        pos.set([x - tz * h, y, z + tx * h, x + tz * h, y, z - tx * h], i * 6);
        if (i) dist += Math.hypot(x - RIVIERE[i - 1][0], z - RIVIERE[i - 1][1]);
        uv.set([dist / longueurUV, 0, dist / longueurUV, 1], i * 4);
        if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    };
    // berges de sable (bord irrégulier grâce à la largeur qui varie)
    const bergeMat = new THREE.MeshStandardMaterial({ color: 0xcdbd8a, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    appliquerSol(bergeMat, 'sol_sable.jpg', 3, 18, 3);
    const berge = new THREE.Mesh(ruban(7, -0.1, 3), bergeMat); berge.renderOrder = 3; berge.receiveShadow = true; scene.add(berge);
    // eau trouble avec des feuilles ; l'image défile : le courant va d'ouest en est
    const eauMat = new THREE.MeshStandardMaterial({ color: 0x7d8f62, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.93, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    try {
      if (typeof document !== 'undefined') {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#5f7650'; g.fillRect(0, 0, 256, 256);
        const wrap = (f) => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) f(dx, dy); };
        for (let i = 0; i < 70; i++) { // nappes plus claires ou plus sombres (eau boueuse)
          const x = rand() * 256, y = rand() * 256, r = 16 + rand() * 40;
          wrap((dx, dy) => { g.fillStyle = rand() < 0.5 ? 'rgba(120,130,80,0.18)' : 'rgba(40,60,45,0.2)'; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); });
        }
        for (let i = 0; i < 40; i++) { // traînées du courant
          const x = rand() * 256, y = rand() * 256, l = 20 + rand() * 50;
          wrap((dx, dy) => { g.fillStyle = 'rgba(200,215,190,0.16)'; g.fillRect(x + dx, y + dy, l, 1.2); });
        }
        const FEUILLES = ['#6b4a22', '#8a6a2a', '#4f6a2a', '#a07a30', '#3f5a2a', '#9a5a22'];
        for (let i = 0; i < 46; i++) { // feuilles flottantes
          const x = rand() * 256, y = rand() * 256, a = rand() * 3;
          wrap((dx, dy) => { g.fillStyle = FEUILLES[i % FEUILLES.length]; g.beginPath(); g.ellipse(x + dx, y + dy, 3 + rand() * 3, 1.6 + rand() * 1.6, a, 0, 7); g.fill(); });
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
        eauMat.map = tex; eauMat.color.set(0xffffff); riviereTex = tex;
      }
    } catch (e) { console.warn('[eau]', e && e.message); }
    const eau = new THREE.Mesh(ruban(0, -0.04, 14), eauMat); eau.renderOrder = 4; scene.add(eau);
    // ponts : là où la route croise la rivière, parapets en béton (la chaussée passe par-dessus l'eau)
    for (const [px, largeurRoute, alongZ] of [[0, 14, true], [-RING, 8, true], [RING, 8, true]]) {
      const cz = riviereCentre(px), demi = riviereLarge(px) / 2 + 3;
      for (const cote of [-1, 1]) {
        box(px + cote * (largeurRoute / 2 + 0.15), cz, 0.3, 0.9, demi * 2, 0x9a9a94, { collide: false });
      }
    }
    // bateaux : un petit canot sur la rivière et un grand navire au large (non accessibles)
    model('inflatable_dinghy', -40, riviereCentre(-40) + 1, 80, { collide: false });
    model('inflatable_dinghy', 70, riviereCentre(70) - 1, 100, { collide: false });
    model('ship_support_mbk161', -L - 55, -70, 0, { collide: false, distance: 0 });
    model('ship_support_mbk161', 40, L + 70, 90, { collide: false, distance: 0 });
  }

  // dépôt de pétrole (sud-est)
  const FD_X0 = 131, FD_X1 = 178, FD_Z0 = 136, FD_Z1 = 180;
  cloture(FD_X0, FD_Z0, FD_X1, FD_Z0, [[14, 22]]);                               // nord : portail
  cloture(FD_X0, FD_Z1, FD_X1, FD_Z1);
  cloture(FD_X0, FD_Z0, FD_X0, FD_Z1, [[16, 24]]);                               // ouest : portail
  cloture(FD_X1, FD_Z0, FD_X1, FD_Z1);
  if (grillagesGeo.length) {
    const gm = new THREE.Mesh(mergeGeometries(grillagesGeo), grillageMat); gm.renderOrder = 6; scene.add(gm);
    const tuyau = new THREE.CylinderGeometry(0.06, 0.06, CL_H + 0.2, 6);
    const poteauxMesh = new THREE.InstancedMesh(tuyau, mat(0x6f7881, { metalness: 0.5 }), postesCloture.length);
    const o = new THREE.Object3D();
    postesCloture.forEach(([x, z], i) => { o.position.set(x, (CL_H + 0.2) / 2, z); o.updateMatrix(); poteauxMesh.setMatrixAt(i, o.matrix); });
    poteauxMesh.castShadow = true; scene.add(poteauxMesh);
  }

  // ---------- panneaux publicitaires : dépose tes images dans public/pubs/pub_1.jpg ... pub_8.jpg ----------
  const PUB_L = 10, PUB_H = 5;
  const pubFond = () => { // panneau vide : blanc avec un texte d'aide
    if (typeof document === 'undefined') return null;
    try {
      const c = document.createElement('canvas'); c.width = 800; c.height = 400;
      const g = c.getContext('2d');
      g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, 800, 400);
      g.fillStyle = '#9a9a96'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center';
      g.fillText('PUBLICITÉ', 400, 180); g.font = '28px sans-serif'; g.fillText('mets ton image dans public/pubs/', 400, 240);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    } catch (e) { return null; }
  };
  const panneauPub = (numero, x, z, rotY) => {
    if (blocked(x, z, 4) || surRiviere(x, z, 6)) { console.warn('[pub] emplacement refusé', x, z); return false; }
    const g = new THREE.Group();
    const acier = mat(0x7c828a, { metalness: 0.5, roughness: 0.6 });
    for (const sx of [-3.2, 3.2]) { const p = shaded(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, PUB_H + 0.6, 10), acier)); p.position.set(sx, (PUB_H + 0.6) / 2, 0); g.add(p); }
    const cadre = shaded(new THREE.Mesh(new THREE.BoxGeometry(PUB_L + 0.5, PUB_H + 0.5, 0.5), acier)); cadre.position.set(0, PUB_H + 0.6 + PUB_H / 2, 0); g.add(cadre);
    const pass = shaded(new THREE.Mesh(new THREE.BoxGeometry(PUB_L + 0.5, 0.12, 1.1), acier)); pass.position.set(0, PUB_H + 0.55, 0.8); g.add(pass);
    const fond = pubFond();
    const mat2 = new THREE.MeshBasicMaterial({ color: fond ? 0xffffff : 0xf2f2ee, map: fond || null, side: THREE.FrontSide });
    const faces = [];
    for (const sg of [1, -1]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(PUB_L, PUB_H), mat2);
      f.position.set(0, PUB_H + 0.6 + PUB_H / 2, sg * 0.27); if (sg < 0) f.rotation.y = Math.PI; g.add(f); faces.push(f);
    }
    for (const lx of [-3.5, 0, 3.5]) { // projecteurs
      const bras = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), acier); bras.position.set(lx, PUB_H * 2 + 1.1, 0.7); g.add(bras);
      const lampe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), mat(0xdddddd)); lampe.position.set(lx, PUB_H * 2 + 1.1, 1.3); g.add(lampe);
    }
    g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
    // l'image de la pub : public/pubs/pub_N.jpg (si elle existe, elle remplace le fond blanc)
    new THREE.TextureLoader().load('./pubs/pub_' + numero + '.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat2.map = t; mat2.color.set(0xffffff); mat2.needsUpdate = true; }, undefined, () => {});
    const c = Math.cos(rotY), sn = Math.sin(rotY); // la boîte occupe l'emprise des deux poteaux
    for (const sx of [-3.2, 3.2]) { const px = x + sx * c, pz = z - sx * sn; solid(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5, PUB_H + 0.6); }
    return true;
  };
  let numPub = 1;
  for (const [x, z, r] of [
    [14, -125, 0], [-14, -150, 0], [14, 100, 0], [-14, 85, 0],           // avenues nord et sud
    [-110, -14, Math.PI / 2], [-150, 14, Math.PI / 2], [110, 14, Math.PI / 2], [160, -14, Math.PI / 2], // avenues ouest et est
  ]) if (panneauPub(numPub, x, z, r)) numPub++;

  // ---------- coins : rochers (NE) et dépôt de pétrole (SE) ----------
  // vraies roches (photos découpées) : 2 plans croisés par roche, hauteur réelle 2.5 à 6 m, collision dans le coin NE
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const ROCHES = ['roche_photo.png', 'roche_dalle.png', 'roche_styl0.png', 'roche_styl1.png'];
  const rochesPlacees = [];
  for (let i = 0; i < 16; i++) {
    const x = 105 + rand() * 70, z = -175 + rand() * 60;
    const type = i % ROCHES.length;
    const haut = 2.5 + rand() * 3.5;
    const rayon = haut * 0.6;
    if (blocked(x, z, rayon) || surRiviere(x, z, rayon + 2)) continue;
    rochesPlacees.push({ x, z, type, haut, yaw: rand() * Math.PI, teinte: 0.85 + rand() * 0.15 });
    solid(x - rayon * 0.8, z - rayon * 0.8, x + rayon * 0.8, z + rayon * 0.8, haut * 0.8);
  }
  Promise.all(ROCHES.map((n) => chargerImage(n))).then((textures) => {
    for (let t = 0; t < ROCHES.length; t++) {
      const liste = rochesPlacees.filter((r) => r.type === t);
      if (!liste.length) continue;
      const img = textures[t].image;
      const ratio = (img && img.width && img.height) ? img.width / img.height : 1;
      const plan = new THREE.PlaneGeometry(ratio, 1); plan.translate(0, 0.5, 0);
      const croix = plan.clone(); croix.rotateY(Math.PI / 2);
      const maillage = new THREE.InstancedMesh(mergeGeometries([plan, croix]), new THREE.MeshLambertMaterial({ map: textures[t], alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), ech = new THREE.Vector3(), axe = new THREE.Vector3(0, 1, 0);
      liste.forEach((r, k) => {
        q.setFromAxisAngle(axe, r.yaw); pos.set(r.x, 0, r.z); ech.set(r.haut, r.haut, r.haut);
        m4.compose(pos, q, ech); maillage.setMatrixAt(k, m4);
        if (maillage.setColorAt) maillage.setColorAt(k, new THREE.Color(r.teinte, r.teinte, r.teinte));
      });
      maillage.instanceMatrix.needsUpdate = true;
      scene.add(maillage);
    }
  }).catch(() => {
    // images absentes : on garde les anciens blocs gris
    for (const r of rochesPlacees) {
      const rock = shaded(new THREE.Mesh(rockGeo, mat(0x80807a)));
      rock.scale.set(r.haut * 0.6, r.haut * 0.5, r.haut * 0.6); rock.position.set(r.x, r.haut * 0.3, r.z);
      scene.add(rock);
    }
  });
  // citernes de pétrole : grands cylindres blancs avec la photo d'une vraie citerne (tuyaux, échelle) répétée 3 fois autour
  const citerneMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.6, metalness: 0.2 });
  chargerImage('citerne.jpg').then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
    citerneMat.map = t; citerneMat.color.set(0xffffff); citerneMat.needsUpdate = true;
  }).catch(() => {});
  const toitCiterne = mat(0x9ea3a6, { metalness: 0.4 });
  const tankGeo = new THREE.CylinderGeometry(6.5, 6.5, 9.5, 32);
  const rebordGeo = new THREE.CylinderGeometry(6.7, 6.7, 0.5, 32);
  for (const [tx, tz] of [[140, 150], [158, 150], [140, 168], [158, 168]]) {
    const tank = shaded(new THREE.Mesh(tankGeo, [citerneMat, toitCiterne, toitCiterne]));
    tank.position.set(tx, 4.75, tz);
    scene.add(tank);
    const reborde = shaded(new THREE.Mesh(rebordGeo, toitCiterne));
    reborde.position.set(tx, 9.7, tz);
    scene.add(reborde);
    solid(tx - 6.2, tz - 6.2, tx + 6.2, tz + 6.2, 9.5);
  }
  box(149, 159, 30, 0.6, 0.6, 0x7a4a2a, { y0: 1.2, collide: false });

  // ---------- dépôt : personnages et véhicules inutiles pour l'instant ----------
  // Ils ne sont plus sur la carte. ?depot=1 dans l'adresse les montre alignés sur une plateforme à l'est, hors de l'île (inaccessible).
  const DEPOT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('depot') === '1';
  if (DEPOT) {
    const ids = [...new Set([...EN_RESERVE, ...PASSANTS_VILLE.map((p) => p[0]), 'futuristic_soldier', 'red_moon_sniper', 'scifi_warrior_armor', 'hazmat_suit', 'biker', 'fashionable_girl', 'teenager_hoodie', 'male_base_mesh'])].filter((id) => MODELS[id]);
    flat(L + 70, 0, 50, ids.length * 5 + 10, -0.1, 0x6f6a5a);
    ids.forEach((id, i) => model(id, L + 70, -ids.length * 2.5 + i * 5, 270, { collide: false, distance: 0 }));
  }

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
  for (const [x, z, n] of [[135, -82, 5], [135, 72, 4], [172, -80, 4], [-52, 140, 4], [52, 140, 4], [148, 148, 6], [-88, -86, 3], [-138, 72, 4], [100, -62, 3]]) tonneaux(x, z, n);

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
      if (surRiviere(x, z, 5)) continue;                         // rivière
      const key = cellKey(x, z);
      if (spots.has(key)) continue;
      spots.set(key, true);
      const s = 0.8 + rand() * 0.7;
      trunks.push([x, z, s]);
      crowns.push([x, z, s, rand()]);
    }
  }
  // Les troncs sont des obstacles tout de suite. Visuellement : arbres en images (deux plans croisés) si les images sont là, sinon formes simples.
  for (const [x, z, s] of trunks) solid(x - 0.3 * s, z - 0.3 * s, x + 0.3 * s, z + 0.3 * s, 8);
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
  // Arbres en images : la couronne (feuillage) est une image en deux plans croisés, SANS tronc ; le tronc est un seul cylindre épais.
  // (avant, le tronc de l'image se voyait en double avec celui des plans croisés)
  function arbresEnImages(images) {
    const o = new THREE.Object3D();
    const troncs = []; // [x, z, hauteurTronc, rayon]
    images.forEach((texture, variante) => {
      const ratio = texture.image.width / texture.image.height;
      const plan = new THREE.PlaneGeometry(ratio, 1);
      plan.translate(0, 0.5, 0); // le bas de la couronne est en bas de l'image
      const croix = new THREE.PlaneGeometry(ratio, 1);
      croix.translate(0, 0.5, 0);
      croix.rotateY(Math.PI / 2);
      const liste = trunks.filter((_, i) => i % images.length === variante);
      const maillage = new THREE.InstancedMesh(mergeGeometries([plan, croix]), new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
      const teinte = new THREE.Color();
      liste.forEach(([x, z, s], i) => {
        const haut = s * (4.5 + rand() * 4.5);       // arbres plus petits : 4 à 9 m en tout
        const couronne = haut * 0.78, base = haut - couronne; // la couronne commence à 22 % de la hauteur
        o.position.set(x, base, z);
        o.rotation.set(0, rand() * Math.PI, 0);
        o.scale.set(couronne * (0.7 + rand() * 0.25), couronne, couronne * (0.7 + rand() * 0.25)); // plus étroits : arbres plus « longs »
        o.updateMatrix();
        maillage.setMatrixAt(i, o.matrix);
        teinte.setHSL(0.02 * (rand() - 0.5), 0.1 * rand(), 0.8 + rand() * 0.2);
        maillage.setColorAt(i, teinte);
        troncs.push([x, z, base + couronne * 0.35, 0.16 + haut * 0.018]);
      });
      maillage.frustumCulled = false;
      scene.add(maillage);
    });
    // un seul tronc par arbre, plus gros
    const tronc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1, 1, 8), mat(0x5b4129), troncs.length);
    troncs.forEach(([x, z, h, r], i) => {
      o.position.set(x, h / 2, z); o.rotation.set(0, 0, 0); o.scale.set(r, h, r); o.updateMatrix();
      tronc.setMatrixAt(i, o.matrix);
    });
    tronc.castShadow = true; tronc.frustumCulled = false;
    scene.add(tronc);
  }
  if (trunks.length) {
    const NOMS_ARBRES = ['couronne_rose', 'couronne_1', 'couronne_2', 'couronne_a_automne', 'couronne_a_clair', 'couronne_a_sombre', 'couronne_b_automne', 'couronne_b_clair', 'couronne_b_sombre'];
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
    riviere: RIVIERE.filter((_, i) => i % 2 === 0).map(([x, z, largeur]) => ({ x, z, largeur: Math.round(largeur * 10) / 10 })),
    update(dt) {
      city.update(dt);
      if (riviereTex) riviereTex.offset.x -= dt * 0.06; // le courant
      temps += dt;
      if (temps > 0.3 && game.camera) {
        temps = 0;
        const c = game.camera.position;
        for (const [m, x, z, d2] of lointains) m.visible = !!game.vueLibre || (x - c.x) ** 2 + (z - c.z) ** 2 < d2;
      }
    },
  };
}
