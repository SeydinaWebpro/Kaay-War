// Le monde (Claude B). Voir CONTRACT.md : createWorld(game) renvoie colliders, spawnPoints, update.
// En plus du contrat : resolveMove et groundHeightAt, que le joueur (A) peut appeler pour ne pas traverser les murs.
import * as THREE from 'three';
import { createCollision } from './collision.js';
import { createArena } from './arena.js';
import { createCity } from './city.js';
import { loadVillage } from './village.js';
import { loadMioraCharacter } from './characters/miora.js';
import { createShowroom } from './showroom.js';

// Interrupteurs :
const CARTE = 'ville';             // 'ville' (ville moderne, rues, immeubles, véhicules) ou 'arene' (arène simple d'avant)
const AFFICHER_VILLAGE = true;     // seulement dans la carte 'arene' (village d'essai, fichiers dans public/models/private/village/)
const EXPOSITION = true;           // armes, personnages, véhicules et entrepôt convertis, placés dans l'arène pour les voir
const PERSONNAGE_DEMO = true;      // un personnage animé qui tourne en rond près du départ, pour vérifier le chargement

export function createWorld(game) {
  const colliders = []; // THREE.Box3 : arrêtent les balles et la vue des bots
  const collision = createCollision();

  let cityUpdate = null;
  let spawnPoints = [new THREE.Vector3(0, 0, 8)]; // le premier est celui du joueur
  if (CARTE === 'ville') {
    const city = createCity(game, colliders, collision);
    spawnPoints = city.spawnPoints;
    cityUpdate = city.update; // ciel : soleil, nuages
  } else {
    createArena(game, colliders, collision);
    if (AFFICHER_VILLAGE) loadVillage(game, colliders, collision); // arrive un peu plus tard, si ses fichiers sont présents
  }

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

  // Les modèles convertis (public/models/private/, catalogue : public/models/CATALOGUE.md)
  const showroom = EXPOSITION && CARTE !== 'ville' ? createShowroom(game, colliders, collision, THREE) : null;

  return {
    colliders,
    spawnPoints, // le premier est celui du joueur ; les autres sont répartis sur la carte (pour les bots)
    // Repousse la position { x, z } hors des obstacles (modifiée sur place). radius : épaisseur du joueur. footY : hauteur des pieds.
    resolveMove: (position, radius, footY = 0) => collision.resolveMove(position, radius, footY),
    // Hauteur du sol à (x, z) : 0, ou un plancher / une marche si les pieds sont assez haut.
    groundHeightAt: (x, z, footY = 0) => collision.groundHeightAt(x, z, footY),
    update(dt) {
      if (cityUpdate) cityUpdate(dt);
      if (showroom) showroom.update(dt);
      if (!demo) return;
      const speed = 1.6; // m/s, vitesse de marche
      angle += (speed / 3) * dt;
      demo.root.position.set(5 + Math.cos(angle) * 3, 0, 5 + Math.sin(angle) * 3);
      demo.root.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle)); // regarde dans le sens de la marche
      demo.animator.update(dt, { speed, airborne: false, crouch: 0 });
    },
  };
}
