// PLACEHOLDER de l'étape 0 — Claude A le remplacera (caméra souris, ZQSD...).
export function createPlayer(game) {
  const spawn = game.world.spawnPoints[0] ?? new game.THREE.Vector3(0, 0, 0);
  game.camera.position.set(spawn.x, spawn.y + 1.7, spawn.z);
  game.camera.lookAt(0, 1, 0);

  return {
    health: 100,
    getPosition: () => game.camera.position.clone(),
    takeDamage(amount) {
      this.health = Math.max(0, this.health - amount);
      game.events.emit('player:damaged', { amount, health: this.health });
    },
    update(dt) {},
  };
}
