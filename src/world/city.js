// La ville moderne (Claude B) : rues goudronnées en quadrillage, place centrale dégagée, immeubles, véhicules en couverture.
// Si les modèles 3D sont absents (version publiée sur GitHub), des blocs gris les remplacent : la carte reste jouable.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadModel, MODELS } from './models.js';

const VEHICULES_LOURDS = true; // BMW (691 000 triangles) et HIMARS : mets false si le jeu ralentit

export const CITY_HALF = 72;   // la ville fait 144 m x 144 m (de -72 à +72)
const ROAD_WIDTH = 14;
const ROAD_LINES = [-34, 0, 34]; // axes des rues, dans les deux sens (x = ... et z = ...) ; une rue de ceinture longe les murs
const WALL_HEIGHT = 5;

// Immeubles : [id, x, z, rotation en degrés, échelle]. Les 4 lots autour de la place (±17, ±17) sont laissés vides :
// c'est la grande place où apparaissent le joueur et les bots.
const BUILDINGS = [
  ['city_tower_1', 51, 17, 90, 1],
  ['city_tower_2', 51, -17, 0, 1],
  ['city_tower_3', -51, -17, 180, 1],
  ['warehouse', -51, 17, 0, 1],
  ['city_tower_4', 17, 51, 0, 1],
  ['city_tower_5', -17, 51, 90, 1],
  ['city_tower_6', 17, -51, 180, 1],
  ['city_tower_7', -17, -51, 270, 1],
  ['city_tower_8', 51, 51, 0, 1],
  ['city_tower_9', -51, 51, 0, 0.5],
  ['city_tower_2', 51, -51, 90, 1],
  ['city_tower_5', -51, -51, 180, 1],
];

// Véhicules (couvertures) : [id, x, z, rotation en degrés]
const VEHICLES = [
  ['zil_130', -11, -15, 15],
  ['camaro_zl1_2021', 17, -16, 80],
  ['camaro_ss_1969', -19, 6, 95],
  ['zil_130', 22, 14, -10],
  ['custom_bike', 4, 15, 40],
  ['camaro_ss_1969', 34, -2, 90],
  ['camaro_zl1_2021', -34, 8, 5],
  ['railway_tank', 0, -47, 0],
  ['zil_130', -48, 34, 90],
  ['camaro_ss_1969', 46, 34, 100],
  ['custom_bike', -58, -34, 10],
  ['camaro_zl1_2021', 34, -47, 0],
];

// Barrières de béton (couvertures basses) : [x, z, largeur, profondeur]
const BARRIERS = [
  [-4, -22, 4, 0.8], [22, -8, 0.8, 4], [-24, -10, 0.8, 4], [12, 22, 4, 0.8], [-22, 22, 4, 0.8], [26, 4, 0.8, 4],
];

// Points d'apparition : le premier est celui du joueur ; les 8 suivants sont ceux que les bots utilisent déjà ; puis d'autres, sur les rues.
const SPAWNS = [
  [0, 8], [4, -2], [-9, -5], [12, 6], [-14, 12], [8, -12], [-16, -3], [16, -6], [-6, 20],
  [34, -20], [-34, -22], [34, 22], [-34, 20], [20, -34], [-20, 34], [3, -58], [-3, 58], [58, -3], [-58, 3],
];

function tint(id) { return id === 'warehouse' ? 0x6b6f73 : 0x7b8590; }

