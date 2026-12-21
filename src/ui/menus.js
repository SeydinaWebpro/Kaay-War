// Menus du jeu (Claude C) : l'écran d'accueil, le menu pause et les réglages.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux) vient de style.js : ici, il n'y a que la structure et le comportement.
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
//   - « Réglages » (sur l'accueil et dans la pause) : le curseur de sensibilité de la souris ; « Retour » ramène d'où l'on vient.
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

import { injecterStyles } from './style.js';

// Sensibilité de la souris : de 0,2 à 3 (1 = normal), voir CONTRACT.md §4
const SENSIBILITE_MIN = 0.2;
const SENSIBILITE_MAX = 3;
const SENSIBILITE_PAS = 0.1;

// game          : l'objet game du jeu (pause, resume, paused, player, events)
// terminerPartie: fonction qui termine la partie en cours (le mode de jeu : mode.stop())
// etatPartie    : fonction qui renvoie l'état du mode de jeu ({ resultat, ... }, voir getState() dans modes/waves.js)
export function createMenus({ game, terminerPartie, etatPartie }) {
  injecterStyles();
  // Un élément : sa balise, ses classes (voir style.js), son style de position/affichage, son texte
  const element = (tag, classe, css, texte) => {
    const e = document.createElement(tag);
    e.className = classe;
    e.style.cssText = css;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  const bouton = (texte, action, principal = false) => {
    const b = element('button', principal ? 'kw-bouton kw-bouton-principal' : 'kw-bouton', '', texte);
    b.addEventListener('click', action);
    return b;
  };

  const voile = element(
    'div',
    'kw-ecran kw-menu',
    'position:fixed;inset:0;z-index:100;display:flex;overflow-y:auto;',
  );

  // --- Écran d'accueil : le titre à gauche (le jeu reste visible derrière), les commandes à droite ---
  const accueil = element('div', 'kw-accueil', 'display:none;');
  const total = etatPartie().totalVagues;
  const gauche = element('div', '', '');
  gauche.append(
    element('div', 'kw-titre', '', 'Kaay-War'),
    element('div', 'kw-sous-titre', '', Number.isFinite(total) ? `Survis à ${total} vagues de bots` : 'Survis aux vagues de bots'),
  );
  const panneauTouches = element('div', 'kw-panneau', '');
  const rappel = element('div', 'kw-touches', '');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', 'kw-ligne', '');
    ligne.append(element('span', 'kw-touche', '', touche), element('span', '', '', action));
    rappel.append(ligne);
  }
  panneauTouches.append(element('div', 'kw-panneau-titre', '', 'Commandes'), rappel);
  const droite = element('div', 'kw-colonne-droite', '');
  droite.append(panneauTouches, bouton('Jouer', jouer, true), bouton('Réglages', () => afficher('reglages', 'accueil')));
  accueil.append(gauche, droite);

  // --- Menu pause ---
  const pause = element('div', 'kw-panneau kw-vue-centre', 'display:none;');
  pause.append(
    element('div', 'kw-titre', '', 'Pause'),
    bouton('Reprendre', reprendre, true),
    bouton('Réglages', () => afficher('reglages', 'pause')),
    bouton('Quitter la partie', quitter),
  );

  // --- Réglages : la sensibilité de la souris ---
  const reglages = element('div', 'kw-panneau kw-vue-centre', 'display:none;');
  const texteSensibilite = element('div', 'kw-reglage', '');
  const curseur = element('input', 'kw-curseur', '');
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
    element('div', 'kw-titre', '', 'Réglages'),
    texteSensibilite,
    curseur,
    bouton('Retour', () => afficher(retourReglages)),
  );

  voile.append(accueil, pause, reglages);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'pause', 'reglages', ou 'aucune' (on joue)
  let vue = 'aucune';
  // La vue où mène « Retour » dans les réglages : 'accueil' ou 'pause'
  let retourReglages = 'pause';
  // Vrai après « Quitter la partie » : le prochain « Jouer » doit repartir d'une partie neuve
  let besoinNouvellePartie = false;

  function afficher(nom, retour) {
    vue = nom;
    if (nom === 'reglages' && retour) retourReglages = retour;
    voile.style.display = nom === 'aucune' ? 'none' : 'flex';
    accueil.style.display = nom === 'accueil' ? 'grid' : 'none';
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
