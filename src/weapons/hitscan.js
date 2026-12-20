// Tir "instantané" : on lance un rayon depuis le centre de l'écran.
// On garde l'impact le plus proche parmi : les ennemis vivants (fournis par C)
// et les boîtes de collision du monde (fournies par B, ce qui sert de mur).
import * as THREE from 'three';

const raycaster = new THREE.Raycaster();
const CENTRE = new THREE.Vector2(0, 0);
const tmp = new THREE.Vector3();
const droite = new THREE.Vector3();
const haut = new THREE.Vector3();

// Décale une direction de tir (modifiée sur place) d'un petit angle au hasard, dans un disque.
//   direction, droite, haut : objets {x, y, z} ; droite et haut sont les axes de la caméra.
//   dispersion : angle maximum en radians (0 = tir parfaitement droit).
//   hasard : fonction qui renvoie un nombre entre 0 et 1 (Math.random, ou autre pour les tests).
export function disperser(direction, droite, haut, dispersion, hasard = Math.random) {
  if (!(dispersion > 0)) return direction;
  const rayon = dispersion * Math.sqrt(hasard()); // racine : répartition uniforme dans le disque
  const angle = hasard() * Math.PI * 2;
  const dx = Math.cos(angle) * rayon;
  const dy = Math.sin(angle) * rayon;
  direction.x += droite.x * dx + haut.x * dy;
  direction.y += droite.y * dx + haut.y * dy;
  direction.z += droite.z * dx + haut.z * dy;
  const longueur = Math.hypot(direction.x, direction.y, direction.z) || 1;
  direction.x /= longueur;
  direction.y /= longueur;
  direction.z /= longueur;
  return direction;
}

// Retourne { enemy (ou null), point, distance } ou null si rien n'est touché.
// dispersion : angle maximum (radians) dont le tir peut dévier du centre de l'écran (0 = pile au centre).
export function tirer(game, portee = 100, dispersion = 0, hasard = Math.random) {
  const camera = game.camera;
  camera.updateMatrixWorld();
  raycaster.setFromCamera(CENTRE, camera);
  raycaster.near = 0;
  raycaster.far = portee;
  const origine = raycaster.ray.origin;
  if (dispersion > 0) {
    droite.setFromMatrixColumn(camera.matrixWorld, 0); // axe « droite » de la caméra
    haut.setFromMatrixColumn(camera.matrixWorld, 1);   // axe « haut »
    disperser(raycaster.ray.direction, droite, haut, dispersion, hasard);
  }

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
