// Menus du jeu (Claude C) : l'accueil, le centre de bataille, le menu pause et les réglages.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux, barre du haut) vient de style.js : ici, il n'y a que la structure et le comportement.
// La mise en page vient de la maquette préparée avec ChatGPT ; on n'en a gardé que ce qui existe vraiment dans le jeu
// (pas de Missions, de Boutique ni de Progression : ces choses n'existent pas, donc aucun bouton factice).
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrête et relance tout le jeu
//   game.player.lockPointer() / setSensibilite() / getSensibilite() / rejouer()
// Ce qu'il lit chez B (en lecture seule) : game.world.colliders et game.world.spawnPoints[0] (pour dessiner le plan),
// et le nom de la carte dans world/cartes.js (s'il manque, le menu s'en passe).
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'écran d'accueil s'affiche. Les vagues ne démarrent donc qu'après « Jouer ».
//   - « Jouer » (accueil) ou « Lancer » (centre de bataille) : game.resume() puis la souris est capturée
//     (cela doit se faire dans le clic, sinon le navigateur refuse).
//   - Échap en jeu : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - Si le navigateur refuse de capturer la souris (pointerlockerror), on remet le jeu en pause : un nouveau clic sur
//     « Reprendre » réessaie. Le joueur n'est donc jamais dans un jeu qui tourne sans que sa souris soit prise.
//   - Échap dans un menu : les réglages et le centre de bataille reviennent en arrière (le menu pause, lui, se ferme avec « Reprendre »).
//   - « Réglages » (barre du haut, pause) : le curseur de sensibilité ; « Retour » ramène d'où l'on vient.
//   - « Quitter la partie » : la partie est terminée (terminerPartie), retour à l'écran d'accueil. Le prochain
//     « Jouer » repart d'une partie neuve (rejouer() de A : le joueur réapparaît, les bots disparaissent, les vagues repartent).
//   - Le clavier marche partout : Tab pour passer d'un bouton à l'autre, Entrée ou Espace pour valider. Chaque écran met le
//     curseur sur son bouton principal, et on enlève le curseur des boutons quand le jeu reprend (sinon Espace, qui fait sauter,
//     appuierait encore sur le dernier bouton).

import { injecterStyles } from './style.js';
import { dessinerCarte } from './carte.js';
import { REGLES } from '../modes/waves.js';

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

// Les entrées de la barre du haut : [la vue où elle mène, son texte]
const NAVIGATION = [
  ['accueil', 'Accueil'],
  ['bataille', 'Centre de bataille'],
  ['reglages', 'Réglages'],
];

const TAILLE_PLAN_PETIT = 144; // pixels du dessin (affiché à 72 px : net sur les écrans fins)
const TAILLE_PLAN_GRAND = 640;