export function createCity(game, colliders, collision) {
  const scene = game.scene;

  // Sol : asphalte partout (les lots des immeubles ont leur propre trottoir et pelouse)
  const size = CITY_HALF * 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  addMarkings(scene);

  // Enceinte
  const length = size + 2;
  const offset = CITY_HALF + 0.5;
  addBlock(0, -offset, length, WALL_HEIGHT, 1, 0x4a4f55);
  addBlock(0, offset, length, WALL_HEIGHT, 1, 0x4a4f55);
  addBlock(-offset, 0, 1, WALL_HEIGHT, length, 0x4a4f55);
  addBlock(offset, 0, 1, WALL_HEIGHT, length, 0x4a4f55);

  // Immeubles : bloc de collision tout de suite (80 % de l'emprise), modèle 3D dès qu'il est chargé
  for (const [id, x, z, degrees, scale] of BUILDINGS) {
    const [w, h, d] = MODELS[id].size;
    const turned = Math.abs(Math.sin((degrees * Math.PI) / 180)) > 0.99;
    const halfX = ((turned ? d : w) * scale * 0.8) / 2;
    const halfZ = ((turned ? w : d) * scale * 0.8) / 2;
    solid(x - halfX, z - halfZ, x + halfX, z + halfZ, h * scale);
    place(id, x, z, degrees, scale, [w * scale, h * scale, d * scale]);
  }

  // Véhicules : boîte alignée sur les axes autour du véhicule tourné
  for (const [id, x, z, degrees] of VEHICLES) {
    const [w, h, d] = MODELS[id].size;
    const a = (degrees * Math.PI) / 180;
    const halfX = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d) / 2;
    const halfZ = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d) / 2;
    solid(x - halfX, z - halfZ, x + halfX, z + halfZ, h);
    place(id, x, z, degrees, 1, [w, h, d]);
  }

  for (const [x, z, w, d] of BARRIERS) addBlock(x, z, w, 1, d, 0xa0a09a);

  // --- décor de rue : trottoirs, passages piétons, voitures garées, lampadaires, arbres ---
  const strips = sidewalkStrips();
  addSidewalks(scene, strips);
  addCrosswalks(scene);
  parkVehicles();
  addStreetFurniture(strips);

  function overlapsSolid(minX, minZ, maxX, maxZ, margin) {
    return colliders.some((b, i) => i >= 4 && minX < b.max.x + margin && maxX > b.min.x - margin && minZ < b.max.z + margin && maxZ > b.min.z - margin);
  }
  function nearSpawn(x, z, r) { return SPAWNS.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < r); }
  function nearCrossing(t) { return ROAD_LINES.some((m) => Math.abs(t - m) < 10); }

  function parkVehicles() {
    const rand = mulberry32(7);
    const special = VEHICULES_LOURDS ? ['bmw_e30', 'himars_m142'].filter((id) => MODELS[id]) : []; // seulement ceux du catalogue
    const bag = ['camaro_ss_1969', 'camaro_ss_1969', 'camaro_ss_1969', 'camaro_ss_1969', 'custom_bike']; // les modèles lourds (Zil, ZL1) sont déjà posés à la main : on garde le total de triangles raisonnable
    let bikes = 0;
    let count = 0;
    for (const line of ROAD_LINES) {
      for (const alongZ of [true, false]) {
        for (const side of [-1, 1]) {
          for (let t = -62; t < 62; t += 8 + Math.floor(rand() * 8)) {
            if (nearCrossing(t)) continue;
            if (line === 0 && Math.abs(t) < 28) continue; // la place reste dégagée
            const id = special.length && rand() < 0.08 ? special.shift() : bag[Math.floor(rand() * bag.length)];
            if (id === 'custom_bike' && bikes >= 3) continue;
            const [w, h, d] = MODELS[id].size;
            const lane = 3.4 + (id === 'himars_m142' ? 0.6 : 0);
            const x = alongZ ? line + side * lane : t;
            const z = alongZ ? t : line + side * lane;
            const degrees = alongZ ? (side > 0 ? 0 : 180) : (side > 0 ? 90 : 270);
            const hx = alongZ ? w / 2 : d / 2;
            const hz = alongZ ? d / 2 : w / 2;
            if (nearSpawn(x, z, 5) || overlapsSolid(x - hx, z - hz, x + hx, z + hz, 0.8)) { if (special.length < 2 && ['bmw_e30', 'himars_m142'].includes(id)) special.unshift(id); continue; }
            solid(x - hx, z - hz, x + hx, z + hz, h);
            place(id, x, z, degrees, 1, [w, h, d]);
            if (id === 'custom_bike') bikes++;
            count++;
          }
        }
      }
    }
    return count;
  }

  function addStreetFurniture(list) {
    const poles = [], trunks = [], crowns = [];
    for (const [alongZ, c, t0, t1] of list) {
      let k = 0;
      for (let t = t0 + 4; t < t1 - 2; t += 17, k++) {
        if (k % 2 === 0) { // lampadaire
          const x = alongZ ? c : t, z = alongZ ? t : c;
          if (nearSpawn(x, z, 3) || overlapsSolid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0.3)) continue;
          const pole = new THREE.CylinderGeometry(0.1, 0.14, 7, 6); pole.translate(x, 3.5, z); poles.push(pole.toNonIndexed());
          const head = new THREE.BoxGeometry(0.9, 0.2, 0.35); head.translate(x, 7.1, z); poles.push(head.toNonIndexed());
          solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15, 7);
        } else { // arbre, entre deux lampadaires
          const x = alongZ ? c : t, z = alongZ ? t : c;
          if (nearSpawn(x, z, 3) || overlapsSolid(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 0.3)) continue;
          const trunk = new THREE.CylinderGeometry(0.22, 0.3, 3, 6); trunk.translate(x, 1.5, z); trunks.push(trunk.toNonIndexed());
          const crown = new THREE.IcosahedronGeometry(2, 0); crown.translate(x, 4.6, z); crowns.push(crown.toNonIndexed());
          solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 3);
        }
      }
    }
    // quelques arbres sur la place centrale
    for (const [x, z] of [[-22, -22], [22, -22], [-22, 22], [22, 22], [-24, 0], [24, -2], [0, 24], [0, -24]]) {
      if (nearSpawn(x, z, 4) || overlapsSolid(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 1)) continue;
      const trunk = new THREE.CylinderGeometry(0.25, 0.32, 3.2, 6); trunk.translate(x, 1.6, z); trunks.push(trunk.toNonIndexed());
      const crown = new THREE.IcosahedronGeometry(2.3, 0); crown.translate(x, 4.8, z); crowns.push(crown.toNonIndexed());
      solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 3.2);
    }
    if (poles.length) scene.add(new THREE.Mesh(mergeGeometries(poles), new THREE.MeshStandardMaterial({ color: 0x3b3f44, metalness: 0.5, roughness: 0.5 })));
    if (trunks.length) scene.add(new THREE.Mesh(mergeGeometries(trunks), new THREE.MeshStandardMaterial({ color: 0x5a4330 })));
    if (crowns.length) scene.add(new THREE.Mesh(mergeGeometries(crowns), new THREE.MeshStandardMaterial({ color: 0x3f7a3a, flatShading: true })));
  }

  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x555560, 1.3));
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.6);
  sun.position.set(40, 80, 25);
  scene.add(sun);

  // --- aides ---
  function solid(minX, minZ, maxX, maxZ, height) {
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, height, maxZ)));
    collision.addBox(minX, minZ, maxX, maxZ, 0, height);
  }
  function addBlock(cx, cz, w, h, d, color) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
    mesh.position.set(cx, h / 2, cz);
    scene.add(mesh);
    solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h);
  }
  function place(id, x, z, degrees, scale, [w, h, d]) {
    loadModel(id)
      .then((model) => {
        model.position.set(x, 0, z);
        model.rotation.y = (degrees * Math.PI) / 180;
        model.scale.setScalar(scale);
        scene.add(model);
      })
      .catch(() => {
        // modèle absent : un bloc gris à la même taille
        const turned = Math.abs(Math.sin((degrees * Math.PI) / 180)) > 0.99;
        const box = new THREE.Mesh(new THREE.BoxGeometry(turned ? d : w, h, turned ? w : d), new THREE.MeshStandardMaterial({ color: tint(id) }));
        box.position.set(x, h / 2, z);
        scene.add(box);
      });
  }

  return {
    spawnPoints: SPAWNS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  };
}

