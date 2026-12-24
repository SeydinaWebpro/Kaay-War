// La ville moderne (Claude B) : rues goudronnées en quadrillage, place centrale dégagée, immeubles, véhicules en couverture.
// Si les modèles 3D sont absents (version publiée sur GitHub), des blocs gris les remplacent : la carte reste jouable.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadModel, MODELS } from './models.js';
import { createSky, SUN_DIRECTION } from './sky.js';
import { createStats } from './stats.js';

// Réglages. Tu peux les tester sans modifier le fichier, en ajoutant des options à l'adresse du jeu, par exemple :
//   http://localhost:5173/?soleil=1.5&ciel=1.4&expo=1.1&ombres=0&decor=0
// stats=1 : affiche les images par seconde et le nombre de triangles. soleil = force de la lumière du soleil, ciel = lumière ambiante, expo = luminosité générale, ombres=0 : sans ombres, decor=0 : sans immeubles autour.
const OPTIONS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const reglage = (nom, defaut) => { const v = parseFloat(OPTIONS.get(nom)); return Number.isFinite(v) ? v : defaut; };
const OMBRES = OPTIONS.get('ombres') !== '0'; // ombres du soleil ; false si le jeu ralentit
const OMBRES_TOUTES_LES = Math.max(1, Math.round(reglage('ombresfreq', 3))); // les ombres sont recalculées une image sur 3 (réglable : ?ombresfreq=1 pour chaque image)
const FORCE_SOLEIL = reglage('soleil', 2.2);
const FORCE_CIEL = reglage('ciel', 1.0);
const EXPOSITION_RENDU = reglage('expo', 1.0);
// Modèles très lourds (BMW 691 000 triangles, HIMARS, Labrador) : absents par défaut pour que le jeu reste fluide.
// Pour les voir : ajoute ?lourds=1 à l'adresse du jeu (ou mets true ici).
const VEHICULES_LOURDS = OPTIONS.get('lourds') === '1';
const MAX_GARES = 26;       // nombre maximum de voitures garées au hasard (chacune pèse 10 000 triangles)
// Éléments « de réserve » (ambulances, passants/personnages) : retirés de la carte pour l'instant, rangés dans le dépôt (voir island.js). ?depot=1 les montre alignés hors de l'île.
export const EN_RESERVE = ['ambulance'];
const DISTANCE_AFFICHAGE = 120; // véhicules, caisses et passants plus loin que ça (m) ne sont pas dessinés : le jeu va plus vite

