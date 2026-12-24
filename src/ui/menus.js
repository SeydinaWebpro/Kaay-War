// Menus du jeu (Claude C) : l'accueil (lobby), les commandes, les réglages et le menu pause.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux sans bordures) vient de style.js ; le décor 3D de l'accueil (le personnage et son
// arme devant une ville dans la brume) vient de lobby3d.js. Ici, il n'y a que la structure et le comportement.
// La mise en page suit le schéma du guide d'interface (page 5) : barre du haut avec seulement les sections qui existent
// (Accueil, Commandes, Réglages), personnage à gauche, informations à droite, gros bouton « Jouer » en bas à droite.
// Rien d'inventé : pas de Missions, de Boutique ni de Progression, puisque ces choses n'existent pas dans le jeu.
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrêtent et relancent tout le jeu
//   game.player.lockPointer() / setSensibilite() / getSensibilite() / rejouer()
// Ce qu'il lit chez B (en lecture seule) : game.world.colliders et game.world.spawnPoints[0] (pour dessiner le plan),
// le nom de la carte dans world/cartes.js (s'il manque, le menu s'en passe), et, via lobby3d.js, le personnage et l'arme.
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'accueil s'affiche. Les vagues ne démarrent donc qu'après « Jouer ».
//   - « Jouer » : game.resume() puis la souris est capturée (cela doit se faire dans le clic, sinon le navigateur refuse).
//   - Échap en jeu : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - Si le navigateur refuse de capturer la souris (pointerlockerror), on remet le jeu en pause : un nouveau clic sur
//     « Reprendre » réessaie. Le joueur n'est donc jamais dans un jeu qui tourne sans que sa souris soit prise.
//   - Échap dans un menu : les réglages et les commandes reviennent en arrière (le menu pause, lui, se ferme avec « Reprendre »).
//   - « Réglages » : le curseur de sensibilité ; « Retour » ramène d'où l'on vient (accueil ou pause).
//   - « Quitter la partie » : la partie est terminée (terminerPartie), retour à l'accueil. Le prochain « Jouer » repart d'une
//     partie neuve (rejouer() de A : le joueur réapparaît, les bots disparaissent, les vagues repartent).
//   - Le clavier marche partout : Tab pour passer d'un bouton à l'autre, Entrée ou Espace pour valider. Chaque écran met le
//     curseur sur son bouton principal, et on enlève le curseur des boutons quand le jeu reprend (sinon Espace, qui fait sauter,
//     appuierait encore sur le dernier bouton).
//   - Tant que l'accueil est visible, le décor 3D tourne et la scène du jeu est masquée ; elle revient dès qu'on joue ou qu'on
//     est en pause (voir lobby3d.js). Si la 3D ne démarre pas, le fond dégradé reste et tout le reste marche.

import { injecterStyles } from './style.js';
import { dessinerCarte } from './carte.js';
import { creerLobby3D } from './lobby3d.js';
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
  ['commandes', 'Commandes'],
  ['reglages', 'Réglages'],
];

