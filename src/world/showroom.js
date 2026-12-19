// Salle d'exposition (Claude B) : place les modèles convertis dans l'arène pour qu'on puisse les voir et les tester.
// À désactiver (EXPOSITION = false dans index.js) quand le vrai jeu les placera lui-même.
import { loadModel, MODELS } from './models.js';

// [id, x, y, z, rotation en degrés autour de la verticale, tourne sur lui-même ?, solide ?]
const ITEMS = [
  // Armes : posées à 1,3 m de haut devant le point de départ (le joueur apparaît en (0, 0, 8)), elles tournent
  ['zombie_shotgun', -2.8, 1.3, 4, 0, true, false],
  ['cz_scorpion_evo', -1.4, 1.3, 4, 0, true, false],
  ['sig_sauer_mpx', 0, 1.3, 4, 0, true, false],
  ['acr_rifle', 1.4, 1.3, 4, 0, true, false],
  // Personnages : alignés, face au joueur (le modèle regarde vers +Z, on le retourne)
  ['violet_punk_girl', -2.4, 0, 14, 180, false, false],
  ['fashionable_girl', 0, 0, 14, 180, false, false],
  ['hazmat_suit', 2.4, 0, 14, 180, false, false],
  // Véhicules et bâtiment : solides (les balles s'arrêtent dessus et on ne les traverse pas)
  ['zil_130', -30, 0, 30, 90, false, true],
  ['camaro_zl1_2021', 24, 0, -30, 25, false, true],
  ['warehouse', 36, 0, 30, 0, false, true],
];

export function createShowroom(game, colliders, collision, THREE) {
  const spinning = [];

  for (const [id, x, y, z, degrees, spin, solid] of ITEMS) {
    loadModel(id)
      .then((model) => {
        model.position.set(x, y, z);
        model.rotation.y = (degrees * Math.PI) / 180;
        game.scene.add(model);
        if (spin) spinning.push(model);
        if (solid) addSolid(model, id, x, z, degrees);
      })
      .catch((error) => console.info(`Modèle « ${id} » absent (le jeu continue sans) :`, error.message));
  }

  // Un bloc invisible autour du modèle : boîte alignée sur les axes, arrête les balles, les bots et le joueur
  function addSolid(model, id, x, z, degrees) {
    const [width, height, depth] = MODELS[id].size;
    const turned = Math.abs(Math.sin((degrees * Math.PI) / 180)) > 0.99; // un quart de tour échange largeur et profondeur
    const halfX = (turned ? depth : width) / 2;
    const halfZ = (turned ? width : depth) / 2;
    const min = new THREE.Vector3(x - halfX, 0, z - halfZ);
    const max = new THREE.Vector3(x + halfX, height, z + halfZ);
    colliders.push(new THREE.Box3(min, max));
    collision.addBox(min.x, min.z, max.x, max.z, 0, height);
  }

  return {
    update(dt) {
      for (const model of spinning) model.rotation.y += dt * 0.8;
    },
  };
}