// Marquage des rues : tirets blancs au milieu, un seul maillage fusionné (léger)
function addMarkings(scene) {
  const parts = [];
  const dash = (cx, cz, w, d) => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(cx, 0.015, cz);
    parts.push(g);
  };
  const plaza = 27; // la place centrale reste sans marquage
  const limit = CITY_HALF - 10;
  for (const line of ROAD_LINES) {
    for (let t = -limit; t <= limit; t += 7) {
      if (Math.abs(t) < plaza && line === 0) continue; // dans la place
      if (Math.abs(t - 0) < plaza && Math.abs(line) < plaza) continue;
      const crossing = ROAD_LINES.some((other) => Math.abs(t - other) < ROAD_WIDTH / 2 + 1);
      if (crossing) continue;
      dash(line, t, 0.25, 3); // rue le long de z
      dash(t, line, 3, 0.25); // rue le long de x
    }
  }
  if (!parts.length) return;
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: 0xe8e6da })));
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bandes de trottoir : [le long de z ?, coordonnée fixe, début, fin]. Elles s'arrêtent aux carrefours (où il y a des passages piétons).
const SIDEWALK = 2.6, SIDEWALK_OFFSET = 6.3;
function sidewalkStrips() {
  const list = [];
  const edges = [-CITY_HALF, ...ROAD_LINES.flatMap((m) => [m - 7, m + 7]), CITY_HALF];
  for (const line of ROAD_LINES) {
    for (const side of [-1, 1]) {
      const c = line + side * SIDEWALK_OFFSET;
      for (let i = 0; i < edges.length; i += 2) {
        const t0 = Math.max(edges[i], -61), t1 = Math.min(edges[i + 1], 61);
        if (t1 - t0 < 4) continue;
        if (line === 0 && t0 > -28 && t1 < 28) continue; // la place centrale n'a pas de trottoir
        list.push([true, c, t0, t1], [false, c, t0, t1]);
      }
    }
  }
  // trottoirs de la rue de ceinture, côté immeubles
  for (const side of [-1, 1]) list.push([true, side * 61.3, -61, 61], [false, side * 61.3, -61, 61]);
  return list;
}

