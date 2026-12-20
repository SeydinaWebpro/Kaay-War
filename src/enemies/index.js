// Gestionnaire des ennemis. Respecte CONTRACT.md : createEnemies(game) renvoie { list, update }.
// J'ajoute aussi spawn(position) et mode (les vagues) : ça n'enlève rien au contrat.
// Il écoute aussi game:reset (le joueur rejoue) : il retire les bots et remet les vagues à zéro.
// Le mode de jeu est lancé ici : ça évite de toucher à main.js, qui est à Claude A.
import { createEnemy } from './enemy.js';
import { chargerPersonnage } from './apparence.js';
import { createWaves } from '../modes/waves.js';
import { createWaveBanner } from '../ui/waveBanner.js';

// Endroits où les bots apparaissent (x, y, z), en mètres. PROVISOIRES : à remplacer quand on
// saura où Claude B veut faire apparaître les bots (aujourd'hui son monde n'a qu'un seul point
// d'apparition, celui du joueur). Choisis pour le monde de test actuel : un sol de 60 m × 60 m,
// une caisse au centre, le joueur qui démarre en (0, 0, 8). Chacun voit le joueur au départ.
// Le nombre de positions est aussi le nombre maximum de bots dans une vague.
const POSITIONS_APPARITION = [
  [4, 0, -2],
  [-9, 0, -5],
  [12, 0, 6],
  [-14, 0, 12],
  [8, 0, -12],
  [-16, 0, -3],
  [16, 0, -6],
  [-6, 0, 20],
];

// Pour tester dans la console du navigateur (F12, avec "npm run dev"), "game" est fourni par main.js :
//   game.enemies.list.slice().forEach((e) => e.takeDamage(100))  -> tue tous les bots
//   game.enemies.mode.getState()                          -> vague, score, bots restants...
//   game.enemies.spawn(new game.THREE.Vector3(5, 0, -5))  -> ajoute un bot
//   game.player.takeDamage(30)                            -> le joueur est touché
//   game.camera.position.set(-3, 1.7, 0)                  -> téléporte le joueur

// Second paramètre facultatif (pour les tests) : { apparence } = la fonction qui charge le personnage des bots.
export function createEnemies(game, { apparence = chargerPersonnage } = {}) {
  const { THREE } = game;
  const list = []; // les ennemis actuellement dans le jeu

  // Appelée par un bot quand il meurt : on le retire, puis on prévient (contrat : enemy:killed).
  function onKilled(enemy) {
    game.scene.remove(enemy.object3D);
    const index = list.indexOf(enemy);
    if (index !== -1) list.splice(index, 1);
    game.events.emit('enemy:killed', { enemy });
  }

  function spawn(position) {
    const enemy = createEnemy(game, position, onKilled, apparence);
    game.scene.add(enemy.object3D);
    list.push(enemy);
    return enemy;
  }

  // On charge les fichiers du personnage tout de suite (la vague 1 arrive 5 s plus tard) : les bots
  // apparaissent alors directement habillés. S'ils sont absents, on ne fait rien : les bots restent des capsules.
  Promise.resolve().then(apparence).catch(() => {});

  const banner = createWaveBanner();
  const mode = createWaves({
    events: game.events,
    list,
    spawnAt: ([x, y, z]) => spawn(new THREE.Vector3(x, y, z)),
    positions: POSITIONS_APPARITION,
  });

  // Le joueur rejoue (CONTRACT.md : game:reset, émis par A) : on retire tous les bots, sans points ni
  // enemy:killed, puis les vagues repartent de zéro (vague 1 dans 5 s, score à 0).
  game.events.on('game:reset', () => {
    for (const enemy of list.splice(0)) {
      game.scene.remove(enemy.object3D);
      enemy.retirer();
    }
    mode.reset();
  });

  return {
    list,
    spawn,
    mode,
    update(dt) {
      mode.update(dt); // peut faire apparaître une vague
      // Le joueur est créé après les ennemis : on lit sa position à chaque image
      // (jamais à la création), une seule fois pour tous les bots.
      // Une fois la partie perdue ou gagnée, les bots ne voient plus personne : ils s'arrêtent et ne tirent plus.
      const cible = mode.getState().resultat ? undefined : game.player?.getPosition();
      // Les obstacles viennent du monde de B (CONTRACT.md : world.colliders).
      const colliders = game.world?.colliders ?? [];
      // Chaque bot reçoit la liste de tous les bots, pour ne pas leur rentrer dedans.
      for (const enemy of list) enemy.update(dt, cible, colliders, list);
      banner.update(mode.getState());
    },
  };
}
