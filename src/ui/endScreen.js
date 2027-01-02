// Écran de victoire (Claude C) : un voile sombre avec « Victoire ! », le score et un bouton « Rejouer ».
// C'est un simple élément HTML posé par-dessus le jeu, comme l'interface de A.
//
// Et la défaite ? Elle est déjà prise en charge par Claude A : « Tu es mort » puis Entrée pour rejouer.
// Le bandeau du haut (waveBanner.js) y affiche la vague atteinte et le score. Cet écran-ci ne s'affiche donc
// que pour la victoire, et ne touche jamais à la touche Entrée quand le joueur est mort (A s'en occupe).
//
// Rejouer = appeler onReplay() (le gestionnaire des ennemis le branche sur game.player.rejouer(), voir CONTRACT.md) :
// le joueur réapparaît, A émet game:reset, et les bots et les vagues repartent de zéro.

import { injecterStyles } from './style.js';

// Le texte de l'écran de fin. Le mode Classique le donne lui-même (etat.ecranFin : victoire ET défaite, car là, perdre n'est pas mourir) ;
// le mode vagues : seulement la victoire (la défaite, c'est l'écran « Tu es mort » de A).
function finDe(etat) {
  if (etat.ecranFin) return etat.ecranFin;
  if (etat.resultat === 'victoire') return { titre: 'Victoire !', details: `Tu as terminé les ${etat.totalVagues} vagues`, score: `Score : ${etat.score}` };
  return null;
}

const DELAI_AVANT_REJOUER = 1.5; // secondes : évite de rejouer par accident (le joueur tirait encore au moment de la victoire)

// onReplay      : appelée quand le joueur choisit de rejouer
// relacherSouris: libère la souris pour qu'on puisse cliquer sur le bouton (par défaut : la vraie fonction du navigateur)
export function createEndScreen({ onReplay, relacherSouris = () => document.exitPointerLock?.() }) {
  injecterStyles(); // l'apparence (couleurs, bouton) est dans style.js
  const element = (tag, classe, css, texte) => {
    const e = document.createElement(tag);
    e.className = classe;
    e.style.cssText = css;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  const voile = element(
    'div',
    'kw-ecran kw-victoire',
    'position:fixed;inset:0;z-index:10;display:none;align-items:center;justify-content:center;flex-direction:column;text-align:center;',
  );
  const titre = element('div', 'kw-titre', '', 'Victoire !');
  const details = element('div', 'kw-victoire-details', '');
  const score = element('div', 'kw-victoire-score', '');
  const bouton = element('button', 'kw-bouton kw-bouton-principal', 'display:none;', 'Rejouer');
  const consigne = element('div', 'kw-consigne', 'display:none;', 'ou appuie sur Entrée');
  voile.append(titre, details, score, bouton, consigne);
  document.body.append(voile);

  let affiche = false; // le voile est visible
  let depuis = 0; // secondes depuis l'apparition du voile
  let pret = false; // le délai est passé : on peut rejouer
  let demande = false; // un « rejouer » a déjà été demandé pendant cette image

  function rejouer() {
    if (!affiche || !pret || demande) return;
    demande = true;
    onReplay();
  }

  bouton.addEventListener('click', rejouer);
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    if (!affiche || !pret) return;
    e.preventDefault?.();
    rejouer();
  });

  function montrer(fin) {
    affiche = true;
    depuis = 0;
    pret = false;
    titre.textContent = fin.titre;
    details.textContent = fin.details;
    score.textContent = fin.score;
    voile.style.display = 'flex';
  }

  function cacher() {
    affiche = false;
    voile.style.display = 'none';
    bouton.style.display = 'none';
    consigne.style.display = 'none';
  }

  return {
    // etat = { vague, totalVagues, phase, resultat, restants, score, secondes }  (voir getState() dans modes/waves.js),
    // ou celui du Classique (avec ecranFin : voir modes/classique.js)
    update(etat, dt) {
      demande = false;
      const fin = finDe(etat);
      if (!fin) {
        if (affiche) cacher();
        return;
      }
      if (!affiche) montrer(fin);
      depuis += dt;
      if (!pret && depuis >= DELAI_AVANT_REJOUER) {
        pret = true;
        bouton.style.display = 'inline-block';
        consigne.style.display = 'block';
        relacherSouris(); // le curseur réapparaît : on peut cliquer sur « Rejouer »
      }
    },
  };
}
