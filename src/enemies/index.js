// Gestionnaire des ennemis. Respecte CONTRACT.md : createEnemies(game) renvoie { list, update }.
// J'ajoute aussi spawn(position) et mode (les vagues) : ça n'enlève rien au contrat.
// Il écoute aussi game:reset (le joueur rejoue) : il retire les bots et remet les vagues à zéro.
// Le mode de jeu est lancé ici : ça évite de toucher à main.js, qui est à Claude A.
import { createEnemy } from './enemy.js';
import { chargerPersonnage } from './apparence.js';
import { creerNavigation } from './navigation.js';
import { createWaves } from '../modes/waves.js';
import { createWaveBanner } from '../ui/waveBanner.js';
import { createEndScreen } from '../ui/endScreen.js';
import { createMenus } from '../ui/menus.js';

// Où apparaissent les bots : les points d'apparition du monde de Claude B (world.spawnPoints). Le premier
// est celui du joueur : on ne le prend pas, les suivants sont pour les bots (aujourd'hui 18 points, répartis
// dans toute la ville). Le nombre de points est aussi le nombre maximum de bots dans une vague.
// Si le monde n'en donne pas (ancienne arène d'essai : un seul point), on retombe sur ces 8 positions
// de secours (x, y, z), choisies pour l'ancien monde de test (joueur en (0, 0, 8)).
const POSITIONS_DE_SECOURS = [
  [4, 0, -2],
  [-9, 0, -5],
  [12, 0, 6],
  [-14, 0, 12],
  [8, 0, -12],
  [-16, 0, -3],
  [16, 0, -6],
  [-6, 0, 20],
];

// Les positions des bots (x, y, z), lues dans le monde à chaque vague.
function positionsDuMonde(game) {
  const points = game.world?.spawnPoints;
  const depuisLeMonde = Array.isArray(points)
    ? points.slice(1).filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.z)).map((p) => [p.x, Number.isFinite(p.y) ? p.y : 0, p.z])
    : [];
  return depuisLeMonde.length > 0 ? depuisLeMonde : POSITIONS_DE_SECOURS;
}

// Pour tester dans la console du navigateur (F12, avec "npm run dev"), "game" est fourni par main.js :
//   game.enemies.list.slice().forEach((e) => e.takeDamage(100))  -> tue tous les bots
//   game.enemies.mode.getState()                          -> vague, score, bots restants...
//   game.enemies.spawn(new game.THREE.Vector3(5, 0, -5))  -> ajoute un bot
//   game.player.takeDamage(30)                            -> le joueur est touché
//   game.camera.position.set(-3, 1.7, 0)                  -> téléporte le joueur

// Second paramètre facultatif (pour les tests) :
//   apparence : la fonction qui charge le personnage des bots
//   chasse    : false = les bots qui ne voient pas le joueur restent sur place (comportement d'avant l'étape C10)
export function createEnemies(game, { apparence = chargerPersonnage, chasse = true } = {}) {
  const { THREE } = game;
  const list = []; // les ennemis actuellement dans le jeu
  // La navigation : elle lit les obstacles du monde (world.colliders) quand un bot en a besoin.
  const nav = chasse ? creerNavigation(() => game.world?.colliders) : null;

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

  // L'écran de victoire : « Rejouer » appelle le rejouer() de A (CONTRACT.md), qui émet ensuite game:reset.
  const endScreen = createEndScreen({ onReplay: () => game.player?.rejouer?.() });
  const mode = createWaves({
    events: game.events,
    list,
    spawnAt: ([x, y, z]) => spawn(new THREE.Vector3(x, y, z)),
    positions: () => positionsDuMonde(game),
    joueur: () => game.player?.getPosition?.(), // pas d'apparition à moins de 10 m du joueur
  });

  // L'écran d'accueil et le menu pause. Le jeu est mis en pause tout de suite : les vagues ne démarrent qu'au clic sur « Jouer ».
  // « Quitter la partie » termine le mode de jeu (mode.stop()).
  createMenus({ game, terminerPartie: () => mode.stop(), etatPartie: () => mode.getState() });
  const banner = createWaveBanner(); // (créé en dernier)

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
    nav, // la navigation des bots (null si chasse: false)
    update(dt) {
      nav?.debutImage(); // nouvelle image : les recherches de chemin recommencent à zéro
      mode.update(dt); // peut faire apparaître une vague
      // Le joueur est créé après les ennemis : on lit sa position à chaque image
      // (jamais à la création), une seule fois pour tous les bots.
      // Une fois la partie perdue ou gagnée, les bots ne voient plus personne : ils s'arrêtent et ne tirent plus.
      const cible = mode.getState().resultat ? undefined : game.player?.getPosition();
      // Les obstacles viennent du monde de B (CONTRACT.md : world.colliders).
      const colliders = game.world?.colliders ?? [];
      // Chaque bot reçoit la liste de tous les bots, pour ne pas leur rentrer dedans.
      for (const enemy of list) enemy.update(dt, cible, colliders, list, nav);
      const etat = mode.getState();
      banner.update(etat);
      endScreen.update(etat, dt);
    },
  };
}
