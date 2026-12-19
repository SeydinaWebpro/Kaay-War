// Gestionnaire des ennemis. Respecte CONTRACT.md : createEnemies(game) renvoie { list, update }.
import { createEnemy } from './enemy.js';

// Position de test du bot (x, y, z). PROVISOIRE : à remplacer quand on saura
// où Claude B veut faire apparaître les bots. Placée sur le côté de la caisse
// au centre, pour être visible depuis le point de départ du joueur.
const POSITION_TEST = [4, 0, -2];

export function createEnemies(game) {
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
    const enemy = createEnemy(game, position, onKilled);
    game.scene.add(enemy.object3D);
    list.push(enemy);
    return enemy;
  }

  spawn(new THREE.Vector3(...POSITION_TEST));

  const enemies = {
    list,
    update(dt) {
      // Position du joueur : il est créé après les ennemis, donc on la lit à chaque image
      // (jamais à la création). On la lit une seule fois pour tous les bots.
      const cible = game.player?.getPosition();
      for (const enemy of list) enemy.update(dt, cible);
    },
  };

  // Pour tester sans les armes de A : ouvre la console du navigateur (F12) et tape
  //   enemies.list[0].takeDamage(30)               -> le bot est touché (4 fois = il meurt)
  //   enemies.list[0].object3D.rotation.y = Math.PI -> on le fait regarder ailleurs,
  //                                                    puis on le voit se retourner vers le joueur
  // Actif seulement avec "npm run dev", jamais dans le jeu publié.
  if (import.meta.env.DEV) window.enemies = enemies;

  return enemies;
}
