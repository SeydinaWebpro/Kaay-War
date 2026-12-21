// Écran de victoire (Claude C) : un voile sombre avec « Victoire ! », le score et un bouton « Rejouer ».
// C'est un simple élément HTML posé par-dessus le jeu, comme l'interface de A.
//
// Et la défaite ? Elle est déjà prise en charge par Claude A : « Tu es mort » puis Entrée pour rejouer.
// Le bandeau du haut (waveBanner.js) y affiche la vague atteinte et le score. Cet écran-ci ne s'affiche donc
// que pour la victoire, et ne touche jamais à la touche Entrée quand le joueur est mort (A s'en occupe).
//
// Rejouer = appeler onReplay() (le gestionnaire des ennemis le branche sur game.player.rejouer(), voir CONTRACT.md) :
// le joueur réapparaît, A émet game:reset, et les bots et les vagues repartent de zéro.

const DELAI_AVANT_REJOUER = 1.5; // secondes : évite de rejouer par accident (le joueur tirait encore au moment de la victoire)

// onReplay      : appelée quand le joueur choisit de rejouer
// relacherSouris: libère la souris pour qu'on puisse cliquer sur le bouton (par défaut : la vraie fonction du navigateur)
export function createEndScreen({ onReplay, relacherSouris = () => document.exitPointerLock?.() }) {
  const voile = document.createElement('div');
  voile.style.cssText =
    'position:fixed;inset:0;z-index:10;display:none;align-items:center;justify-content:center;flex-direction:column;' +
    'background:rgba(0,0,0,0.6);text-align:center;font-family:sans-serif;color:#fff;text-shadow:0 0 4px #000;user-select:none;';

  const titre = document.createElement('div');
  titre.style.cssText = 'font-size:64px;font-weight:bold;letter-spacing:2px;color:#ffd34d;';
  titre.textContent = 'Victoire !';
  const details = document.createElement('div');
  details.style.cssText = 'font-size:24px;margin-top:12px;';
  const score = document.createElement('div');
  score.style.cssText = 'font-size:36px;font-weight:bold;margin-top:12px;';
  const bouton = document.createElement('button');
  bouton.textContent = 'Rejouer';
  bouton.style.cssText =
    'display:none;margin-top:28px;padding:14px 40px;font-size:26px;font-weight:bold;cursor:pointer;' +
    'border:0;border-radius:8px;background:#ffd34d;color:#222;';
  const consigne = document.createElement('div');
  consigne.style.cssText = 'display:none;font-size:18px;margin-top:12px;';
  consigne.textContent = 'ou appuie sur Entrée';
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

  function montrer(etat) {
    affiche = true;
    depuis = 0;
    pret = false;
    details.textContent = `Tu as terminé les ${etat.totalVagues} vagues`;
    score.textContent = `Score : ${etat.score}`;
    voile.style.display = 'flex';
  }

  function cacher() {
    affiche = false;
    voile.style.display = 'none';
    bouton.style.display = 'none';
    consigne.style.display = 'none';
  }

  return {
    // etat = { vague, totalVagues, phase, resultat, restants, score, secondes }  (voir getState() dans modes/waves.js)
    update(etat, dt) {
      demande = false;
      if (etat.resultat !== 'victoire') {
        if (affiche) cacher();
        return;
      }
      if (!affiche) montrer(etat);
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
