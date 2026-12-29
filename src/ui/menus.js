// Menus du jeu (Claude C) : l'accueil (lobby), les commandes et le menu pause.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux sans bordures) vient de style.js ; le décor 3D de l'accueil (le personnage et son
// arme devant une ville dans la brume) vient de lobby3d.js. Ici, il n'y a que la structure et le comportement.
//
// Décision de l'utilisateur : plus de choix de carte et plus de réglages dans les menus.
//   - L'ACCUEIL : un grand bouton « Jouer » (il lance le mode choisi : « Classe Squad » au départ) et, dessous, « Choisir la partie ».
//   - L'écran des MODES (« Choisir la partie ») : DEUX grandes cartes-images côte à côte (« Classe Squad » et « Bataille Royale », voir
//     choixMatch.js), et un bouton « Retour » à côté du logo pour revenir à l'accueil. Un clic sur une carte lance ce mode :
//       await game.world.lancerMode('classique' | 'battle-royale')      (Claude B : charge la carte, tire le secteur du Classique)
//     puis le joueur réapparaît (rejouer() de A), le jeu reprend et la souris est capturée. La carte est unique : aucun choix.
//     Ce mode est ensuite celui que lance « Jouer ».
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrêtent et relancent tout le jeu
//   game.player.lockPointer() / rejouer()
// Ce qu'il demande à B : game.world.lancerMode(id). Si le monde ne l'a pas encore, on joue sur la carte déjà chargée (repli).
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'accueil s'affiche. Rien ne démarre avant « Jouer » ou un clic sur une carte de mode.
//   - « Jouer » ou clic sur un mode : « Chargement… » (boutons et cartes éteints), lancerMode, puis rejouer(), game.resume() et la souris est
//     capturée. Si le chargement est long, le navigateur peut refuser la capture de la souris (le clic est trop vieux) : on remet alors
//     le jeu en pause et un clic sur « Reprendre » réessaie. Si lancerMode échoue : un message, et on peut réessayer.
//   - Échap en jeu : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - Si le navigateur refuse de capturer la souris (pointerlockerror), on remet le jeu en pause : un nouveau clic sur
//     « Reprendre » réessaie. Le joueur n'est donc jamais dans un jeu qui tourne sans que sa souris soit prise.
//   - Échap dans les commandes ou dans l'écran des modes : retour à l'accueil (le menu pause, lui, se ferme avec « Reprendre »).
//   - « Quitter la partie » : la partie est terminée (terminerPartie), retour à l'accueil.
//   - Le clavier marche partout : Tab pour passer d'un bouton à l'autre, Entrée ou Espace pour valider. Chaque écran met le
//     curseur sur son bouton principal, et on enlève le curseur des boutons quand le jeu reprend (sinon Espace, qui fait sauter,
//     appuierait encore sur le dernier bouton).
//   - Tant que l'accueil est visible, le décor 3D tourne et la scène du jeu est masquée ; elle revient dès qu'on joue ou qu'on
//     est en pause (voir lobby3d.js). Si la 3D ne démarre pas, le fond dégradé reste et tout le reste marche.

import { injecterStyles } from './style.js';
import { creerLobby3D } from './lobby3d.js';
import { MODES, urlImage, lancerLeMode } from './choixMatch.js';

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

// Les entrées de la barre du haut : [la vue où elle mène, son texte]
const NAVIGATION = [
  ['accueil', 'Accueil'],
  ['commandes', 'Commandes'],
];

// game          : l'objet game du jeu (pause, resume, paused, player, world, events)
// terminerPartie: fonction qui termine la partie en cours (le mode de jeu : mode.stop())
// etatPartie    : fonction qui renvoie l'état du mode de jeu ({ resultat, ... }, voir getState() dans modes/waves.js)
// apresLancement: (facultatif) appelée avec l'id du mode quand lancerMode a réussi, avant que le jeu reprenne (les bots repartent)
// urlsImages    : (facultatif, pour les tests) { classique: adresse, 'battle-royale': adresse } à la place des images du dossier privé
//
// La photo de fond. Elle n'est PAS dans le dépôt (règle de l'administrateur : aucune image sous licence sur GitHub, voir
// CONTACT_ADMIN.md). Si le fichier fond-accueil.jpg est posé à côté de ce module sur ton PC, Vite le trouve et donne son
// adresse ; sinon (ou hors de Vite, comme dans les tests) il n'y a pas de photo et le dégradé reste.
function chercherPhoto() {
  try {
    return Object.values(import.meta.glob('./fond-accueil.jpg', { query: '?url', import: 'default', eager: true }))[0] ?? null;
  } catch {
    return null;
  }
}

