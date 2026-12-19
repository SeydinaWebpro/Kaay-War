// Joueur (Claude A). Étape 7 : souris + ZQSD + saut + accroupi + tir + interface + collisions + retours visuels.
import { createLook } from './look.js';
import { createMovement } from './move.js';
import { createWeapons } from '../weapons/index.js';
import { createHud } from '../hud/index.js';

const HAUTEUR_YEUX = 1.7;

export function createPlayer(game) {
  const spawn = game.world.spawnPoints[0] ?? new game.THREE.Vector3(0, 0, 0);
  game.camera.position.set(spawn.x, spawn.y + HAUTEUR_YEUX, spawn.z);

  const look = createLook(game.camera, game.renderer.domElement);
  const movement = createMovement(game.camera, look, spawn.y, game.world);
  const hud = createHud(game);
  const weapons = createWeapons(game, {
    onHit: (ennemi, estMort) => hud.marqueurTouche(estMort),
  });

  const player = {
    health: 100,
    look,
    movement,
    weapons,
    getPosition: () => game.camera.position.clone(),
    takeDamage(amount) {
      this.health = Math.max(0, this.health - amount);
      game.events.emit('player:damaged', { amount, health: this.health });
      if (this.health === 0) game.events.emit('player:died', {});
    },
    update(dt) {
      movement.update(dt);
      weapons.update(dt);
      hud.update({ vie: this.health, ...weapons.getState() });
    },
  };
  return player;
}
