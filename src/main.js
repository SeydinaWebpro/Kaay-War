// Point d'entrée du jeu. Il assemble les 3 parties selon CONTRACT.md.
// Fichier géré par Claude A (modifications sur demande, via l'utilisateur).
import * as THREE from 'three';
import { events } from './core/events.js';
import { createWorld } from './world/index.js';
import { createPlayer } from './player/index.js';
import { createEnemies } from './enemies/index.js';
import { installerPause } from './core/pause.js';
import { createMesure } from './core/mesure.js';
import { createQualite, niveauInitial, NIVEAUX } from './core/qualite.js';

const canvas = document.getElementById('game');
// Qualité graphique : Basse par défaut (petit PC). Le lissage des bords se choisit à la création du moteur de rendu.
const qualiteDepart = NIVEAUX[niveauInitial()];
const renderer = new THREE.WebGLRenderer({ canvas, antialias: qualiteDepart.antialias, powerPreference: 'high-performance' });

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a7c4);

const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 500);

// L'objet "game" est donné à chaque partie (voir CONTRACT.md).
const game = { THREE, scene, camera, renderer, events, world: null, player: null, enemies: null };

// En mode développement seulement : permet de tester dans la console du navigateur (ex. game.player.takeDamage(30)).
if (import.meta.env.DEV) window.game = game;

installerPause(game); // game.paused / game.pause() / game.resume() pour les menus
createQualite(game, { antialiasInitial: qualiteDepart.antialias }); // F9 : change la qualité ; règle aussi la résolution
const mesure = createMesure(game); // F3 (ou ?fps=1) : affiche les FPS, triangles et appels de dessin
game.world = createWorld(game);
game.enemies = createEnemies(game);
game.player = createPlayer(game);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05); // secondes, plafonné
  if (!game.paused) { // en pause : on redessine l'image, mais plus rien ne bouge
    game.world.update(dt);
    game.enemies.update(dt);
    game.player.update(dt);
  }
  renderer.render(scene, camera);
  mesure.image();
  requestAnimationFrame(loop);
}
loop();
