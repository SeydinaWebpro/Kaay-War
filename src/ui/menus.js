// Menus du jeu (Claude C) : l'accueil (lobby), les commandes et le menu pause.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux sans bordures) vient de style.js ; le décor 3D de l'accueil (le personnage et son
// arme devant une ville dans la brume) vient de lobby3d.js. Ici, il n'y a que la structure et le comportement.
//
// Décision de l'utilisateur : plus de choix de carte et plus de réglages dans les menus. L'accueil montre DEUX grandes cartes-images,
// côte à côte (« Classe Squad » et « Bataille Royale », voir choixMatch.js). Un clic sur l'une lance le mode :
//   await game.world.lancerMode('classique' | 'battle-royale')      (Claude B : charge la carte, tire le secteur du Classique)
// puis le joueur réapparaît (rejouer() de A), le jeu reprend et la souris est capturée. La carte est unique : aucun choix.
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrêtent et relancent tout le jeu
//   game.player.lockPointer() / rejouer()
// Ce qu'il demande à B : game.world.lancerMode(id). Si le monde ne l'a pas encore, on joue sur la carte déjà chargée (repli).
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'accueil s'affiche. Rien ne démarre avant le clic sur une carte de mode.
//   - Clic sur un mode : « Chargement… » (les deux cartes sont éteintes), lancerMode, puis rejouer(), game.resume() et la souris est
//     capturée. Si le chargement est long, le navigateur peut refuser la capture de la souris (le clic est trop vieux) : on remet alors
//     le jeu en pause et un clic sur « Reprendre » réessaie. Si lancerMode échoue : un message, et on peut réessayer.
//   - Échap en jeu : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - Si le navigateur refuse de capturer la souris (pointerlockerror), on remet le jeu en pause : un nouveau clic sur
//     « Reprendre » réessaie. Le joueur n'est donc jamais dans un jeu qui tourne sans que sa souris soit prise.
//   - Échap dans les commandes : retour à l'accueil (le menu pause, lui, se ferme avec « Reprendre »).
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
  ['Espace', 'sauter (et sauter de l’avion, ouvrir le parachute)'],
  ['C', 's’accroupir'],
  ['Clic gauche', 'tirer'],
  ['Clic droit', 'viser'],
  ['R', 'recharger'],
  ['E', 'ramasser'],
  ['1 et 2', 'changer d’arme'],
  ['V', 'coup de mêlée'],
  ['F', 'lancer une grenade'],
  ['Tab', 'ouvrir le sac'],
  ['H', 'utiliser un kit de soin'],
  ['G', 'utiliser un lot de munitions'],
  ['M', 'ouvrir la carte'],
  ['F9', 'changer la qualité (Basse, Moyenne, Haute)'],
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
// Le fond de l'accueil (dessin du Monument de la Renaissance africaine, 16:9) et sa brume animée, dans src/ui/lobby/ (Claude A).
// Chaque adresse est écrite en entier : c'est la forme que Vite sait suivre, en test comme une fois le site construit.
const adresses = {
  'fond.png': new URL('./lobby/fond.png', import.meta.url).href,
  'nuages.png': new URL('./lobby/nuages.png', import.meta.url).href,
  'brume.png': new URL('./lobby/brume.png', import.meta.url).href,
  'masque-ciel.png': new URL('./lobby/masque-ciel.png', import.meta.url).href,
  'masque-brume.png': new URL('./lobby/masque-brume.png', import.meta.url).href,
};
const adresse = (nom) => adresses[nom];
function chercherPhoto() { return adresses['fond.png']; }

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
  // L'image de fond plein écran, jamais déformée (elle déborde au lieu de s'étirer) ; la brume est dessinée par-dessus en CSS :
  // deux bandes (nuages / brume basse) qui glissent lentement de gauche à droite, vues à travers un masque fixe qui protège le monument et le sol.
  if (urlPhoto) {
    const photo = element('div', 'kw-fond-photo', '');
    const scene = element('div', 'kw-fond-scene', '');
    const image = element('img', 'kw-fond-image', '');
    image.alt = '';
    image.draggable = false;
    image.addEventListener('load', () => { image.className = 'kw-fond-image kw-charge'; });
    image.addEventListener('error', () => { photo.style.display = 'none'; });
    image.src = urlPhoto;
    if (image.complete && image.naturalWidth > 0) image.className = 'kw-fond-image kw-charge'; // déjà en cache : pas de 'load' à attendre
    scene.append(image);
    const brume = (classe, masque, texture) => {
      const zone = element('div', 'kw-brume-zone', `-webkit-mask-image:url("${adresse(masque)}");mask-image:url("${adresse(masque)}");`);
      zone.append(element('div', `kw-brume-bande ${classe}`, `background-image:url("${adresse(texture)}");`));
      return zone;
    };
    scene.append(brume('kw-brume-nuages', 'masque-ciel.png', 'nuages.png'), brume('kw-brume-basse', 'masque-brume.png', 'brume.png'));
    photo.append(scene);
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
  barre.append(marque, nav);

  // --- Accueil : les deux grandes cartes-images (un clic = on joue) ---
  const accueil = creerVue('accueil', 'kw-vue-lobby');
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
  const note = element('p', 'kw-note', ''); // « Impossible de lancer ce mode », le cas échéant
  note.setAttribute('role', 'status');
  accueil.append(element('div', 'kw-kicker kw-kicker-photo', '', 'Choisis ton mode'), groupeModes, note);
  principal.accueil = cartesMode[MODES[0].id].carte;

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
  vuesLobby.append(accueil, commandes);
  const colonne = element('div', 'kw-colonne kw-colonne-large', '');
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

  // La vue affichée : 'accueil', 'commandes', 'pause', ou 'aucune' (on joue)
  let vue = 'aucune';
  let chargement = false; // un mode est en train de se lancer
  let dernierMode = null; // le dernier mode lancé

  function afficher(nom) {
    vue = nom;
    const surPause = nom === 'pause';
    const surLobby = nom === 'accueil' || nom === 'commandes';
    voile.className = `kw-ecran kw-menu ${surLobby ? 'kw-menu-lobby' : 'kw-menu-pause'}`;
    voile.style.display = nom === 'aucune' ? 'none' : '';
    fond.style.display = surLobby ? '' : 'none';
    lobbyEl.style.display = surLobby ? '' : 'none';
    zonePause.style.display = surPause ? '' : 'none';
    for (const [id, v] of Object.entries(vues)) v.style.display = id === nom ? '' : 'none';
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
    principal[nom]?.focus?.({ preventScroll: true });
  }

  // Éteint les deux cartes pendant le chargement (et écrit « Chargement… » sur celle qu'on a cliquée)
  function marquerChargement(id) {
    for (const [mid, c] of Object.entries(cartesMode)) {
      c.carte.disabled = id !== null;
      c.etat.textContent = mid === id ? 'Chargement…' : '';
    }
    groupeModes.setAttribute('aria-busy', String(id !== null));
  }

  // Un clic sur une carte de mode : on demande au monde de lancer le mode, puis on joue.
  async function jouer(id) {
    if (chargement || (vue !== 'accueil' && vue !== 'commandes')) return;
    chargement = true;
    note.textContent = '';
    marquerChargement(id);
    try {
      await lancerLeMode(game, id);
    } catch (erreur) {
      console.warn('Impossible de lancer le mode', id, ':', erreur?.message ?? erreur);
      note.textContent = 'Impossible de lancer ce mode. Réessaie.';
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

  // Échap dans les commandes : on revient à l'accueil. Le menu pause se ferme avec « Reprendre ».
  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Escape') return;
    if (vue === 'commandes') {
      e.preventDefault?.();
      afficher('accueil');
    }
  });

  // Au chargement : le jeu est en pause derrière l'écran d'accueil
  game.pause?.();
  afficher('accueil');

  // Le dernier mode lancé (pour les modes à venir)
  return { choix: () => ({ mode: dernierMode }) };
}
