// Bandeau du mode vagues (Claude C) : une ligne de texte en haut de l'écran.
// C'est un simple élément HTML posé par-dessus le jeu, comme l'interface de A. Il est en haut
// au centre : il ne gêne ni le viseur (centre), ni la vie (bas gauche), ni les munitions (bas droite).

import { injecterStyles } from './style.js';

// etat = { vague, totalVagues, phase, resultat, restants, score, secondes }  (voir getState() dans modes/waves.js)
function texte(etat) {
  const total = etat.totalVagues;
  if (etat.resultat === 'victoire') return `Victoire ! ${total} vagues terminées · Score : ${etat.score}`;
  if (etat.resultat === 'defaite') return `Défaite · Vague ${etat.vague}/${total} · Score : ${etat.score}`;
  if (etat.phase === 'fini') return `Terminé · Vague ${etat.vague}/${total} · Score : ${etat.score}`;
  if (etat.phase === 'pause') return `Vague ${etat.vague + 1}/${total} dans ${etat.secondes} s · Score : ${etat.score}`;
  return `Vague ${etat.vague}/${total} · Bots restants : ${etat.restants} · Score : ${etat.score}`;
}

// La classe de style du bandeau : liseré rouge après une défaite (le rouge ne sert qu'à signaler le danger), turquoise après une victoire.
function classe(etat) {
  if (etat.resultat === 'victoire') return 'kw-bandeau kw-bandeau-victoire';
  if (etat.resultat === 'defaite') return 'kw-bandeau kw-bandeau-alerte';
  return 'kw-bandeau';
}

export function createWaveBanner() {
  injecterStyles(); // l'apparence est dans style.js
  const element = document.createElement('div');
  element.className = 'kw-bandeau';
  element.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);pointer-events:none;';
  document.body.append(element);

  // On ne touche à la page que si le texte (ou la classe) a changé.
  let dernierTexte = null;
  let derniereClasse = 'kw-bandeau';

  let visible = true;

  return {
    // Montre ou cache le bandeau (le mode Classique a sa propre barre : ui/scoreHud.js).
    visible(v) {
      if (v === visible) return;
      visible = v;
      element.style.display = v ? '' : 'none';
    },
    update(etat) {
      const c = classe(etat);
      if (c !== derniereClasse) {
        derniereClasse = c;
        element.className = c;
      }
      const t = texte(etat);
      if (t === dernierTexte) return;
      dernierTexte = t;
      element.textContent = t;
    },
  };
}