export const CITY_HALF = 72;   // la ville fait 144 m x 144 m (de -72 à +72)
const ROAD_WIDTH = 14;
const ROAD_LINES = [-34, 0, 34]; // axes des rues, dans les deux sens (x = ... et z = ...) ; une rue de ceinture longe les murs
const WALL_HEIGHT = 5;
const SKYLINE_RINGS = OPTIONS.get('decor') === '0' ? [] : [104]; // distance (m) du centre de la rangée d'immeubles de décor autour de la ville ; [] pour les supprimer
const SKYLINE_STEP = 38;      // espace entre deux immeubles de décor (m) : plus grand = moins d'immeubles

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
// --- Selon le plan 2D validé : urgences à l'est, industrie à l'ouest, postes militaires au sud ---
// Véhicules du plan : [id, x, z, rotation]. Un véhicule qui ne trouve pas sa place (collision) est simplement ignoré.
const PLAN_VEHICLES = [
  ['ambulance', 38, -10, 0],              // urgences (rue Est)
  ['vintage_fire_truck', 37.5, -31, 0],
  ['ambulance', 37.5, 20, 180],
  ['school_bus_rusty', -37.5, -18, 0],    // rue Ouest
  ['vintage_van', -37.5, 52, 0],
  ['peterbilt_truck', -60, 37.6, 90],     // zone industrielle
  ['military_truck', 3.6, -18, 0],        // avenue centrale, côté nord
  ['military_truck', 37.5, 56, 180],      // postes militaires du sud
  ['military_car', 37.5, 65, 0],
  ['military_car', -37.5, 62, 180],
  ['citroen_t45_truck', -60, -37.6, 90],
  ['saleen_gt4', -30.4, -2, 0],
];
// Caisses de ravitaillement (couverture) sur la place
const PLAN_PROPS = [['vintage_gas_pump', -28.3, 22, 90], ['vintage_gas_pump', -28.3, 25, 90], ['supply_drop_crate', 10, -20, 20], ['supply_drop_crate', -12, 18, -30], ['supply_drop_crate', 18, 10, 0], ['supply_drop_crate', -20, -16, 45], ['supply_drop_crate', 32, 48, 0], ['supply_drop_crate', -32, 48, 0]];
// Passants immobiles : [id, x, z, rotation]. Un passant trop près d'un point d'apparition ou d'un obstacle est ignoré.
export const PASSANTS = [
  // place centrale
  ['fashionable_girl', -6, -14, 30], ['teenager_hoodie', 14, -14, 200], ['cartoon_girl', -18, 14, 120], ['male_base_mesh', 18, 16, -60],
  ['gamer_girl', -12, -24, 0], ['violet_punk_girl', 22, -2, 90], ['biker', -22, 4, 90], ['labrador_retriever', 4, 18, 200],
  // trottoirs
  ['female_base_outfit', 28.3, -14, 180], ['fashionable_girl', -28.3, 14, 0], ['teenager_hoodie', 39.7, 8, 270], ['male_base_mesh', -39.7, -8, 90],
  // urgences
  ['hazmat_suit', 40, -14, 270], ['hazmat_suit', 40, -26, 270], ['hazmat_suit', 40, 14, 270],
  // postes militaires
  ['futuristic_soldier', 28.3, 55, 180], ['red_moon_sniper', -28.3, 57, 0], ['scifi_warrior_armor', 39.7, 60, 270], ['futuristic_soldier', -39.7, 56, 90],
  ['machine_gunner_lying', 30, 49, 180], ['machine_gunner_lying', -30, 49, 180],
  // zone industrielle
  ['biker', -42, 26, 180], ['hazmat_suit', -42, -26, 0],
];
// Couverture et mobilier de rue : [x, z, largeur, hauteur, profondeur, couleur]. Ce qui touche un obstacle ou un point d'apparition est ignoré.
const COVER = [
  // conteneurs sur la place
  [-18, -20, 6, 2.6, 2.4, 0x2f5f8a], [16, -22, 2.4, 2.6, 6, 0x8a3a2f], [20, 21, 6, 2.6, 2.4, 0x3f6f3a], [-24, 22, 2.4, 2.6, 6, 0xa8842a],
  // blocs de béton (postes militaires et carrefours)
  [20, 60, 3, 0.9, 0.6, 0x9a9a94], [-20, 60, 3, 0.9, 0.6, 0x9a9a94], [27.5, 38, 3, 0.9, 0.6, 0x9a9a94], [-27.5, -38, 3, 0.9, 0.6, 0x9a9a94], [10, -30, 3, 0.9, 0.6, 0x9a9a94], [-10, 30, 3, 0.9, 0.6, 0x9a9a94],
  // bancs
  [-10, -24, 1.8, 0.5, 0.6, 0x6b4a2e], [10, 24, 1.8, 0.5, 0.6, 0x6b4a2e], [-24, -5, 0.6, 0.5, 1.8, 0x6b4a2e], [24, -6, 0.6, 0.5, 1.8, 0x6b4a2e],
  // poubelles
  [8, 24.5, 0.5, 1, 0.5, 0x2f4f3a], [-8, -24.5, 0.5, 1, 0.5, 0x2f4f3a], [24.5, 8, 0.5, 1, 0.5, 0x2f4f3a], [-24.5, -8, 0.5, 1, 0.5, 0x2f4f3a],
  // bouches d'incendie
  [28.5, -20, 0.3, 0.7, 0.3, 0xc0281e], [-28.5, 20, 0.3, 0.7, 0.3, 0xc0281e], [39.5, 30, 0.3, 0.7, 0.3, 0xc0281e], [-39.5, -30, 0.3, 0.7, 0.3, 0xc0281e], [28.5, 45, 0.3, 0.7, 0.3, 0xc0281e], [-28.5, -45, 0.3, 0.7, 0.3, 0xc0281e],
];
const BARRIERS = [
  [31, 47, 3, 0.8], [-31, 47, 3, 0.8], [43, 58, 0.8, 3], [-43, 58, 0.8, 3],
  [-4, -22, 4, 0.8], [22, -8, 0.8, 4], [-24, -10, 0.8, 4], [12, 22, 4, 0.8], [-22, 22, 4, 0.8], [26, 4, 0.8, 4],
];

