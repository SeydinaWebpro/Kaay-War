// Joueur (Claude A). Étape 14 : écran de mort et « Entrée pour rejouer ».
import { createLook } from './look.js';
import { createMovement } from './move.js';
import { createWeapons } from '../weapons/index.js';
import { createHud } from '../hud/index.js';

const HAUTEUR_YEUX = 1.7;
const DELAI_REJOUER = 1.5; // secondes après la mort avant de pouvoir rejouer (évite un appui par accident)

export function createPlayer(game) {
  const spawn = game.world.spawnPoints[0] ?? new game.THREE.Vector3(0, 0, 0);
  game.camera.position.set(spawn.x, spawn.y + HAUTEUR_YEUX, spawn.z);

  const look = createLook(game.camera, game.renderer.domElement);
  const movement = createMovement(game.camera, look, spawn.y, game.world);
  const hud = createHud(game);
  const weapons = createWeapons(game, {
    onHit: (ennemi, estMort) => hud.marqueurTouche(estMort),
  });

  let depuisMort = 0;        // secondes écoulées depuis la mort
  let consigneAffichee = false;

  const player = {
    health: 100,
    look,
    movement,
    weapons,
    get dead() {
      return this.health <= 0;
    },
    getPosition: () => game.camera.position.clone(),

    takeDamage(amount) {
      if (this.dead) return; // un joueur mort ne prend plus de dégâts
      this.health = Math.max(0, this.health - amount);
      game.events.emit('player:damaged', { amount, health: this.health });
      if (this.health === 0) {
        movement.setDead(true);
        weapons.setActif(false);
        depuisMort = 0;
        consigneAffichee = false;
        hud.ecranMort(true); // « Tu es mort » ; la consigne arrive après un court délai
        game.events.emit('player:died', {});
      }
    },

    // Fait réapparaître le joueur : vie pleine, munitions pleines, debout.
    // `point` (THREE.Vector3, optionnel) : sinon un point d'apparition du monde au hasard.
    respawn(point) {
      const points = game.world.spawnPoints;
      const p = point ?? points[Math.floor(Math.random() * points.length)] ?? spawn;
      this.health = 100;
      movement.reset(p.x, p.y, p.z);
      weapons.reset();
      weapons.setActif(true);
      hud.ecranMort(false);
    },

    // Le joueur choisit de rejouer : il réapparaît et on prévient les autres (événement 'game:reset').
    rejouer() {
      this.respawn();
      game.events.emit('game:reset', {});
    },

    update(dt) {
      if (this.dead) {
        depuisMort += dt;
        if (!consigneAffichee && depuisMort >= DELAI_REJOUER) {
          consigneAffichee = true;
          hud.ecranMort(true, 'Appuie sur Entrée pour rejouer');
        }
      }
      movement.update(dt);
      weapons.update(dt);
      hud.update({ vie: this.health, ...weapons.getState() });
    },
  };

  // Entrée (ou Entrée du pavé numérique) : rejouer, une fois le délai passé.
  document.addEventListener('keydown', (e) => {
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && player.dead && depuisMort >= DELAI_REJOUER) {
      player.rejouer();
    }
  });

  return player;
}
