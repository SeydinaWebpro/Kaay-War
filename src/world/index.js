// Le monde (Claude B). Voir CONTRACT.md : createWorld(game) renvoie colliders, spawnPoints, update.
// En plus du contrat : resolveMove et groundHeightAt, que le joueur (A) peut appeler pour ne pas traverser les murs.
// Il n'y a plus qu'une seule carte : la Grande Île (island.js), dont la ville (city.js) est le centre.
import * as THREE from 'three';
import { createCollision } from './collision.js';
import { createIsland } from './island.js';
import { loadMioraCharacter } from './characters/miora.js';

const PERSONNAGE_DEMO = true; // un personnage animé qui tourne en rond près du départ, pour vérifier le chargement

export function createWorld(game) {
  const colliders = []; // THREE.Box3 : arrêtent les balles et la vue des bots
  const collision = createCollision();

  const ile = createIsland(game, colliders, collision);
  const spawnPoints = ile.spawnPoints; // le premier est celui du joueur (centre de la ville), les autres sont répartis sur l'île

  // Personnage de démonstration : il marche en cercle (rayon 3 m) autour du point (5, 0, 5)
  let demo = null;
  let angle = 0;
  if (PERSONNAGE_DEMO) {
    loadMioraCharacter()
      .then((character) => {
        demo = character;
        game.scene.add(character.root);
      })
      .catch((error) => console.info('Personnage de démonstration absent (le jeu continue sans) :', error.message));
  }

  return {
    colliders,
    spawnPoints,
    // Repousse la position { x, z } hors des obstacles (modifiée sur place). radius : épaisseur du joueur. footY : hauteur des pieds.
    resolveMove: (position, radius, footY = 0) => collision.resolveMove(position, radius, footY),
    // Hauteur du sol à (x, z) : 0, ou un plancher / une marche si les pieds sont assez haut.
    groundHeightAt: (x, z, footY = 0) => collision.groundHeightAt(x, z, footY),
    update(dt) {
      ile.update(dt); // ciel, ombres, objets lointains
      if (!demo) return;
      const speed = 1.6; // m/s, vitesse de marche
      angle += (speed / 3) * dt;
      demo.root.position.set(5 + Math.cos(angle) * 3, 0, 5 + Math.sin(angle) * 3);
      demo.root.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle)); // regarde dans le sens de la marche
      demo.animator.update(dt, { speed, airborne: false, crouch: 0 });
    },
  };
}