// game          : l'objet game du jeu (pause, resume, paused, player, world, events)
// terminerPartie: fonction qui termine la partie en cours (le mode de jeu : mode.stop())
// etatPartie    : fonction qui renvoie l'état du mode de jeu ({ resultat, totalVagues, ... }, voir getState() dans modes/waves.js)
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
  const bouton = (texte, action, principal = false, classe = '') => {
    const b = element('button', `${principal ? 'kw-bouton kw-bouton-principal' : 'kw-bouton'} ${classe}`.trim(), '', texte);
    b.addEventListener('click', action);
    return b;
  };
  const totalVagues = () => {
    const total = etatPartie().totalVagues;
    return Number.isFinite(total) ? total : REGLES.vagues;
  };

  const voile = element('div', 'kw-ecran kw-menu kw-menu-accueil', 'position:fixed;inset:0;z-index:100;overflow-y:auto;');
  voile.setAttribute('role', 'dialog');
  voile.setAttribute('aria-modal', 'true');
  voile.setAttribute('aria-label', 'Menu du jeu');

  const vues = {}; // nom de la vue -> son élément
  const principal = {}; // nom de la vue -> l'élément qui reçoit le curseur (le bouton principal)
  const creerVue = (nom, classe) => {
    const v = element('div', classe, 'display:none;');
    v.setAttribute('data-vue', nom);
    vues[nom] = v;
    return v;
  };

  // --- Le nom de la carte (B) : lu dans world/cartes.js s'il existe, sinon un nom générique ---
  let carte = { nom: 'Carte principale', description: '' };
  const textesNomCarte = []; // les éléments qui montrent le nom : mis à jour quand on le connaît
  const texteDescription = element('p', '', '');
  const montrerNomCarte = (e, avant = '', apres = '') => {
    textesNomCarte.push([e, avant, apres]);
    e.textContent = `${avant}${carte.nom}${apres}`;
    return e;
  };
  import('../world/cartes.js')
    .then((m) => {
      const premiere = m?.CARTES?.[0];
      if (!premiere || typeof premiere.nom !== 'string') return;
      carte = { nom: premiere.nom, description: typeof premiere.description === 'string' ? premiere.description : '' };
      for (const [e, avant, apres] of textesNomCarte) e.textContent = `${avant}${carte.nom}${apres}`;
      texteDescription.textContent = carte.description;
    })
    .catch(() => {}); // pas de fichier : tant pis, le nom générique reste

  // --- Les pièces communes aux deux grands écrans : la barre du haut et le pied de page ---
  const creerBarre = (actif) => {
    const barre = element('div', 'kw-barre', '');
    const marque = element('button', 'kw-marque', '');
    marque.setAttribute('aria-label', 'Kaay-War : retour à l’accueil');
    const nom = element('span', 'kw-marque-nom', '');
    nom.append(element('span', '', '', 'KAAY'), element('span', 'kw-marque-accent', '', 'WAR'));
    marque.append(nom, element('span', 'kw-marque-sous', '', 'FPS • Arène • Solo'));
    marque.addEventListener('click', () => afficher('accueil'));
    const nav = element('nav', 'kw-nav', '');
    nav.setAttribute('aria-label', 'Navigation');
    for (const [cible, texte] of NAVIGATION) {
      const lien = element('button', 'kw-nav-lien', '', texte);
      if (cible === actif) lien.setAttribute('aria-current', 'page');
      lien.addEventListener('click', () => afficher(cible, actif));
      nav.append(lien);
    }
    barre.append(marque, nav);
    return barre;
  };
  const creerPied = (...contenus) => {
    const pied = element('div', 'kw-pied', '');
    pied.append(...contenus);
    return pied;
  };

  // --- Écran d'accueil : le grand titre à gauche (le jeu reste visible derrière), les commandes et « Jouer » à droite ---
  const accueil = creerVue('accueil', 'kw-accueil');
  const total = totalVagues();
  const botsDerniereVague = REGLES.botsVague1 + (total - 1) * REGLES.botsEnPlus;
  const hero = element('div', 'kw-hero', '');
  const titre = element('h1', 'kw-h1', '');
  titre.append(element('span', '', '', 'Prépare-toi'), element('em', '', '', 'au combat.'));
  const chiffres = element('div', 'kw-chiffres', '');
  for (const [valeur, legende] of [
    [String(total), 'vagues'],
    [String(botsDerniereVague), 'bots à la dernière vague'],
    [String(REGLES.pointsParBot), 'points par bot'],
  ]) {
    const c = element('div', 'kw-chiffre', '');
    c.append(element('b', '', '', valeur), element('span', '', '', legende));
    chiffres.append(c);
  }
  hero.append(
    element('div', 'kw-kicker', '', 'Solo • Vagues de bots'),
    titre,
    element('p', 'kw-hero-texte', '', `Survis à ${total} vagues de bots`),
    chiffres,
  );
  const panneauTouches = element('div', 'kw-panneau', '');
  const rappel = element('div', 'kw-touches', '');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', 'kw-ligne', '');
    ligne.append(element('span', 'kw-touche', '', touche), element('span', '', '', action));
    rappel.append(ligne);
  }
  panneauTouches.append(element('div', 'kw-panneau-titre', '', 'Commandes'), rappel);
  const promo = element('button', 'kw-bouton kw-promo', '');
  const promoTexte = element('span', 'kw-promo-texte', '');
  promoTexte.append(element('b', '', '', 'Centre de bataille'), montrerNomCarte(element('small', '', ''), '', ' • Vagues de bots'));
  const toilePromo = element('canvas', 'kw-promo-toile', '');
  toilePromo.width = TAILLE_PLAN_PETIT;
  toilePromo.height = TAILLE_PLAN_PETIT;
  toilePromo.setAttribute('aria-hidden', 'true');
  promo.append(promoTexte, toilePromo);
  promo.addEventListener('click', () => afficher('bataille'));
  const boutonJouer = bouton('Jouer', jouer, true, 'kw-jouer');
  const rail = element('div', 'kw-rail', '');
  rail.append(panneauTouches, promo, boutonJouer);
  const corps = element('div', 'kw-corps', '');
  corps.append(hero, rail);
  accueil.append(
    creerBarre('accueil'),
    corps,
    creerPied(element('span', '', '', 'Kaay-War • Solo contre des bots'), element('span', '', '', 'Échap : pause pendant la partie')),
  );
  principal.accueil = boutonJouer;

  // --- Centre de bataille : le mode, la carte (dessinée à partir du vrai monde) et les infos, avec « Lancer » ---
  const bataille = creerVue('bataille', 'kw-bataille');
  const titreBataille = element('div', 'kw-bataille-titre', '');
  const retourTitre = element('button', 'kw-retour', '', '‹');
  retourTitre.setAttribute('aria-label', 'Retour à l’accueil');
  retourTitre.addEventListener('click', () => afficher('accueil'));
  const blocTitre = element('div', '', '');
  blocTitre.append(element('small', '', '', 'Sélection de partie'), element('h1', '', '', 'Centre de bataille'));
  titreBataille.append(retourTitre, blocTitre);

  const modes = element('div', 'kw-modes', '');
  const mode = element('div', 'kw-mode', '', 'Vagues de bots');
  mode.setAttribute('aria-current', 'true');
  modes.append(mode);

  const sectionCarte = element('section', '', '');
  const titreCarte = element('div', 'kw-section-titre', '', 'Carte');
  titreCarte.append(element('small', '', '', 'Le terrain de la partie'));
  const cadreCarte = element('div', 'kw-carte', '');
  const toileCarte = element('canvas', 'kw-carte-toile', '');
  toileCarte.width = TAILLE_PLAN_GRAND;
  toileCarte.height = TAILLE_PLAN_GRAND;
  toileCarte.setAttribute('role', 'img');
  toileCarte.setAttribute('aria-label', 'Plan de la carte vu du dessus');
  const infoCarte = element('div', 'kw-carte-info', '');
  infoCarte.append(
    montrerNomCarte(element('b', '', '')),
    texteDescription,
    element('div', 'kw-legende', '', 'Ton point de départ'),
  );
  cadreCarte.append(toileCarte, infoCarte);
  sectionCarte.append(titreCarte, cadreCarte);

  const infos = element('aside', 'kw-panneau kw-infos', '');
  infos.append(
    element('div', 'kw-panneau-titre', '', 'Informations du mode'),
    element('h2', '', '', 'Vagues de bots'),
    element('p', '', '', 'Seul contre des bots, de plus en plus nombreux. La partie est gagnée à la fin de la dernière vague, perdue si tu meurs.'),
  );
  const ligneInfo = (nom, valeur) => {
    const l = element('div', 'kw-info-ligne', '');
    l.append(element('span', '', '', nom), valeur);
    return l;
  };
  infos.append(
    ligneInfo('Vagues', element('b', '', '', String(total))),
    ligneInfo('Bots', element('b', '', '', `${REGLES.botsVague1}, puis +${REGLES.botsEnPlus} par vague`)),
    ligneInfo('Score', element('b', '', '', `${REGLES.pointsParBot} points par bot`)),
    ligneInfo('Carte', montrerNomCarte(element('b', '', ''))),
  );
  const boutonLancer = bouton('Lancer', jouer, true, 'kw-jouer');
  infos.append(boutonLancer);

  const corpsBataille = element('div', 'kw-bataille-corps', '');
  corpsBataille.append(titreBataille, modes, sectionCarte, infos);
  const pied = element('button', 'kw-pied-lien', '', '‹ Retour à l’accueil');
  pied.addEventListener('click', () => afficher('accueil'));
  bataille.append(creerBarre('bataille'), corpsBataille, creerPied(pied, element('span', '', '', 'Kaay-War • Centre de bataille')));
  principal.bataille = boutonLancer;

  // --- Menu pause ---
  const pause = creerVue('pause', 'kw-panneau kw-vue-centre');
  const boutonReprendre = bouton('Reprendre', reprendre, true);
  pause.append(
    element('div', 'kw-titre', '', 'Pause'),
    boutonReprendre,
    bouton('Réglages', () => afficher('reglages', 'pause')),
    bouton('Quitter la partie', quitter),
  );
  principal.pause = boutonReprendre;

  // --- Réglages : la sensibilité de la souris ---
  const reglages = creerVue('reglages', 'kw-panneau kw-vue-centre');
  const texteSensibilite = element('div', 'kw-reglage', '');
  const curseur = element('input', 'kw-curseur', '');
  curseur.type = 'range';
  curseur.min = String(SENSIBILITE_MIN);
  curseur.max = String(SENSIBILITE_MAX);
  curseur.step = String(SENSIBILITE_PAS);
  curseur.setAttribute('aria-label', 'Sensibilité de la souris');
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
  principal.reglages = curseur;

  voile.append(accueil, bataille, pause, reglages);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'bataille', 'pause', 'reglages', ou 'aucune' (on joue)
  let vue = 'aucune';
  // La vue où mène « Retour » dans les réglages : 'accueil', 'bataille' ou 'pause'
  let retourReglages = 'pause';
  // Vrai après « Quitter la partie » : le prochain « Jouer » doit repartir d'une partie neuve
  let besoinNouvellePartie = false;

  // Le plan est un plus : si son dessin échoue, les menus doivent marcher quand même
  function redessiner(nom) {
    try {
      const depart = game.world?.spawnPoints?.[0];
      if (nom === 'accueil') dessinerCarte(toilePromo, game.world?.colliders, depart);
      if (nom === 'bataille') dessinerCarte(toileCarte, game.world?.colliders, depart);
    } catch {
      /* pas de plan, pas de problème */
    }
  }

  function afficher(nom, retour) {
    vue = nom;
    if (nom === 'reglages' && (retour === 'accueil' || retour === 'bataille' || retour === 'pause')) retourReglages = retour;
    voile.className = `kw-ecran kw-menu kw-menu-${nom}`;
    voile.style.display = nom === 'aucune' ? 'none' : '';
    for (const [id, v] of Object.entries(vues)) v.style.display = id === nom ? '' : 'none';
    if (nom === 'aucune') {
      document.activeElement?.blur?.(); // le jeu reprend : plus aucun bouton ne doit réagir à Espace ou Entrée
      return;
    }
    if (nom === 'reglages') {
      const actuelle = game.player?.getSensibilite?.();
      const valeur = Number.isFinite(actuelle) ? actuelle : 1;
      curseur.value = String(valeur);
      texteSensibilite.textContent = `Sensibilité de la souris : ${valeur.toFixed(1)}`;
    }
    redessiner(nom);
    principal[nom]?.focus?.({ preventScroll: true });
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

  // Pendant la partie, le menu n'a rien à faire (un menu déjà là, jeu en pause, joueur mort, partie finie)
  const enJeu = () => vue === 'aucune' && !game.paused && !game.player?.dead && etatPartie().resultat === null;

  // Échap en jeu : le navigateur libère la souris tout seul, on ouvre alors le menu pause.
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return; // la souris vient d'être capturée : rien à faire
    if (!enJeu()) return;
    game.pause?.();
    afficher('pause');
  });

  // Le navigateur refuse de capturer la souris : on ne laisse pas tourner un jeu que le joueur ne contrôle pas.
  document.addEventListener('pointerlockerror', () => {
    if (!enJeu()) return;
    game.pause?.();
    afficher('pause');
  });

  // Échap dans un menu : on revient en arrière (réglages, centre de bataille). Le menu pause se ferme avec « Reprendre ».
  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Escape') return;
    if (vue === 'reglages') {
      e.preventDefault?.();
      afficher(retourReglages);
    } else if (vue === 'bataille') {
      e.preventDefault?.();
      afficher('accueil');
    }
  });

  // Au chargement : le jeu est en pause derrière l'écran d'accueil
  game.pause?.();
  afficher('accueil');
}