export function createMenus({ game, terminerPartie, etatPartie, apresLancement = null, urlsImages = null, urlPhoto = chercherPhoto() }) {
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

  const voile = element('div', 'kw-ecran kw-menu kw-menu-lobby', 'position:fixed;inset:0;z-index:100;');
  voile.setAttribute('role', 'dialog');
  voile.setAttribute('aria-modal', 'true');
  voile.setAttribute('aria-label', 'Menu du jeu');

  let modeChoisi = MODES[0].id; // le mode que lance « Jouer » : Classe Squad au départ, puis le dernier mode choisi
  const nomDuMode = (id) => MODES.find((m) => m.id === id)?.nom ?? '';
  const vues = {}; // nom de la vue -> son élément
  const principal = {}; // nom de la vue -> l'élément qui reçoit le curseur (le bouton principal)
  const creerVue = (nom, classe) => {
    const v = element('div', classe, 'display:none;');
    v.setAttribute('data-vue', nom);
    vues[nom] = v;
    return v;
  };

  // --- Le fond : un dégradé (CSS), le décor 3D dedans, puis des voiles qui fondent le tout ---
  const fond = element('div', 'kw-fond', '');
  fond.setAttribute('aria-hidden', 'true');
  // La photo du monument (si elle est là, voir chercherPhoto) : elle apparaît en fondu quand elle est chargée ; sinon le dégradé reste
  if (urlPhoto) {
    const photo = element('div', 'kw-fond-photo', '');
    const image = element('img', 'kw-fond-image', '');
    image.alt = '';
    image.addEventListener('load', () => { image.className = 'kw-fond-image kw-charge'; });
    image.addEventListener('error', () => { photo.style.display = 'none'; });
    image.src = urlPhoto;
    const cadre = element('div', 'kw-fond-cadre', ''); // le cadre de la photo : la teinte doit couvrir la photo et rien d'autre
    cadre.append(image, element('div', 'kw-fond-duo', ''));
    photo.append(cadre);
    fond.append(photo);
  }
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
    lien.addEventListener('click', () => afficher(cible));
    navLiens[cible] = lien;
    nav.append(lien);
  }
  // Le bouton « Retour » à côté du logo : visible seulement sur l'écran des modes (le reste du temps il est invisible mais garde sa place : rien ne bouge ; afficher() règle sa visibilité)
  const boutonRetour = element('button', 'kw-retour', '', '‹ Retour');
  boutonRetour.setAttribute('aria-label', 'Retour à l’accueil');
  boutonRetour.addEventListener('click', () => afficher('accueil'));
  const groupeMarque = element('div', 'kw-marque-groupe', '');
  groupeMarque.append(marque, boutonRetour);
  barre.append(groupeMarque, nav);

  // --- Accueil : « Jouer » (le mode choisi) et « Choisir la partie » ---
  const accueil = creerVue('accueil', 'kw-vue-lobby');
  const modeAffiche = element('div', 'kw-kicker kw-kicker-photo', '', '');
  const boutonJouer = bouton('Jouer', () => jouer(modeChoisi, true), true);
  const boutonChoisir = bouton('Choisir la partie', () => afficher('modes'), false, 'kw-bouton-choisir');
  const noteAccueil = element('p', 'kw-note', '');
  noteAccueil.setAttribute('role', 'status');
  accueil.append(modeAffiche, boutonJouer, boutonChoisir, noteAccueil);
  principal.accueil = boutonJouer;
  const majModeAffiche = () => { modeAffiche.textContent = `Mode : ${nomDuMode(modeChoisi)}`; };
  majModeAffiche();

  // --- Écran des modes : les deux grandes cartes-images (un clic = on joue ce mode) ---
  const ecranModes = creerVue('modes', 'kw-vue-lobby');
  const groupeModes = element('div', 'kw-modes-cartes', '');
  groupeModes.setAttribute('role', 'group');
  groupeModes.setAttribute('aria-label', 'Mode de jeu');
  const cartesMode = {}; // id -> { carte, etat }
  for (const m of MODES) {
    const carte = element('button', 'kw-mode-carte', '');
    carte.setAttribute('aria-label', `${m.nom}. ${m.description}`);
    const image = element('span', 'kw-mode-image', '');
    const textes = element('span', 'kw-mode-textes', '');
    textes.append(element('span', 'kw-mode-kicker', '', 'Mode'), element('span', 'kw-mode-nom', '', m.nom), element('span', 'kw-mode-desc', '', m.description));
    const etat = element('span', 'kw-mode-etat', '');
    carte.append(image, element('span', 'kw-mode-voile', ''), textes, etat);
    carte.addEventListener('click', () => jouer(m.id));
    groupeModes.append(carte);
    cartesMode[m.id] = { carte, etat };
    // L'image privée : si elle se charge, elle remplace le fond sombre ; sinon (fichier absent) le fond sombre reste
    const url = urlsImages?.[m.id] ?? urlImage(m);
    if (typeof Image === 'function') {
      const sonde = new Image();
      sonde.onload = () => {
        image.style.backgroundImage = `url("${url}")`;
        image.className = 'kw-mode-image kw-charge';
      };
      sonde.onerror = () => {};
      sonde.src = url;
    }
  }
  const noteModes = element('p', 'kw-note', ''); // « Impossible de lancer ce mode », le cas échéant
  noteModes.setAttribute('role', 'status');
  ecranModes.append(element('div', 'kw-kicker kw-kicker-photo', '', 'Choisis ton mode'), groupeModes, noteModes);
  // Le message d'échec s'écrit sur l'écran où l'on est (et s'efface partout)
  const ecrireNote = (texte) => { noteAccueil.textContent = texte; noteModes.textContent = texte; };

  // --- Commandes : le rappel des touches ---
  const commandes = creerVue('commandes', 'kw-vue-lobby');
  const panneauTouches = element('div', 'kw-verre', '');
  const rappel = element('div', 'kw-touches', '');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', 'kw-ligne', '');
    ligne.append(element('span', 'kw-touche', '', touche), element('span', '', '', action));
    rappel.append(ligne);
  }
  const retourCommandes = element('button', 'kw-lien', '', '‹ Retour');
  retourCommandes.addEventListener('click', () => afficher('accueil'));
  panneauTouches.append(element('div', 'kw-kicker', '', 'Clavier et souris'), element('h1', 'kw-verre-titre', '', 'Commandes'), rappel, retourCommandes);
  commandes.append(panneauTouches);
  principal.commandes = retourCommandes;

  const vuesLobby = element('div', 'kw-vues', '');
  vuesLobby.append(accueil, ecranModes, commandes);
  const colonne = element('div', 'kw-colonne', ''); // étroite pour l'accueil, large pour l'écran des modes (voir afficher)
  colonne.append(vuesLobby);
  const corps = element('div', 'kw-corps', '');
  corps.append(element('div', 'kw-aide', '', 'Échap : pause pendant la partie'), colonne);
  const lobbyEl = element('div', 'kw-lobby', '');
  lobbyEl.append(barre, corps);

  // --- Menu pause (centré, au-dessus du jeu figé) ---
  const zonePause = element('div', 'kw-pause', '');
  const pause = creerVue('pause', 'kw-verre kw-centre');
  const boutonReprendre = bouton('Reprendre', reprendre, true);
  pause.append(element('div', 'kw-titre', '', 'Pause'), boutonReprendre, bouton('Quitter la partie', quitter));
  principal.pause = boutonReprendre;
  zonePause.append(pause);

  voile.append(fond, lobbyEl, zonePause);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'modes', 'commandes', 'pause', ou 'aucune' (on joue)
  let vue = 'aucune';
  let chargement = false; // un mode est en train de se lancer
  let dernierMode = null; // le dernier mode lancé

  function afficher(nom) {
    vue = nom;
    const surPause = nom === 'pause';
    const surLobby = nom === 'accueil' || nom === 'modes' || nom === 'commandes';
    voile.className = `kw-ecran kw-menu ${surLobby ? 'kw-menu-lobby' : 'kw-menu-pause'}`;
    voile.style.display = nom === 'aucune' ? 'none' : '';
    fond.style.display = surLobby ? '' : 'none';
    lobbyEl.style.display = surLobby ? '' : 'none';
    zonePause.style.display = surPause ? '' : 'none';
    for (const [id, v] of Object.entries(vues)) v.style.display = id === nom ? '' : 'none';
    colonne.className = nom === 'modes' ? 'kw-colonne kw-colonne-large' : 'kw-colonne';
    boutonRetour.style.visibility = nom === 'modes' ? '' : 'hidden';
    const actuel = nom === 'modes' ? 'accueil' : nom; // l'écran des modes fait partie de l'accueil
    for (const [id, lien] of Object.entries(navLiens)) {
      if (surLobby && id === actuel) lien.setAttribute('aria-current', 'page');
      else lien.removeAttribute('aria-current');
    }
    // Le décor 3D : seulement sur l'accueil (il masque la scène du jeu tant qu'il est là, et la rend ensuite)
    if (surLobby) lobby?.afficher();
    else lobby?.cacher();
    if (nom === 'aucune') {
      document.activeElement?.blur?.(); // le jeu reprend : plus aucun bouton ne doit réagir à Espace ou Entrée
      return;
    }
    (nom === 'modes' ? cartesMode[modeChoisi]?.carte : principal[nom])?.focus?.({ preventScroll: true });
  }

  // Éteint les boutons et les deux cartes pendant le chargement (et écrit « Chargement… » sur ce qu'on a cliqué :
  // la carte, ou le bouton « Jouer » quand surJouer est vrai)
  function marquerChargement(id, surJouer = false) {
    for (const [mid, c] of Object.entries(cartesMode)) {
      c.carte.disabled = id !== null;
      c.etat.textContent = mid === id && !surJouer ? 'Chargement…' : '';
    }
    boutonJouer.disabled = id !== null;
    boutonChoisir.disabled = id !== null;
    boutonJouer.textContent = id !== null && surJouer ? 'Chargement…' : 'Jouer';
    groupeModes.setAttribute('aria-busy', String(id !== null));
  }

  // « Jouer » (surJouer) ou un clic sur une carte de mode : on demande au monde de lancer le mode, puis on joue.
  async function jouer(id, surJouer = false) {
    if (chargement || (vue !== 'accueil' && vue !== 'modes' && vue !== 'commandes')) return;
    chargement = true;
    ecrireNote('');
    modeChoisi = id; // « Jouer » relancera ce mode (même si le chargement échoue : on réessaie le même)
    majModeAffiche();
    marquerChargement(id, surJouer);
    try {
      await lancerLeMode(game, id);
    } catch (erreur) {
      console.warn('Impossible de lancer le mode', id, ':', erreur?.message ?? erreur);
      ecrireNote('Impossible de lancer ce mode. Réessaie.');
      chargement = false;
      marquerChargement(null);
      return;
    }
    chargement = false;
    marquerChargement(null);
    dernierMode = id;
    game.player?.rejouer?.(); // le joueur réapparaît (au point du monde), game:reset : les bots disparaissent et le mode repart de zéro
    apresLancement?.(id); // les bots : nouveau terrain (grille de navigation, points d'apparition du secteur)
    afficher('aucune');
    game.resume?.();
    game.player?.lockPointer?.(); // le navigateur le refuse si le clic est trop vieux : pointerlockerror, menu pause, « Reprendre »
  }

  function reprendre() {
    afficher('aucune');
    game.resume?.();
    game.player?.lockPointer?.();
  }

  function quitter() {
    terminerPartie();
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

  // Échap dans les commandes ou dans l'écran des modes : on revient à l'accueil. Le menu pause se ferme avec « Reprendre ».
  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Escape') return;
    if (vue === 'commandes' || vue === 'modes') {
      e.preventDefault?.();
      afficher('accueil');
    }
  });

  // Au chargement : le jeu est en pause derrière l'écran d'accueil
  game.pause?.();
  afficher('accueil');

  // Le dernier mode lancé, et le mode que lancerait « Jouer » (pour les modes à venir)
  return { choix: () => ({ mode: dernierMode, choisi: modeChoisi }) };
}
