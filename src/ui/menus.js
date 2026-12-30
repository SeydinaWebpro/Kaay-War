// Menus du jeu (Claude C) : l'accueil (lobby), l'armurerie, l'armoire, les héros, les paramètres (réglages et commandes) et le menu pause.
// Ce sont de simples éléments HTML posés par-dessus le jeu, comme l'interface de A. Ils sont au-dessus de tout (z-index 100).
// Leur apparence (couleurs, boutons, panneaux sans bordures) vient de style.js ; le décor 3D de l'accueil (le personnage et son
// arme devant une ville dans la brume) vient de lobby3d.js. Ici, il n'y a que la structure et le comportement.
//
// Décision de l'utilisateur : plus de choix de carte et plus de réglages dans les menus.
//   - Deux PAGES, comme un livre : la page d'ACCUEIL (le logo, la barre du haut, un grand bouton « Jouer » et, dessous, « Choisir la
//     partie ») et la page des MODES (sans logo ni barre : seulement une flèche « Retour » et DEUX grandes cartes-images côte à côte,
//     « Classe Squad » et « Bataille Royale », voir choixMatch.js ; d'autres cartes pourront s'ajouter : la grille les accueille).
//   - « Choisir la partie » : l'accueil glisse vers la droite en s'estompant et la page des modes arrive par la gauche (le fond, lui,
//     ne bouge pas). Un clic sur une carte CHOISIT le mode (il ne lance rien) : tout glisse en sens inverse, on revient à l'accueil,
//     qui affiche « Mode : … ». La flèche « Retour » (ou Échap) revient aussi, sans rien changer.
//   - « Jouer » lance le mode choisi (« Classe Squad » au départ) :
//       await game.world.lancerMode('classique' | 'battle-royale')      (Claude B : charge la carte, tire le secteur du Classique)
//     puis le joueur réapparaît (rejouer() de A), le jeu reprend et la souris est capturée. La carte est unique : aucun choix.
//
// Ce que ce fichier demande à A (CONTRACT.md §4) :
//   game.pause() / game.resume() / game.paused   arrêtent et relancent tout le jeu
//   game.player.lockPointer() / rejouer()
// Ce qu'il demande à B : game.world.lancerMode(id). Si le monde ne l'a pas encore, on joue sur la carte déjà chargée (repli).
//
// Le déroulement :
//   - Au chargement : le jeu est mis en pause et l'accueil s'affiche. Rien ne démarre avant « Jouer ».
//   - « Jouer » : « Chargement… » (les deux boutons sont éteints), lancerMode, puis rejouer(), game.resume() et la souris est
//     capturée. Si le chargement est long, le navigateur peut refuser la capture de la souris (le clic est trop vieux) : on remet alors
//     le jeu en pause et un clic sur « Reprendre » réessaie. Si lancerMode échoue : un message, et on peut réessayer.
//   - Échap en jeu : le navigateur libère la souris tout seul. On met alors le jeu en pause et on affiche le menu pause
//     (sauf si le joueur est mort, si la partie est finie, ou si le jeu est déjà en pause).
//   - Si le navigateur refuse de capturer la souris (pointerlockerror), on remet le jeu en pause : un nouveau clic sur
//     « Reprendre » réessaie. Le joueur n'est donc jamais dans un jeu qui tourne sans que sa souris soit prise.
//   - Échap dans une page de la barre (armurerie, armoire, héros, paramètres) ou dans la page des modes : retour à l'accueil (le menu pause, lui, se ferme avec « Reprendre »).
//   - « Quitter la partie » : la partie est terminée (terminerPartie), retour à l'accueil.
//   - Le clavier marche partout : Tab pour passer d'un bouton à l'autre, Entrée ou Espace pour valider. Chaque écran met le
//     curseur sur son bouton principal, et on enlève le curseur des boutons quand le jeu reprend (sinon Espace, qui fait sauter,
//     appuierait encore sur le dernier bouton).
//   - Tant que l'accueil est visible, le décor 3D tourne et la scène du jeu est masquée ; elle revient dès qu'on joue ou qu'on
//     est en pause (voir lobby3d.js). Si la 3D ne démarre pas, le fond dégradé reste et tout le reste marche.

