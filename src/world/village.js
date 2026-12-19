// Village d'essai LOCAL (Claude B), chargé seulement si ses fichiers sont présents :
//   public/models/private/village/village.obj   et   public/models/private/village/village.jpg
// Ces fichiers ne partent pas sur GitHub (public/models/private/ a son propre .gitignore).
// S'ils sont absents, le jeu marche sans village.
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FOLDER = './models/private/village/'; // chemin relatif : marche aussi hors de la racine du site
const SCALE = 4;                 // agrandissement : portes d'environ 2 m, murs d'environ 5 m
const MODEL_BOTTOM = 0.99625;    // le bas du modèle d'origine est à y = -0,99625
const POSITION = { x: 0, z: -40 };
const WALL_MAX_NORMAL_Y = 0.35;  // une face presque verticale est un « mur »
const FLOOR_MIN_NORMAL_Y = 0.95; // une face presque horizontale est un « sol »
const MIN_WALL_LENGTH = 0.03;
const BULLET_BOX_MIN_TOP = 1.5;  // les pièces plus hautes que ça arrêtent les balles (boîte autour de la pièce)

export async function loadVillage(game, colliders, collision) {
  try {
    const [object, texture] = await Promise.all([
      new OBJLoader().loadAsync(FOLDER + 'village.obj'),
      new THREE.TextureLoader().loadAsync(FOLDER + 'village.jpg'),
    ]);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 1 });

    const parts = [];
    object.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name.startsWith('Text')) o.geometry.dispose(); // trois objets « Text » qui n'appartiennent pas au village
      else parts.push(o.geometry);
    });
    if (parts.length === 0) return null;

    const baseY = MODEL_BOTTOM * SCALE - 0.03; // le bas du modèle posé sur le sol (y = 0)

    for (const geometry of parts) {
      addCollision(geometry, baseY, colliders, collision);
    }

    const merged = mergeGeometries(parts, false);
    if (!merged) throw new Error('fusion des pièces impossible');
    parts.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(merged, material);
    mesh.scale.setScalar(SCALE);
    mesh.position.set(POSITION.x, baseY, POSITION.z);
    game.scene.add(mesh);
    return mesh;
  } catch (error) {
    console.info("Village d'essai absent ou illisible (le jeu continue sans) :", error.message);
    return null;
  }
}

function addCollision(geometry, baseY, colliders, collision) {
  const position = geometry.attributes.position;
  const index = geometry.index;
  const triangleCount = (index ? index.count : position.count) / 3;
  const p = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0 }));
  let minX = Infinity, minZ = Infinity, minY = Infinity, maxX = -Infinity, maxZ = -Infinity, maxY = -Infinity;

  const wx = (q) => POSITION.x + q.x * SCALE;
  const wz = (q) => POSITION.z + q.z * SCALE;

  for (let t = 0; t < triangleCount; t++) {
    for (let k = 0; k < 3; k++) {
      const i = index ? index.getX(t * 3 + k) : t * 3 + k;
      p[k].x = position.getX(i);
      p[k].y = position.getY(i);
      p[k].z = position.getZ(i);
      minX = Math.min(minX, wx(p[k])); maxX = Math.max(maxX, wx(p[k]));
      minZ = Math.min(minZ, wz(p[k])); maxZ = Math.max(maxZ, wz(p[k]));
      minY = Math.min(minY, p[k].y); maxY = Math.max(maxY, p[k].y);
    }
    const ux = p[1].x - p[0].x, uy = p[1].y - p[0].y, uz = p[1].z - p[0].z;
    const vx = p[2].x - p[0].x, vy = p[2].y - p[0].y, vz = p[2].z - p[0].z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-12) continue;
    const upward = Math.abs(ny) / length;
    const yLow = baseY + Math.min(p[0].y, p[1].y, p[2].y) * SCALE;
    const yHigh = baseY + Math.max(p[0].y, p[1].y, p[2].y) * SCALE;

    if (upward >= FLOOR_MIN_NORMAL_Y) {
      collision.addFloor(wx(p[0]), wz(p[0]), wx(p[1]), wz(p[1]), wx(p[2]), wz(p[2]), (yLow + yHigh) / 2);
    } else if (upward <= WALL_MAX_NORMAL_Y) {
      let best = null;
      let bestLength = 0;
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) {
        const l = Math.hypot(wx(p[b]) - wx(p[a]), wz(p[b]) - wz(p[a]));
        if (l > bestLength) { bestLength = l; best = [a, b]; }
      }
      if (bestLength >= MIN_WALL_LENGTH) collision.addWall(wx(p[best[0]]), wz(p[best[0]]), wx(p[best[1]]), wz(p[best[1]]), yLow, yHigh);
    }
  }

  // Boîte autour de la pièce, pour les balles et la vue des bots (seulement les pièces hautes)
  const top = baseY + maxY * SCALE;
  if (top >= BULLET_BOX_MIN_TOP) {
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, top, maxZ)));
  }
}