// Points d'apparition : le premier est celui du joueur ; les 8 suivants sont ceux que les bots utilisent déjà ; puis d'autres, sur les rues.
const SPAWNS = [
  [0, 8], [4, -2], [-9, -5], [12, 6], [-14, 12], [8, -12], [-16, -3], [16, -6], [-6, 20],
  [34, -20], [-34, -22], [34, 22], [-34, 20], [20, -34], [-20, 34], [3, -58], [-3, 58], [58, -3], [-58, 3],
];

function tint(id) { return id === 'warehouse' ? 0x6b6f73 : 0x7b8590; }

// options.ile : la ville est le centre de l'île (island.js) : pas de murs autour, pas d'immeubles de décor, le sol lointain est géré par l'île.
export function createCity(game, colliders, collision, options = {}) {
  const scene = game.scene;
  // Images du sol (dossier public/models/private/textures/, local). Sans image, les couleurs unies restent.
  const chargeur = new THREE.TextureLoader();
  const sol = (materiau, nom, largeur, profondeur, metres) => chargeur.load('./models/private/textures/' + nom, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(largeur / metres, profondeur / metres);
    t.anisotropy = 8;
    materiau.map = t; materiau.color.set(0xffffff); materiau.needsUpdate = true;
  }, undefined, () => {});
  const ile = !!options.ile;

  // Sol : asphalte partout (les lots des immeubles ont leur propre trottoir et pelouse)
  const size = CITY_HALF * 2;
  const asphalteMat = new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 0.95 });
  sol(asphalteMat, 'sol_asphalte_fissures.jpg', size, size, 6); // fissures et rapiéçages
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), asphalteMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  addMarkings(scene);
  // La place centrale (54 x 54 m) est pavée de briques
  const pavesPlace = new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  sol(pavesPlace, 'sol_paves.jpg', 54, 54, 1.6);
  const dallagePlace = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), pavesPlace);
  dallagePlace.rotation.x = -Math.PI / 2; dallagePlace.position.y = -0.012; dallagePlace.receiveShadow = true;
  scene.add(dallagePlace);

  // Enceinte
  const length = size + 2;
  const offset = CITY_HALF + 0.5;
  if (!ile) {
    addBlock(0, -offset, length, WALL_HEIGHT, 1, 0x4a4f55);
    addBlock(0, offset, length, WALL_HEIGHT, 1, 0x4a4f55);
    addBlock(-offset, 0, 1, WALL_HEIGHT, length, 0x4a4f55);
    addBlock(offset, 0, 1, WALL_HEIGHT, length, 0x4a4f55);
  }

  // Sol au-delà des murs, et lointain : des rangées d'immeubles serrées qui encerclent la ville (décor, hors des murs : aucune collision)
  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x3a3f3a, roughness: 1 }));
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.08;
  if (!ile) {
    scene.add(farGround);
    addSkyline();
  }
  const sky = createSky(game);
  const stats = OPTIONS.get('stats') === '1' && typeof document !== 'undefined' ? createStats(game) : null; // compteur : ?stats=1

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
    place(id, x, z, degrees, 1, [w, h, d], DISTANCE_AFFICHAGE);
  }

  // Véhicules et caisses du plan
  const fits = (id, x, z, degrees) => {
    const [w, h, d] = MODELS[id].size;
    const a = (degrees * Math.PI) / 180;
    const hx = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d) / 2;
    const hz = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d) / 2;
    if (nearSpawn(x, z, 4) || overlapsSolid(x - hx, z - hz, x + hx, z + hz, 0.5)) return null;
    return [hx, hz, [w, h, d]];
  };
  for (const [id, x, z, degrees] of [...PLAN_VEHICLES, ...PLAN_PROPS]) {
    if (!MODELS[id] || EN_RESERVE.includes(id)) continue;
    const f = fits(id, x, z, degrees);
    if (!f) { console.warn('[ville] emplacement refusé (collision) :', id, x, z); continue; }
    solid(x - f[0], z - f[1], x + f[0], z + f[1], f[2][1]);
    place(id, x, z, degrees, 1, f[2], DISTANCE_AFFICHAGE);
  }

  for (const [x, z, w, d] of BARRIERS) addBlock(x, z, w, 1, d, 0xa0a09a);

  for (const [x, z, w, h, d, color] of COVER) {
    if (nearSpawn(x, z, 4) || overlapsSolid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.4)) { console.warn('[ville] couverture ignorée :', x, z); continue; }
    addBlock(x, z, w, h, d, color);
  }

  // --- décor de rue : trottoirs, passages piétons, voitures garées, lampadaires, arbres ---
  const strips = sidewalkStrips();
  addSidewalks(scene, strips, sol);
  addCrosswalks(scene);
  addStreetFurniture(strips);
  parkVehicles();
  // (passants retirés : voir EN_RESERVE / dépôt)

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
            if (count >= MAX_GARES) continue;
            if (nearSpawn(x, z, 5) || overlapsSolid(x - hx, z - hz, x + hx, z + hz, 0.8)) { if (special.length < 2 && ['bmw_e30', 'himars_m142'].includes(id)) special.unshift(id); continue; }
            solid(x - hx, z - hz, x + hx, z + hz, h);
            place(id, x, z, degrees, 1, [w, h, d], DISTANCE_AFFICHAGE);
            if (id === 'custom_bike') bikes++;
            count++;
          }
        }
      }
    }
    return count;
  }

  function addSkyline() {
    const rand = mulberry32(21);
    const ids = ['city_tower_1', 'city_tower_2', 'city_tower_3', 'city_tower_4', 'city_tower_5', 'city_tower_6', 'city_tower_7', 'city_tower_8'].filter((id) => MODELS[id]);
    if (!ids.length) return;
    for (const half of SKYLINE_RINGS) {
      const n = Math.round((half * 2) / SKYLINE_STEP);
      const step = (half * 2) / n;
      for (let k = 0; k < n; k++) {
        const t = -half + k * step;
        for (const [px, pz] of [[t, -half], [half, t], [-t, half], [-half, -t]]) {
          const id = ids[Math.floor(rand() * ids.length)];
          const [w, h, d] = MODELS[id].size;
          const sx = 0.9 + rand() * 0.25, sy = 0.8 + rand() * 0.9;
          const x = px + (rand() - 0.5) * 3, z = pz + (rand() - 0.5) * 3;
          const degrees = 90 * Math.floor(rand() * 4);
          loadModel(id)
            .then((model) => {
              model.position.set(x, 0, z);
              model.rotation.y = (degrees * Math.PI) / 180;
              model.scale.set(sx, sy, sx);
              scene.add(model);
            })
            .catch(() => {
              const box = new THREE.Mesh(new THREE.BoxGeometry(w * sx, h * sy, d * sx), new THREE.MeshStandardMaterial({ color: tint(id) }));
              box.position.set(x, (h * sy) / 2, z);
              scene.add(box);
            });
        }
      }
    }
  }

  function addPassants() {
    for (const [id, x, z, degrees] of PASSANTS) {
      if (!MODELS[id]) continue;
      if (id === 'labrador_retriever' && !VEHICULES_LOURDS) continue; // 316 000 triangles
      const [w, h, d] = MODELS[id].size;
      const r = Math.max(0.3, Math.min(w, d) / 2 * 0.8);
      if (nearSpawn(x, z, 3) || overlapsSolid(x - r, z - r, x + r, z + r, 0.2)) { console.warn('[ville] passant ignoré :', id, x, z); continue; }
      solid(x - r, z - r, x + r, z + r, h);
      place(id, x, z, degrees, 1, [w, h, d], DISTANCE_AFFICHAGE);
    }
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

  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x555560, FORCE_CIEL));
  if (game.renderer) { // rendu plus naturel : les parties très claires ne « brûlent » plus
    game.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    game.renderer.toneMappingExposure = EXPOSITION_RENDU;
  }
  const sunLight = new THREE.DirectionalLight(0xfff2dd, FORCE_SOLEIL); // la lumière vient du soleil visible dans le ciel (sky.js)
  sunLight.position.set(SUN_DIRECTION.x * 200, SUN_DIRECTION.y * 200, SUN_DIRECTION.z * 200);
  scene.add(sunLight);
  scene.add(sunLight.target);
  if (OMBRES && game.renderer) {
    game.renderer.shadowMap.enabled = true;
    game.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    game.renderer.shadowMap.autoUpdate = OMBRES_TOUTES_LES === 1; // sinon on les met à jour nous-mêmes (voir update)
    game.renderer.shadowMap.needsUpdate = true;
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    const cam = sunLight.shadow.camera; // zone couverte par les ombres : toute la ville
    cam.left = -105; cam.right = 105; cam.top = 105; cam.bottom = -105; cam.near = 1; cam.far = 450;
    cam.updateProjectionMatrix();
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.05;
    // tout ce qui est déjà dans la scène : reçoit les ombres, et en projette (sauf le sol et le ciel)
    if (scene.traverse) {
      scene.traverse((o) => {
        if (!o.isMesh) return;
        const type = o.geometry && o.geometry.type;
        o.receiveShadow = true;
        o.castShadow = type !== 'PlaneGeometry' && type !== 'SphereGeometry';
      });
    }
  }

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
  let temps = 0;
  let image = 0;
  const lointains = []; // objets qu'on cache quand ils sont trop loin de la caméra
  function place(id, x, z, degrees, scale, [w, h, d], distance = 0) {
    loadModel(id)
      .then((model) => {
        model.position.set(x, 0, z);
        model.rotation.y = (degrees * Math.PI) / 180;
        model.scale.setScalar(scale);
        shade(model);
        scene.add(model);
        if (distance) lointains.push([model, x, z, distance * distance]);
      })
      .catch(() => {
        // modèle absent : un bloc gris à la même taille
        const turned = Math.abs(Math.sin((degrees * Math.PI) / 180)) > 0.99;
        const box = new THREE.Mesh(new THREE.BoxGeometry(turned ? d : w, h, turned ? w : d), new THREE.MeshStandardMaterial({ color: tint(id) }));
        box.position.set(x, h / 2, z);
        box.castShadow = box.receiveShadow = OMBRES;
        scene.add(box);
      });
  }
  function shade(root) {
    if (!OMBRES || !root.traverse) return;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }

  return {
    spawnPoints: SPAWNS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    update: (dt) => {
      sky.update(dt); // nuages et soleil suivent la caméra
      if (OMBRES && OMBRES_TOUTES_LES > 1 && game.renderer && ++image % OMBRES_TOUTES_LES === 0) game.renderer.shadowMap.needsUpdate = true;
      if (stats) stats.update(dt);
      if (ile && game.camera) { // sur l'île, la zone d'ombres suit le joueur (par pas de 5 m pour que les ombres ne tremblent pas)
        const cam = game.camera.position;
        const sx = Math.round(cam.x / 5) * 5, sz = Math.round(cam.z / 5) * 5;
        sunLight.target.position.set(sx, 0, sz);
        sunLight.position.set(sx + SUN_DIRECTION.x * 200, SUN_DIRECTION.y * 200, sz + SUN_DIRECTION.z * 200);
      }
      temps += dt;
      if (temps > 0.25 && game.camera) { // quatre fois par seconde : on cache ce qui est trop loin
        temps = 0;
        const c = game.camera.position;
        for (const [model, x, z, d2] of lointains) model.visible = !!game.vueLibre || (x - c.x) ** 2 + (z - c.z) ** 2 < d2;
      }
    },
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

function addSidewalks(scene, list, sol) {
  const parts = [];
  const echelle = 1.6; // un motif de pavés tous les 1,6 m
  for (const [alongZ, c, t0, t1] of list) {
    const length = t1 - t0;
    const g = new THREE.BoxGeometry(alongZ ? SIDEWALK : length, 0.1, alongZ ? length : SIDEWALK);
    g.translate(alongZ ? c : (t0 + t1) / 2, 0.05, alongZ ? (t0 + t1) / 2 : c);
    const ng = g.toNonIndexed();
    // coordonnées d'image calculées d'après la position dans le monde : les pavés gardent la même taille partout
    const pos = ng.attributes.position, nor = ng.attributes.normal, uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(nor.getY(i)) > 0.5) { uv[i * 2] = x / echelle; uv[i * 2 + 1] = z / echelle; }
      else { uv[i * 2] = (x + z) / echelle; uv[i * 2 + 1] = y / echelle; }
    }
    ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    parts.push(ng);
  }
  const materiau = new THREE.MeshStandardMaterial({ color: 0x8c8f93, roughness: 0.9 });
  sol(materiau, 'sol_paves.jpg', echelle, echelle, echelle); // répétition 1 : les coordonnées sont déjà en mètres / 1,6
  const mesh = new THREE.Mesh(mergeGeometries(parts), materiau);
  mesh.receiveShadow = true;
  scene.add(mesh);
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