const TAILLE_PLAN = 168; // pixels du dessin du plan (affiché à 84 px : net sur les écrans fins)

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

  const voile = element('div', 'kw-ecran kw-menu kw-menu-lobby', 'position:fixed;inset:0;z-index:100;');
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
  const montrerNomCarte = (e) => {
    textesNomCarte.push(e);
    e.textContent = carte.nom;
    return e;
  };
  import('../world/cartes.js')
    .then((m) => {
      const premiere = m?.CARTES?.[0];
      if (!premiere || typeof premiere.nom !== 'string') return;
      carte = { nom: premiere.nom, description: typeof premiere.description === 'string' ? premiere.description : '' };
      for (const e of textesNomCarte) e.textContent = carte.nom;
      texteDescription.textContent = carte.description;
    })
    .catch(() => {}); // pas de fichier : tant pis, le nom générique reste

  // --- Le fond : un dégradé (CSS), le décor 3D dedans, puis des voiles qui fondent le tout ---
  const fond = element('div', 'kw-fond', '');
  fond.setAttribute('aria-hidden', 'true');
  // La photo du monument (fichier à côté de ce module) : elle apparaît en fondu quand elle est chargée ; si elle manque, le dégradé reste
  const photo = element('div', 'kw-fond-photo', '');
  const image = element('img', 'kw-fond-image', '');
  image.alt = '';
  image.addEventListener('load', () => { image.className = 'kw-fond-image kw-charge'; });
  image.addEventListener('error', () => { photo.style.display = 'none'; });
  image.src = new URL('./fond-accueil.jpg', import.meta.url).href;
  const cadre = element('div', 'kw-fond-cadre', ''); // le cadre de la photo : la teinte doit couvrir la photo et rien d'autre
  cadre.append(image, element('div', 'kw-fond-duo', ''));
  photo.append(cadre);
  fond.append(photo);
  let lobby = null;
  try {
    lobby = creerLobby3D({ conteneur: fond, game });
  } catch (erreur) {
    console.info('Décor 3D de l’accueil non démarré (le fond dégradé reste) :', erreur?.message ?? erreur);
  }
  fond.append(element('div', 'kw-fond-teinte', ''));

  // --- La barre du haut ---
  const navLiens = {};
  const barre = element('div', 'kw-barre', '');
  const marque = element('button', 'kw-marque', '');
  marque.setAttribute('aria-label', 'Kaay-War : retour à l’accueil');
  const nomMarque = element('span', 'kw-marque-nom', '');
  nomMarque.append(element('span', '', '', 'KAAY'), element('span', 'kw-marque-accent', '', 'WAR'));
  marque.append(nomMarque, element('span', 'kw-marque-sous', '', 'FPS • Arène • Solo'));
  marque.addEventListener('click', () => afficher('accueil'));
  const nav = element('nav', 'kw-nav', '');
  nav.setAttribute('aria-label', 'Navigation');
  for (const [cible, texte] of NAVIGATION) {
    const lien = element('button', 'kw-nav-lien', '', texte);
    lien.addEventListener('click', () => (cible === 'reglages' ? afficher('reglages', 'accueil') : afficher(cible)));
    navLiens[cible] = lien;
    nav.append(lien);
  }
  barre.append(marque, nav);

  // --- Accueil : le mode et la carte (vraies informations), avec « Jouer » en dessous ---
  const total = totalVagues();
  const botsDerniereVague = REGLES.botsVague1 + (total - 1) * REGLES.botsEnPlus;
  const accueil = creerVue('accueil', 'kw-vue-lobby');
  const carteMode = element('div', 'kw-verre', '');
  const chiffres = element('div', 'kw-chiffres', '');
  for (const [valeur, legende] of [
    [String(total), 'vagues'],
    [String(botsDerniereVague), 'bots à la fin'],
    [String(REGLES.pointsParBot), 'points par bot'],
  ]) {
    const c = element('div', 'kw-chiffre', '');
    c.append(element('b', '', '', valeur), element('span', '', '', legende));
    chiffres.append(c);
  }
  carteMode.append(
    element('div', 'kw-kicker', '', 'Mode de jeu • Solo'),
    element('h1', 'kw-verre-titre', '', 'Vagues de bots'),
    element('p', '', '', `Seul contre des bots de plus en plus nombreux. Survis à ${total} vagues pour gagner ; si tu meurs, la partie est perdue.`),
    chiffres,
  );
  const carteCarte = element('div', 'kw-verre kw-carte-ligne', '');
  const toilePlan = element('canvas', 'kw-carte-toile', '');
  toilePlan.width = TAILLE_PLAN;
  toilePlan.height = TAILLE_PLAN;
  toilePlan.setAttribute('role', 'img');
  toilePlan.setAttribute('aria-label', 'Plan de la carte vu du dessus');
  const texteCarte = element('div', '', '');
  texteCarte.append(
    element('div', 'kw-kicker', '', 'Carte'),
    montrerNomCarte(element('h2', 'kw-verre-titre', '')),
    texteDescription,
    element('div', 'kw-legende', '', 'Ton point de départ'),
  );
  carteCarte.append(toilePlan, texteCarte);
  accueil.append(carteMode, carteCarte);

  // --- Commandes : le rappel des touches ---
  const commandes = creerVue('commandes', 'kw-vue-lobby');
  const panneauTouches = element('div', 'kw-verre', '');
  const rappel = element('div', 'kw-touches', '');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', 'kw-ligne', '');
    ligne.append(element('span', 'kw-touche', '', touche), element('span', '', '', action));
    rappel.append(ligne);
  }
  panneauTouches.append(element('div', 'kw-kicker', '', 'Clavier et souris'), element('h1', 'kw-verre-titre', '', 'Commandes'), rappel);
  commandes.append(panneauTouches);

  // --- Réglages : la sensibilité de la souris (deux exemplaires : dans l'accueil, et au centre quand on vient de la pause) ---
  const sensibilites = []; // [curseur, texte] de chaque exemplaire
  const creerReglages = (nom, classe, titreClasse) => {
    const v = creerVue(nom, classe);
    const texte = element('div', 'kw-reglage', '');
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
      texte.textContent = `Sensibilité de la souris : ${valeur.toFixed(1)}`;
    });
    const retour = element('button', 'kw-lien', '', '‹ Retour');
    retour.addEventListener('click', () => afficher(retourReglages));
    const contenu = element('div', titreClasse === 'pause' ? '' : 'kw-verre', '');
    contenu.append(
      titreClasse === 'pause' ? element('div', 'kw-titre', '', 'Réglages') : element('div', 'kw-kicker', '', 'Jeu'),
      ...(titreClasse === 'pause' ? [] : [element('h1', 'kw-verre-titre', '', 'Réglages')]),
      texte,
      curseur,
      retour,
    );
    v.append(contenu);
    sensibilites.push([curseur, texte]);
    principal[nom] = curseur;
    return v;
  };
  const reglages = creerReglages('reglages', 'kw-vue-lobby', 'lobby');

  // --- Le bouton « Jouer » et le pied de page de l'accueil ---
  const boutonJouer = bouton('Jouer', jouer, true, 'kw-jouer');
  principal.accueil = boutonJouer;
  principal.commandes = boutonJouer;

  const vuesLobby = element('div', 'kw-vues', '');
  vuesLobby.append(accueil, commandes, reglages);
  const colonne = element('div', 'kw-colonne', '');
  colonne.append(vuesLobby, boutonJouer);
  const corps = element('div', 'kw-corps', '');
  corps.append(element('div', 'kw-aide', '', 'Échap : pause pendant la partie'), colonne);
  const lobbyEl = element('div', 'kw-lobby', '');
  lobbyEl.append(barre, corps);

  // --- Menu pause (centré, au-dessus du jeu figé) ---
  const zonePause = element('div', 'kw-pause', '');
  const pause = creerVue('pause', 'kw-verre kw-centre');
  const boutonReprendre = bouton('Reprendre', reprendre, true);
  pause.append(
    element('div', 'kw-titre', '', 'Pause'),
    boutonReprendre,
    bouton('Réglages', () => afficher('reglages', 'pause')),
    bouton('Quitter la partie', quitter),
  );
  principal.pause = boutonReprendre;
  const reglagesPause = creerReglages('reglages-pause', 'kw-verre kw-centre', 'pause');
  zonePause.append(pause, reglagesPause);

  voile.append(fond, lobbyEl, zonePause);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'commandes', 'reglages', 'pause', ou 'aucune' (on joue)
  let vue = 'aucune';
  // La vue où mène « Retour » dans les réglages : 'accueil' ou 'pause'
  let retourReglages = 'pause';
  // Vrai après « Quitter la partie » : le prochain « Jouer » doit repartir d'une partie neuve
  let besoinNouvellePartie = false;

  // Le plan est un plus : si son dessin échoue, les menus doivent marcher quand même
  function redessiner() {
    try {
      dessinerCarte(toilePlan, game.world?.colliders, game.world?.spawnPoints?.[0]);
    } catch {
      /* pas de plan, pas de problème */
    }
  }

  function afficher(nom, retour) {
    vue = nom;
    if (nom === 'reglages' && (retour === 'accueil' || retour === 'pause')) retourReglages = retour;
    // Les réglages ouverts depuis la pause se montrent au centre, au-dessus du jeu ; sinon ils restent dans l'accueil
    const surPause = nom === 'pause' || (nom === 'reglages' && retourReglages === 'pause');
    const surLobby = nom === 'accueil' || nom === 'commandes' || (nom === 'reglages' && !surPause);
    const vueAffichee = nom === 'reglages' && surPause ? 'reglages-pause' : nom;
    voile.className = `kw-ecran kw-menu ${surLobby ? 'kw-menu-lobby' : 'kw-menu-pause'}`;
    voile.style.display = nom === 'aucune' ? 'none' : '';
    fond.style.display = surLobby ? '' : 'none';
    lobbyEl.style.display = surLobby ? '' : 'none';
    zonePause.style.display = surPause ? '' : 'none';
    for (const [id, v] of Object.entries(vues)) v.style.display = id === vueAffichee ? '' : 'none';
    for (const [id, lien] of Object.entries(navLiens)) {
      if (surLobby && id === nom) lien.setAttribute('aria-current', 'page');
      else lien.removeAttribute('aria-current');
    }
    // Le décor 3D : seulement sur l'accueil (il masque la scène du jeu tant qu'il est là, et la rend ensuite)
    if (surLobby) lobby?.afficher();
    else lobby?.cacher();
    if (nom === 'aucune') {
      document.activeElement?.blur?.(); // le jeu reprend : plus aucun bouton ne doit réagir à Espace ou Entrée
      return;
    }
    if (nom === 'reglages') {
      const actuelle = game.player?.getSensibilite?.();
      const valeur = Number.isFinite(actuelle) ? actuelle : 1;
      for (const [curseur, texte] of sensibilites) {
        curseur.value = String(valeur);
        texte.textContent = `Sensibilité de la souris : ${valeur.toFixed(1)}`;
      }
    }
    if (nom === 'accueil') redessiner();
    principal[vueAffichee]?.focus?.({ preventScroll: true });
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

  // Échap dans un menu : on revient en arrière (réglages, commandes). Le menu pause se ferme avec « Reprendre ».
  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Escape') return;
    if (vue === 'reglages') {
      e.preventDefault?.();
      afficher(retourReglages);
    } else if (vue === 'commandes') {
      e.preventDefault?.();
      afficher('accueil');
    }
  });

  // Au chargement : le jeu est en pause derrière l'écran d'accueil
  game.pause?.();
  afficher('accueil');
}
