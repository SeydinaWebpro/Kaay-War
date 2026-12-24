// Le monde (Claude B). Voir CONTRACT.md : createWorld(game) renvoie colliders, spawnPoints, update.
// En plus du contrat : resolveMove et groundHeightAt, que le joueur (A) peut appeler pour ne pas traverser les murs.
// Il n'y a plus qu'une seule carte : la Grande Île (island.js), dont la ville (city.js) est le centre.
import * as THREE from 'three';
import { createCollision } from './collision.js';
import { createIsland, ILE_DEMI_TAILLE } from './island.js';
import { createAvion } from './avion.js';
import { createLargages } from './largages.js';
import { loadMioraCharacter } from './characters/miora.js';

const PERSONNAGE_DEMO = true; // un personnage animé qui tourne en rond près du départ, pour vérifier le chargement

export function createWorld(game) {
  const colliders = []; // THREE.Box3 : arrêtent les balles et la vue des bots
  const collision = createCollision();

  const ile = createIsland(game, colliders, collision);
  const avion = createAvion(game, ILE_DEMI_TAILLE); // l'avion de largage de la bataille royale (voir avion.js)
  const largages = createLargages(game, avion, colliders, collision); // caisses larguées par l'avion, fumigène rouge (voir largages.js)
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
    largages, // largages.demarrer(), caisseProche(x, z), ouvrir(caisse), positions() (voir src/world/largages.js)
    avion, // avion.lancer({ duree }), avion.position, avion.enVol... (voir src/world/avion.js)
    // Pour la grande carte de A (touche M) : noms et centres des zones, et le lac (voir CONTRACT.md)
    carte: {
      zones: [
        { nom: 'Ville', x: 0, z: 0 },
        { nom: 'Forêt et camp', x: 0, z: -150 },
        { nom: 'Rochers', x: 142, z: -142 },
        { nom: 'Port', x: 155, z: 0 },
        { nom: 'Dépôt de pétrole', x: 149, z: 159 },
        { nom: 'Base militaire', x: 0, z: 158 },
        { nom: 'Ferme et village', x: -145, z: 50 },
      ],
      lac: { x: 0, z: 0, rayon: 0 }, // plus de lac : une rivière traverse l'île (liste de points ci-dessous)
      riviere: ile.riviere,        // [{ x, z, largeur }] d'ouest en est, à tracer en bleu sur la carte
    },
    // Repousse la position { x, z } hors des obstacles (modifiée sur place). radius : épaisseur du joueur. footY : hauteur des pieds.
    resolveMove: (position, radius, footY = 0) => collision.resolveMove(position, radius, footY),
    // Hauteur du sol à (x, z) : 0, ou un plancher / une marche si les pieds sont assez haut.
    groundHeightAt: (x, z, footY = 0) => collision.groundHeightAt(x, z, footY),
    update(dt) {
      ile.update(dt); // ciel, ombres, objets lointains
      avion.update(dt);
      largages.update(dt);
      if (!demo) return;
      const speed = 1.6; // m/s, vitesse de marche
      angle += (speed / 3) * dt;
      demo.root.position.set(5 + Math.cos(angle) * 3, 0, 5 + Math.sin(angle) * 3);
      demo.root.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle)); // regarde dans le sens de la marche
      demo.animator.update(dt, { speed, airborne: false, crouch: 0 });
    },
  };
}
