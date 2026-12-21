// Pause du jeu (Claude A), pour les menus de C. Voir CONTRACT.md §4 et §5.
//   game.paused   : true quand le jeu est arrêté (rien ne bouge, plus de tirs, les bots n'agissent plus) ; l'image reste affichée
//   game.pause()  : arrête le jeu (émet `game:paused`)
//   game.resume() : reprend (émet `game:resumed`)
// Un menu de départ peut mettre le jeu en pause dès le chargement, puis appeler game.resume() quand on clique sur « Jouer ».
export function installerPause(game) {
  game.paused = false;
  game.pause = () => {
    if (game.paused) return;
    game.paused = true;
    game.events.emit('game:paused', {});
  };
  game.resume = () => {
    if (!game.paused) return;
    game.paused = false;
    game.events.emit('game:resumed', {});
  };
}