import { injecterStyles } from './style.js';
import { creerLobby3D } from './lobby3d.js';
import { MODES, urlImage, lancerLeMode } from './choixMatch.js';
import { ARMES, ARMES_DEPART } from '../weapons/definitions.js'; // (A) la vraie liste des armes : on la lit, on ne la change pas
import { creerArmurerie, creerArmoire, creerHeros } from './pagesLobby.js';
import { creerReglages } from './parametres.js';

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
  ['armurerie', 'Armurerie'],
  ['armoire', 'Armoire'],
  ['heros', 'Héros'],
  ['parametres', 'Paramètres'],
];

// Les vues qui s'ouvrent depuis la barre du haut (avec leur « ‹ Retour ») et celles dont le panneau est large (listes longues)
const PAGES_BARRE = ['armurerie', 'armoire', 'heros', 'parametres'];
const PANNEAUX_LARGES = ['armurerie', 'parametres'];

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

  // --- Accueil : « Jouer » (le mode choisi) et « Choisir la partie » ---
  const accueil = creerVue('accueil', 'kw-vue-lobby');
  const modeAffiche = element('div', 'kw-kicker kw-kicker-photo', '', '');
  const boutonJouer = bouton('Jouer', jouer, true);
  const boutonChoisir = bouton('Choisir la partie', ouvrirModes, false, 'kw-bouton-choisir');
  const note = element('p', 'kw-note', ''); // « Impossible de lancer ce mode », le cas échéant
  note.setAttribute('role', 'status');
  accueil.append(modeAffiche, boutonJouer, boutonChoisir, note);
  principal.accueil = boutonJouer;
  const majModeAffiche = () => { modeAffiche.textContent = `Mode : ${nomDuMode(modeChoisi)}`; };
  majModeAffiche();

  // --- Page des modes : une flèche « Retour » et les grandes cartes-images (un clic = on CHOISIT le mode et on revient à l'accueil) ---
  const pageModes = creerVue('modes', 'kw-page kw-page-modes');
  const fleche = element('button', 'kw-fleche', '');
  fleche.setAttribute('aria-label', 'Retour à l’accueil');
  const signeFleche = element('span', 'kw-fleche-signe', '', '←');
  signeFleche.setAttribute('aria-hidden', 'true');
  fleche.append(signeFleche, element('span', 'kw-fleche-texte', '', 'Retour'));
  fleche.addEventListener('click', () => afficher('accueil'));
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
    const etat = element('span', 'kw-mode-etat', ''); // « Mode choisi » sur la carte du mode choisi
    carte.append(image, element('span', 'kw-mode-voile', ''), textes, etat);
    carte.addEventListener('click', () => choisirMode(m.id));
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
  // La carte du mode choisi est marquée (cadre turquoise + « Mode choisi ») : on voit toujours ce que « Jouer » va lancer
  const marquerChoisi = () => {
    for (const [id, c] of Object.entries(cartesMode)) {
      const choisi = id === modeChoisi;
      c.carte.className = choisi ? 'kw-mode-carte kw-choisi' : 'kw-mode-carte';
      c.carte.setAttribute('aria-pressed', String(choisi));
      c.etat.textContent = choisi ? 'Mode choisi' : '';
    }
  };
  marquerChoisi();
  const zoneModes = element('div', 'kw-modes-zone', '');
  zoneModes.append(element('div', 'kw-kicker kw-kicker-photo', '', 'Choisis ton mode'), groupeModes);
  pageModes.append(fleche, zoneModes);

  // --- Paramètres : deux sections, « Réglages » (sensibilité, champ de vision, volume, radar, qualité) et « Commandes » (le rappel des touches) ---
  const parametres = creerVue('parametres', 'kw-vue-lobby');
  const panneauParametres = element('div', 'kw-verre', '');
  const reglages = creerReglages(element, game);
  const rappel = element('div', 'kw-touches', '');
  for (const [touche, action] of TOUCHES) {
    const ligne = element('div', 'kw-ligne', '');
    ligne.append(element('span', 'kw-touche', '', touche), element('span', '', '', action));
    rappel.append(ligne);
  }
  const sectionCommandes = element('div', 'kw-section', '');
  sectionCommandes.append(rappel, element('p', 'kw-note kw-note-fixe', '', 'Les touches ne sont pas encore modifiables.'));
  const sections = { reglages: reglages.noeud, commandes: sectionCommandes };
  const barreOnglets = element('div', 'kw-onglets', '');
  barreOnglets.setAttribute('role', 'tablist');
  const boutonsOnglets = {};
  function montrerSection(id) {
    for (const [nom, noeud] of Object.entries(sections)) {
      noeud.style.display = nom === id ? '' : 'none';
      boutonsOnglets[nom].setAttribute('aria-selected', nom === id ? 'true' : 'false');
      boutonsOnglets[nom].className = nom === id ? 'kw-onglet kw-onglet-actif' : 'kw-onglet';
    }
  }
  for (const [id, texte] of [['reglages', 'Réglages'], ['commandes', 'Commandes']]) {
    const b = element('button', 'kw-onglet', '', texte);
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => montrerSection(id));
    boutonsOnglets[id] = b;
    barreOnglets.append(b);
  }
  montrerSection('reglages');
  const retourParametres = element('button', 'kw-lien', '', '‹ Retour');
  retourParametres.addEventListener('click', () => afficher('accueil'));
  panneauParametres.append(element('div', 'kw-kicker', '', 'Ton jeu'), element('h1', 'kw-verre-titre', '', 'Paramètres'), barreOnglets, reglages.noeud, sectionCommandes, retourParametres);
  parametres.append(panneauParametres);
  principal.parametres = retourParametres;

  // --- Armurerie, Armoire, Héros : des panneaux comme les commandes, chacun avec son « ‹ Retour » (voir pagesLobby.js) ---
  const pagesBarre = [
    ['armurerie', creerArmurerie(element, ARMES, ARMES_DEPART)],
    ['armoire', creerArmoire(element)],
    ['heros', creerHeros(element)],
  ];
  for (const [nom, panneau] of pagesBarre) {
    const v = creerVue(nom, 'kw-vue-lobby');
    const retour = element('button', 'kw-lien', '', '‹ Retour');
    retour.addEventListener('click', () => afficher('accueil'));
    panneau.append(retour);
    v.append(panneau);
    principal[nom] = retour;
  }

  const vuesLobby = element('div', 'kw-vues', '');
  vuesLobby.append(accueil, vues.armurerie, vues.armoire, vues.heros, parametres);
  const colonne = element('div', 'kw-colonne', '');
  colonne.append(vuesLobby);
  const corps = element('div', 'kw-corps', '');
  corps.append(element('div', 'kw-aide', '', 'Échap : pause pendant la partie'), colonne);
  const lobbyEl = element('div', 'kw-lobby kw-page', ''); // la page d'accueil (la page des modes est à côté : pageModes)
  lobbyEl.append(barre, corps);

  // --- Menu pause (centré, au-dessus du jeu figé) ---
  const zonePause = element('div', 'kw-pause', '');
  const pause = creerVue('pause', 'kw-verre kw-centre');
  const boutonReprendre = bouton('Reprendre', reprendre, true);
  pause.append(element('div', 'kw-titre', '', 'Pause'), boutonReprendre, bouton('Quitter la partie', quitter));
  principal.pause = boutonReprendre;
  zonePause.append(pause);

  voile.append(fond, lobbyEl, pageModes, zonePause);
  document.body.append(voile);

  // La vue affichée : 'accueil', 'modes', 'armurerie', 'armoire', 'heros', 'parametres', 'pause', ou 'aucune' (on joue)
  let vue = 'aucune';
  let chargement = false; // un mode est en train de se lancer
  let dernierMode = null; // le dernier mode lancé

  function afficher(nom) {
    vue = nom;
    const surPause = nom === 'pause';
    const surModes = nom === 'modes';
    const surLobby = nom === 'accueil' || PAGES_BARRE.includes(nom) || surModes; // l'une des deux pages (fond visible)
    voile.className = `kw-ecran kw-menu ${surLobby ? 'kw-menu-lobby' : 'kw-menu-pause'}`;
    voile.style.display = nom === 'aucune' ? 'none' : '';
    fond.style.display = surLobby ? '' : 'none';
    zonePause.style.display = surPause ? '' : 'none';
    // Les deux pages restent toutes les deux là : celle qu'on quitte glisse et s'estompe (classes kw-hors, voir style.js), l'autre arrive.
    // L'accueil sort vers la droite et la page des modes arrive par la gauche ; au retour, c'est l'inverse.
    lobbyEl.style.display = surLobby ? '' : 'none';
    pageModes.style.display = surLobby ? '' : 'none';
    lobbyEl.className = surModes ? 'kw-lobby kw-page kw-hors kw-hors-droite' : 'kw-lobby kw-page';
    pageModes.className = surModes ? 'kw-page kw-page-modes' : 'kw-page kw-page-modes kw-hors kw-hors-gauche';
    // Dans la page d'accueil, on garde la vue en cours (accueil, armurerie, paramètres…) pendant que la page des modes est là
    const vueLobby = surModes ? 'accueil' : nom;
    colonne.className = PANNEAUX_LARGES.includes(nom) ? 'kw-colonne kw-colonne-large' : 'kw-colonne'; // les listes longues (paramètres, armes) : panneau large, sur deux colonnes
    for (const [id, v] of Object.entries(vues)) if (id !== 'modes') v.style.display = id === vueLobby ? '' : 'none';
    for (const [id, lien] of Object.entries(navLiens)) {
      if (surLobby && id === vueLobby) { lien.setAttribute('aria-current', 'page'); lien.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } // (sur téléphone la barre défile : l'onglet actif reste visible)
      else lien.removeAttribute('aria-current');
    }
    // Le décor 3D : seulement sur l'accueil et la page des modes (il masque la scène du jeu tant qu'il est là, et la rend ensuite)
    if (surLobby) lobby?.afficher();
    else lobby?.cacher();
    if (nom === 'parametres') reglages.rafraichir(); // on relit les valeurs actuelles (la touche F9 a pu changer la qualité, par exemple)
    if (nom === 'aucune') {
      document.activeElement?.blur?.(); // le jeu reprend : plus aucun bouton ne doit réagir à Espace ou Entrée
      return;
    }
    (surModes ? cartesMode[modeChoisi]?.carte : principal[nom])?.focus?.({ preventScroll: true });
  }

  // Éteint « Jouer » et « Choisir la partie » pendant le chargement (« Jouer » écrit « Chargement… »)
  function marquerChargement(enCours) {
    boutonJouer.disabled = enCours;
    boutonChoisir.disabled = enCours;
    boutonJouer.textContent = enCours ? 'Chargement…' : 'Jouer';
  }

  // « Choisir la partie » : la page des modes arrive (pas pendant un chargement)
  function ouvrirModes() {
    if (chargement || vue !== 'accueil') return;
    afficher('modes');
  }

  // Un clic sur une carte : on CHOISIT le mode (rien n'est lancé) et on revient à l'accueil, qui l'affiche.
  function choisirMode(id) {
    if (vue !== 'modes') return; // (la page des modes ne s'ouvre jamais pendant un chargement : voir ouvrirModes)
    modeChoisi = id;
    majModeAffiche();
    marquerChoisi();
    note.textContent = ''; // un ancien message d'échec ne concerne plus le mode d'avant
    afficher('accueil');
  }

  // « Jouer » : on demande au monde de lancer le mode choisi, puis on joue.
  async function jouer() {
    if (chargement || vue !== 'accueil') return;
    const id = modeChoisi;
    chargement = true;
    note.textContent = '';
    marquerChargement(true);
    try {
      await lancerLeMode(game, id);
    } catch (erreur) {
      console.warn('Impossible de lancer le mode', id, ':', erreur?.message ?? erreur);
      note.textContent = 'Impossible de lancer ce mode. Réessaie.';
      chargement = false;
      marquerChargement(false);
      return;
    }
    chargement = false;
    marquerChargement(false);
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

  // Échap dans une page de la barre ou dans la page des modes : on revient à l'accueil. Le menu pause se ferme avec « Reprendre ».
  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Escape') return;
    if (PAGES_BARRE.includes(vue) || vue === 'modes') {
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
