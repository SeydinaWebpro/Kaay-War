// Bandeau du mode vagues (Claude C) : une ligne de texte en haut de l'écran.
// C'est un simple élément HTML posé par-dessus le jeu, comme l'interface de A. Il est en haut
// au centre : il ne gêne ni le viseur (centre), ni la vie (bas gauche), ni les munitions (bas droite).

// etat = { vague, totalVagues, phase, resultat, restants, score, secondes }  (voir getState() dans modes/waves.js)
function texte(etat) {
  const total = etat.totalVagues;
  if (etat.resultat === 'victoire') return `Victoire ! ${total} vagues terminées · Score : ${etat.score}`;
  if (etat.resultat === 'defaite') return `Défaite · Vague ${etat.vague}/${total} · Score : ${etat.score}`;
  if (etat.phase === 'fini') return `Terminé · Vague ${etat.vague}/${total} · Score : ${etat.score}`;
  if (etat.phase === 'pause') return `Vague ${etat.vague + 1}/${total} dans ${etat.secondes} s · Score : ${etat.score}`;
  return `Vague ${etat.vague}/${total} · Bots restants : ${etat.restants} · Score : ${etat.score}`;
}

export function createWaveBanner() {
  const element = document.createElement('div');
  element.style.cssText =
    'position:fixed;top:16px;left:50%;transform:translateX(-50%);pointer-events:none;' +
    'font-family:sans-serif;font-size:20px;font-weight:bold;color:#fff;' +
    'text-shadow:0 0 4px #000;user-select:none;white-space:nowrap;';
  document.body.append(element);

  // On ne touche à la page que si le texte a changé.
  let dernierTexte = null;

  return {
    update(etat) {
      const t = texte(etat);
      if (t === dernierTexte) return;
      dernierTexte = t;
      element.textContent = t;
    },
  };
}
