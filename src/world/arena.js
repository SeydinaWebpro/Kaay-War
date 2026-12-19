// L'arène de base (Claude B) : un grand sol, des murs d'enceinte, des caisses et des murs de couverture.
// Tout est fait de formes simples ; les modèles 3D viendront remplacer ces formes plus tard.
import * as THREE from 'three';

export const ARENA_HALF = 55; // l'arène fait 110 m x 110 m (de -55 à +55)

const WALL_THICKNESS = 1;
const WALL_HEIGHT = 5;

// Caisses et murs de couverture : [centre x, centre z, largeur, hauteur, profondeur, couleur]
// (placés à l'écart des points d'apparition des bots et du joueur)
const OBSTACLES = [
  [0, -10, 2.2, 2.2, 2.2, 0x8a6a3b],
  [-22, -20, 2.2, 2.2, 2.2, 0x8a6a3b],
  [22, -20, 2.2, 2.2, 2.2, 0x8a6a3b],
  [-26, 14, 2.2, 2.2, 2.2, 0x7d6034],
  [26, 14, 2.2, 2.2, 2.2, 0x7d6034],
  [-12, -12, 6, 1.3, 0.7, 0x6f6f6a],
  [13, -15, 6, 1.3, 0.7, 0x6f6f6a],
  [-20, 3, 0.7, 1.3, 6, 0x6f6f6a],
  [21, 4, 0.7, 1.3, 6, 0x6f6f6a],
  [0, 24, 8, 1.3, 0.7, 0x6f6f6a],
  [-8, 28, 2.2, 2.2, 2.2, 0x8a6a3b],
  [9, 31, 2.2, 2.2, 2.2, 0x7d6034],
  [-34, -6, 4, 3, 4, 0x5e6a73],
  [34, -4, 4, 3, 4, 0x5e6a73],
];

// Ajoute un bloc à la scène et à toutes les listes de collision, et le renvoie
function addBlock(scene, colliders, collision, centerX, centerZ, width, height, depth, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({ color }));
  mesh.position.set(centerX, height / 2, centerZ);
  scene.add(mesh);
  const min = new THREE.Vector3(centerX - width / 2, 0, centerZ - depth / 2);
  const max = new THREE.Vector3(centerX + width / 2, height, centerZ + depth / 2);
  colliders.push(new THREE.Box3(min, max)); // pour les balles et la vue des bots
  collision.addBox(min.x, min.z, max.x, max.z, 0, height); // pour les déplacements
  return mesh;
}

export function createArena(game, colliders, collision) {
  const size = ARENA_HALF * 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: 0x556b4f }));
  ground.rotation.x = -Math.PI / 2;
  game.scene.add(ground);

  // Enceinte : quatre murs autour de l'arène
  const length = size + WALL_THICKNESS * 2;
  const offset = ARENA_HALF + WALL_THICKNESS / 2;
  addBlock(game.scene, colliders, collision, 0, -offset, length, WALL_HEIGHT, WALL_THICKNESS, 0x4a4f55);
  addBlock(game.scene, colliders, collision, 0, offset, length, WALL_HEIGHT, WALL_THICKNESS, 0x4a4f55);
  addBlock(game.scene, colliders, collision, -offset, 0, WALL_THICKNESS, WALL_HEIGHT, length, 0x4a4f55);
  addBlock(game.scene, colliders, collision, offset, 0, WALL_THICKNESS, WALL_HEIGHT, length, 0x4a4f55);

  for (const [x, z, w, h, d, color] of OBSTACLES) addBlock(game.scene, colliders, collision, x, z, w, h, d, color);

  game.scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(10, 20, 5);
  game.scene.add(sun);
}

export { OBSTACLES };
