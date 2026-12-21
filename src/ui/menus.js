// Menus du jeu (Claude C) : l'écran d'accueil, le menu pause et les réglages.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrête et relance tout le jeu
//   game.player.lockPointer() / setSensibilite() / getSensibilite() / rejouer()
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'écran d'accueil s'affiche. Les vagues ne démarrent donc qu'après « Jouer ».
//   - « Jouer » : game.resume() puis la souris est capturée (cela doit se faire dans le clic, sinon le navigateur refuse).
//   - Échap : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - « Quitter la partie » : la partie est terminée (terminerPartie), retour à l'écran d'accueil. Le prochain
//     « Jouer » repart d'une partie neuve (rejouer() de A : le joueur réapparaît, les bots disparaissent, les vagues repartent).

// Le rappel des touches de l'écran d'accueil : [touche, ce qu'elle fait]
export const TOUCHES = [
  ['ZQSD', 'marcher'],
  ['Maj', 'courir'],
  ['Espace', 'sauter'],
  ['C', 's’accroupir'],
  ['Clic gauche', 'tirer'],
  ['Clic droit', 'viser'],
  ['R', 'recharger'],
  ['E', 'ramasser'],
  ['1 et 2', 'changer d’arme'],
  ['Entrée', 'rejouer après la mort'],
];

// Sensibilité de la souris : de 0,2 à 3 (1 = normal), voir CONTRACT.md §4
const SENSIBILITE_MIN = 0.2;
const SENSIBILITE_MAX = 3;
const SENSIBILITE_PAS = 0.1;

const STYLE_TITRE = 'font-size:72px;font-weight:bold;letter-spacing:4px;color:#ffd34d;margin-bottom:28px;';
const STYLE_BOUTON =
  'display:block;min-width:280px;margin:10px auto 0;padding:14px 40px;font-size:24px;font-weight:bold;cursor:pointer;' +
  'border:0;border-radius:8px;background:#ffd34d;color:#222;';

// game          : l'objet game du jeu (pause, resume, paused, player, events)
// terminerPartie: fonction qui termine la partie en cours (le mode de jeu : mode.stop())
// etatPartie    : fonction qui renvoie l'état du mode de jeu ({ resultat, ... }, voir getState() dans modes/waves.js)
export function createMenus({ game, terminerPartie, etatPartie }) {
  const element = (tag, css, texte) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  const bouton = (texte, action) => {
    const b = element('button', STYLE_BOUTON, texte);
    b.addEventListener('click', action);
    return b;
  };

  const voile = element(
    'div',
    'position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;overflow-y:auto;' +
      'background:rgba(8,12,18,0.88);text-align:center;font-family:sans-serif;color:#fff;user-select:none;',
  );

  // --- Écran d'accueil ---
  const accueil = element('div', 'display:none;');
  const rappel = element('div', 'display:inline-block;margin-top:36px;text-align:left;font-size:18px;line-height:1.7;');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', '');
    const t = element('span', 'display:inline-block;min-width:140px;font-weight:bold;color:#ffd34d;', touche);
    const a = element('span', '', action);
    ligne.append(t, a);
    rappel.append(ligne);
  }
  accueil.append(element('div', STYLE_TITRE, 'Kaay-War'), bouton('Jouer', jouer), rappel);

  // --- Menu pause ---
  const pause = element('div', 'display:none;');
  pause.append(
    element('div', STYLE_TITRE, 'Pause'),
    bouton('Reprendre', reprendre),
    bouton('Réglages', () => afficher('reglages')),
    bouton('Quitter la partie', quitter),
  );

  // --- Réglages : la sensibilité de la souris ---
  const reglages = element('div', 'display:none;');
  const texteSensibilite = element('div', 'font-size:22px;margin-bottom:12px;');
  const curseur = element('input', 'width:320px;');
  curseur.type = 'range';
  curseur.min = String(SENSIBILITE_MIN);
  curseur.max = String(SENSIBILITE_MAX);
  curseur.step = String(SENSIBILITE_PAS);
  curseur.addEventListener('input', () => {
    const retenue = game.player?.setSensibilite?.(Number(curseur.value));
    const valeur = Number.isFinite(retenue) ? retenue : Number(curseur.value);
    curseur.value = String(valeur);
    texteSensibilite.textContent = `Sensibilité de la souris : ${valeur.toFixed(1)}`;
  });
  reglages.append(
    element('div', STYLE_TITRE, 'Réglages'),
    texteSensibilite,
    curseur,
    bouton('Retour', () => afficher('pause')),
  );

  voile.append(accueil, pause, reglages);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'pause', 'reglages', ou 'aucune' (on joue)
  let vue = 'aucune';
  // Vrai après « Quitter la partie » : le prochain « Jouer » doit repartir d'une partie neuve
  let besoinNouvellePartie = false;

  function afficher(nom) {
    vue = nom;
    voile.style.display = nom === 'aucune' ? 'none' : 'flex';
    accueil.style.display = nom === 'accueil' ? 'block' : 'none';
    pause.style.display = nom === 'pause' ? 'block' : 'none';
    reglages.style.display = nom === 'reglages' ? 'block' : 'none';
    if (nom === 'reglages') {
      const actuelle = game.player?.getSensibilite?.();
      const valeur = Number.isFinite(actuelle) ? actuelle : 1;
      curseur.value = String(valeur);
      texteSensibilite.textContent = `Sensibilité de la souris : ${valeur.toFixed(1)}`;
    }
  }

  function jouer() {
    if (besoinNouvellePartie) {
      besoinNouvellePartie = false;
      game.player?.rejouer?.(); // le joueur réapparaît, game:reset : les bots disparaissent et les vagues repartent de zéro
    }
    afficher('aucune');
    game.resume?.();
    game.player?.lockPointer?.(); // dans le clic : le navigateur l'accepte
  }

  function reprendre() {
    afficher('aucune');
    game.resume?.();
    game.player?.lockPointer?.();
  }

  function quitter() {
    terminerPartie();
    besoinNouvellePartie = true;
    afficher('accueil'); // le jeu reste en pause
  }

  // Échap : le navigateur libère la souris tout seul, on ouvre alors le menu pause.
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return; // la souris vient d'être capturée : rien à faire
    if (vue !== 'aucune' || game.paused) return; // un menu est déjà là, ou le jeu est déjà en pause
    if (game.player?.dead) return; // le joueur est mort : A affiche « Tu es mort »
    if (etatPartie().resultat !== null) return; // partie finie : l'écran de victoire a libéré la souris lui-même
    game.pause?.();
    afficher('pause');
  });

  // Au chargement : le jeu est en pause derrière l'écran d'accueil
  game.pause?.();
  afficher('accueil');
}
