// Petit compteur de performance (Claude B), affiché en haut à gauche quand l'adresse du jeu contient ?stats=1
// Il montre : images par seconde, triangles dessinés, nombre d'objets dessinés, et la mémoire des textures.
export function createStats(game) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;padding:6px 9px;background:rgba(0,0,0,.65);color:#9f9;font:12px/1.4 monospace;white-space:pre;pointer-events:none;border-radius:4px';
  document.body.appendChild(box);
  let frames = 0, time = 0;
  return {
    update(dt) {
      frames++;
      time += dt;
      if (time < 0.5) return;
      const info = game.renderer && game.renderer.info;
      const fps = Math.round(frames / time);
      box.textContent = `${fps} images/s` + (info ? `\n${(info.render.triangles / 1e6).toFixed(2)} M triangles\n${info.render.calls} objets dessinés\n${info.memory.textures} textures` : '');
      frames = 0;
      time = 0;
    },
  };
}
