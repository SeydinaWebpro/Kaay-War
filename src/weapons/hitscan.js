// Tir "instantané" : on lance un rayon depuis le centre de l'écran.
// On garde l'impact le plus proche parmi : les ennemis vivants (fournis par C)
// et les boîtes de collision du monde (fournies par B, ce qui sert de mur).
import * as THREE from 'three';

const raycaster = new THREE.Raycaster();
const CENTRE = new THREE.Vector2(0, 0);
const tmp = new THREE.Vector3();

// Retourne { enemy (ou null), point, distance } ou null si rien n'est touché.
export function tirer(game, portee = 100) {
  const camera = game.camera;
  camera.updateMatrixWorld();
  raycaster.setFromCamera(CENTRE, camera);
  raycaster.near = 0;
  raycaster.far = portee;
  const origine = raycaster.ray.origin;

  let meilleur = null;

  for (const enemy of game.enemies.list) {
    if (!enemy.alive) continue;
    const touches = raycaster.intersectObject(enemy.object3D, true);
    if (touches.length > 0 && (!meilleur || touches[0].distance < meilleur.distance)) {
      meilleur = { enemy, point: touches[0].point.clone(), distance: touches[0].distance };
    }
  }

  for (const boite of game.world.colliders) {
    if (boite.containsPoint(origine)) continue; // on ne tire pas "depuis l'intérieur"
    const p = raycaster.ray.intersectBox(boite, tmp);
    if (!p) continue;
    const distance = origine.distanceTo(p);
    if (distance <= portee && (!meilleur || distance < meilleur.distance)) {
      meilleur = { enemy: null, point: p.clone(), distance };
    }
  }

  return meilleur;
}
