// Compteur de vitesse (Claude A) : pour savoir CE QUI ralentit le jeu sur un petit PC. Touche F3 : affiche / cache un petit cadre en haut à droite.
// Ou ouvrir le jeu avec ?fps=1 (affiché dès le départ). Il montre :
//   FPS       : images par seconde (moyenne sur une demi-seconde). Plus c'est haut, mieux c'est : 60 = fluide, moins de 30 = saccadé.
//   ms        : durée d'une image (16 ms = 60 FPS) et la pire image de la demi-seconde (les saccades)
//   triangles : ce que la carte graphique dessine à chaque image (budget du projet : 300 000 pour la carte, 30 000 par personnage)
//   appels    : « draw calls », le nombre d'objets dessinés séparément (moins de 300 = bien)
//   bots      : bots vivants
// Usage (main.js) :  const mesure = createMesure(game);  puis, à la fin de chaque image :  mesure.image();
export function createMesure(game, { document: doc = globalThis.document, fenetre = globalThis.window, maintenant = () => globalThis.performance.now() } = {}) {
  let visible = false;
  let boite = null;
  let dernier = null, somme = 0, nb = 0, pire = 0, depuis = 0;

  function creer() {
    if (boite || !doc?.createElement) return;
    boite = doc.createElement('div');
    boite.style.cssText = 'position:fixed;right:12px;top:12px;z-index:60;padding:6px 10px;background:rgba(0,0,0,0.65);color:#9dffb0;font:12px/1.4 monospace;border-radius:6px;pointer-events:none;white-space:pre;display:none;';
    doc.body?.append(boite);
  }
  function montrer(v) {
    visible = v; creer();
    if (boite) boite.style.display = v ? 'block' : 'none';
    dernier = null; somme = 0; nb = 0; pire = 0; depuis = 0;
  }

  try { if (new URLSearchParams(fenetre?.location?.search ?? '').get('fps') === '1') montrer(true); } catch { /* adresse illisible */ }
  doc?.addEventListener?.('keydown', (e) => { if (e.code === 'F3' && !e.repeat) { e.preventDefault?.(); montrer(!visible); } });

  const m = {
    get visible() { return visible; },
    montrer,
    // à appeler une fois par image, APRÈS renderer.render()
    image() {
      if (!visible) return;
      const t = maintenant();
      if (dernier !== null) {
        const ms = t - dernier;
        somme += ms; nb++; depuis += ms; if (ms > pire) pire = ms;
        if (depuis >= 500) {
          const moy = somme / nb;
          const info = game.renderer?.info;
          const bots = game.enemies?.list?.filter?.((e) => e.alive)?.length;
          boite.textContent =
            `${Math.round(1000 / moy)} FPS\n${moy.toFixed(1)} ms (pire ${pire.toFixed(0)} ms)\n` +
            `${info ? Math.round(info.render.triangles / 1000) + ' k triangles' : '?'}\n${info ? info.render.calls + ' appels' : '?'}\n` +
            `${bots ?? '?'} bots`;
          somme = 0; nb = 0; pire = 0; depuis = 0;
        }
      }
      dernier = t;
    },
  };
  game.mesure = m;
  return m;
}
