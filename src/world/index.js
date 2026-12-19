// PLACEHOLDER de l'étape 0 — Claude B le remplacera par le vrai monde.
import * as THREE from 'three';

export function createWorld(game) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x556b4f })
  );
  ground.rotation.x = -Math.PI / 2;
  game.scene.add(ground);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({ color: 0x8a6a3b })
  );
  crate.position.set(0, 1, 0);
  game.scene.add(crate);

  game.scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(10, 20, 5);
  game.scene.add(sun);

  return {
    colliders: [new THREE.Box3().setFromObject(crate)],
    spawnPoints: [new THREE.Vector3(0, 0, 8)],
    update(dt) {},
  };
}