function addSidewalks(scene, list) {
  const parts = [];
  for (const [alongZ, c, t0, t1] of list) {
    const length = t1 - t0;
    const g = new THREE.BoxGeometry(alongZ ? SIDEWALK : length, 0.1, alongZ ? length : SIDEWALK);
    g.translate(alongZ ? c : (t0 + t1) / 2, 0.05, alongZ ? (t0 + t1) / 2 : c);
    parts.push(g.toNonIndexed());
  }
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: 0x8c8f93, roughness: 0.9 })));
}

// Passages piétons : des bandes blanches en travers de chaque rue, près des carrefours
function addCrosswalks(scene) {
  const parts = [];
  const bar = (cx, cz, alongX) => {
    const g = new THREE.PlaneGeometry(alongX ? 3 : 0.5, alongX ? 0.5 : 3);
    g.rotateX(-Math.PI / 2); g.translate(cx, 0.016, cz); parts.push(g.toNonIndexed());
  };
  for (const a of ROAD_LINES) {
    for (const b of ROAD_LINES) {
      if (a === 0 && b === 0) continue; // le carrefour du milieu est dans la place
      for (let k = -4; k <= 4; k++) {
        const o = k * 1.1;
        bar(a + 7.2, b + o, true); bar(a - 7.2, b + o, true); // rues le long de x
        bar(a + o, b + 7.2, false); bar(a + o, b - 7.2, false); // rues le long de z
      }
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: 0xe8e6da })));
}
