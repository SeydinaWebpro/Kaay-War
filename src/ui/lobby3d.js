// Le décor 3D de l'écran d'accueil (Claude C) : le personnage du jeu, son arme en mains, devant une ville dans la brume.
//
// C'est un deuxième dessin 3D, tout à fait à part du jeu : son propre « renderer » (sa propre zone de dessin, un <canvas>),
// sa propre scène et sa propre caméra. Rien n'est partagé avec la scène du jeu (celle de A et B), qui n'est ni modifiée ni
// ralentie : tant que l'accueil est visible, on la masque (game.scene.visible = false) pour que le jeu ne dessine pas
// une île entière derrière un fond opaque, et on la remet dès que l'accueil disparaît.
//
// Ce que ce fichier lit chez B (en lecture seule, voir public/models/CATALOGUE.md) :
//   loadMioraCharacter()  src/world/characters/miora.js : le personnage animé
//   loadModel(id), MODELS src/world/models.js           : les armes
// Les fichiers de ces modèles sont dans public/models/private/, absent de GitHub : s'ils manquent (site publié, autre PC),
// on retombe sur un soldat et un fusil en formes simples (soldat.js). Si WebGL ne démarre pas, il n'y a juste pas de 3D :
// le fond dégradé de l'accueil (CSS) reste, et tous les boutons marchent quand même.
//
// (étape 25) L'arme tenue à l'accueil se change : creerLobby3D({ armeId }) au départ, lobby.definirArme(id) ensuite (page Armurerie).
// Si le modèle de l'arme manque, on garde un fusil simple (état « simple ») ; si le décor n'a pas de personnage animé, rien ne change.
//
// Réglages à retoucher « à l'œil » : en haut de ce fichier (caméra, place du personnage, arme) et dans pose.js (REGLAGES).
import * as THREE from 'three';
import { construireDecor } from './decor3d.js';
import { creerPose, mesurerArme, tenirDansLaMainDroite, ATTITUDES, REGLAGES } from './pose.js';
import { construireSoldat, fusilSimple } from './soldat.js';

export const ARME_ID = 'acr_rifle'; // le fusil automatique du jeu (voir src/weapons/definitions.js)
const ANGLE_PERSONNAGE = 0.45; // radians : le personnage tourne le buste vers la droite de l'écran (vers le centre)
// Réglé pour le fond « Monument » : le sol carrelé commence à ~68 % de la hauteur de l'écran ; les PIEDS du personnage tombent à ~85 % (bien sur le
// carrelage), sa tête à ~22 %. Pour le monter ou le descendre : cible[1] (plus haut = personnage plus bas) ; pour l'agrandir : rapprocher position[2].
const CAMERA = { fov: 30, position: [0.7, 1.2, 5.4], cible: [0, 1.0, 0] };
const PART_ECRAN = 0.3; // où se tient le personnage, en part de la largeur de l'écran (0 = bord gauche, 0.5 = milieu)
const DUREE_ENTREE = 0.9; // secondes : le personnage glisse en place quand il est chargé

// Les chargements par défaut : on ne les importe qu'au moment de s'en servir, pour qu'un fichier de B qui manque ou qui plante
// ne fasse jamais échouer le chargement des menus.
async function chargerPersonnageParDefaut() {
  // (étapes 67 et 69, Claude A) le personnage principal, en premier ; s'il manque (fichiers hors GitHub), l'ancien personnage de Miora.
  try {
    const { chargerHeros } = await import('../enemies/heros.js');
    return await chargerHeros({ arme: false });
  } catch (erreur) {
    console.info('Personnage principal indisponible pour l’accueil, repli sur le personnage de Miora.', erreur?.message ?? erreur);
  }
  const { loadMioraCharacter } = await import('../world/characters/miora.js');
  return loadMioraCharacter();
}
async function chargerArmeParDefaut(id) {
  const { loadModel, MODELS } = await import('../world/models.js');
  return { modele: await loadModel(id), bouche: MODELS[id]?.muzzle };
}

const adoucir = (t) => t * t * (3 - 2 * t);

// conteneur : l'élément HTML qui recevra le <canvas> ; game : l'objet game (seule sa scène est utilisée, pour la masquer)
// Renvoie { disponible, afficher(), cacher(), redimensionner(), liberer(), etat() }
export function creerLobby3D({
  conteneur,
  game,
  chargerPersonnage = chargerPersonnageParDefaut,
  chargerArme = chargerArmeParDefaut,
  armeId = ARME_ID, // l'arme tenue au départ (celle que le joueur a choisie dans l'Armurerie, sinon le fusil du jeu)
  pixelRatioMax = 1.5,
  fenetre = globalThis.window,
}) {
  const etat = { disponible: false, visible: false, personnage: 'attente', arme: 'attente', armeId, pose: 'attente', erreur: null, images: 0 };
  const inactif = { disponible: false, chargement: Promise.resolve(), afficher() {}, cacher() {}, redimensionner() {}, liberer() {}, definirArme: () => Promise.resolve('indisponible'), etat: () => etat };
  if (typeof fenetre?.addEventListener !== 'function' || typeof fenetre.requestAnimationFrame !== 'function') {
    etat.erreur = 'pas de fenêtre : pas de décor 3D';
    return inactif; // (page sans navigateur : tests, outils) rien à dessiner, et rien à signaler
  }
  const toile = document.createElement('canvas');
  toile.className = 'kw-lobby-toile';
  toile.setAttribute('aria-hidden', 'true');
  conteneur.append(toile);


  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (erreur) {
    etat.erreur = `WebGL : ${erreur?.message ?? erreur}`;
    toile.style.display = 'none';
    console.info('Décor 3D de l’accueil indisponible (le fond dégradé reste) :', etat.erreur);
    return inactif;
  }
  etat.disponible = true;
  renderer.setClearColor?.(0x000000, 0); // transparent : la photo de fond (CSS) se voit derrière le personnage

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 1000);
  const decor = construireDecor(scene, { photo: true });
  const perso = new THREE.Group(); // le personnage ET son arme : on le tourne ensemble
  perso.rotation.y = ANGLE_PERSONNAGE;
  perso.visible = false; // invisible jusqu'à ce qu'il soit chargé et posé
  scene.add(perso);

  let pose = null; // { mettreAJour(t) } quand les deux mains tiennent l'arme
  let suivreMain = null; // le repli : l'arme à la main droite
  let animateur = null;
  let entree = 0; // 0 → 1 : apparition du personnage
  let personnageLibre = null; // ce qu'il faudra libérer
  let charge = false;
  let racinePerso = null; // le personnage animé (reste null si on est retombé sur le soldat simple)
  let armeActuelle = null; // le modèle de l'arme tenue (enfant de `perso`)
  let armeAffichee = null; // l'identifiant de l'arme réellement dans les mains (null : pas encore chargée)
  let changements = 0; // compte les changements d'arme : un chargement dépassé par un choix plus récent est ignoré

  // Met l'arme dans les mains du personnage : la première fois, puis à chaque changement d'arme (étape 25)
  function equiper(arme, bouche) {
    const root = racinePerso;
    arme.position.set(0, 0, 0);
    arme.quaternion.identity();
    const dimensions = mesurerArme(arme, bouche);
    perso.add(arme);
    armeActuelle = arme;
    perso.updateWorldMatrix(true, true);
    // On essaie la posture préférée, puis des attitudes plus faciles à tenir, jusqu'à ce que les deux mains arrivent sur l'arme
    const bilan = []; // pour comprendre pourquoi la pose échoue sur le vrai squelette (affiché dans la console)
    for (const attitude of ATTITUDES) {
      const essai = creerPose({ perso, racine: root, arme, dimensions, reglages: { ...REGLAGES, ...attitude } });
      bilan.push(essai ? { ok: essai.ok, ecart: Math.round(essai.ecart * 1000) / 1000, essai: essai.essai, effort: Math.round(essai.effort * 100) / 100 } : null);
      if (essai?.ok) {
        pose = essai;
        break;
      }
      essai?.liberer();
    }
    if (pose) {
      etat.pose = 'deux-mains';
    } else {
      suivreMain = tenirDansLaMainDroite({ perso, racine: root, arme });
      if (suivreMain) {
        etat.pose = 'main-droite';
        suivreMain();
      } else {
        etat.pose = 'aucune';
        arme.position.set(-0.18, 0.95, 0.3);
      }
    }
    if (etat.pose !== 'deux-mains') {
      const d = dimensions;
      console.info('Lobby 3D : pose à deux mains impossible, repli « ' + etat.pose + ' ». Détails pour le réglage :', JSON.stringify({ attitudes: bilan, arme: { longueur: d?.longueur, hauteurCanon: d?.hauteurCanon } }));
    }
  }

  // --- Chargement (une seule fois, en tâche de fond) ---
  async function charger() {
    const essayer = (f, ...args) => new Promise((resoudre) => resoudre(f(...args))); // une erreur immédiate devient un refus, comme les autres
    const armeDemandee = etat.armeId; // (un choix fait pendant le chargement change etat.armeId : celle-ci est celle qu'on charge ici)
    const [persoRes, armeRes] = await Promise.allSettled([essayer(chargerPersonnage), essayer(chargerArme, armeDemandee)]);
    try {
      let arme = null;
      let bouche = null;
      if (armeRes.status === 'fulfilled' && armeRes.value?.modele) {
        arme = armeRes.value.modele;
        bouche = armeRes.value.bouche;
        etat.arme = 'modele';
      } else {
        const simple = fusilSimple();
        arme = simple.modele;
        bouche = simple.bouche;
        etat.arme = 'simple';
      }
      armeAffichee = armeDemandee;
      if (persoRes.status === 'fulfilled' && persoRes.value?.root) {
        const { root, animator } = persoRes.value;
        animateur = animator ?? null;
        perso.add(root);
        racinePerso = root;
        equiper(arme, bouche);
        etat.personnage = 'modele';
      } else {
        const soldat = construireSoldat();
        perso.add(soldat.groupe);
        personnageLibre = soldat.liberer;
        etat.personnage = 'simple';
        etat.pose = 'simple';
        etat.arme = 'simple';
      }
      perso.visible = true;
      entree = 0;
      charge = true;
    } catch (erreur) {
      // Un défaut dans la pose ne doit jamais empêcher l'accueil : on garde le décor seul
      etat.erreur = `personnage : ${erreur?.message ?? erreur}`;
      console.info('Personnage de l’accueil non affiché :', etat.erreur);
      etat.personnage = 'erreur';
    }
    // Un bel éclairage des métaux de l'arme (facultatif : s'il manque, tant pis)
    try {
      const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
      const generateur = new THREE.PMREMGenerator(renderer);
      scene.environment = generateur.fromScene(new RoomEnvironment(), 0.04).texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.55;
      generateur.dispose();
    } catch {
      /* pas d'environnement : l'arme est juste un peu plus sombre */
    }
  }
  const chargement = charger();

  // --- Changer l'arme tenue (page Armurerie, étape 25) ---
  // Libère un modèle fabriqué sur place (le fusil simple) : les modèles chargés par B sont partagés, eux, on n'y touche pas.
  const jeter = (objet) => objet.traverse?.((n) => {
    n.geometry?.dispose?.();
    for (const m of [].concat(n.material ?? [])) m.dispose?.();
  });
  // Renvoie une promesse : 'modele' (le vrai modèle est dans les mains), 'simple' (son modèle manque : fusil simple à la place),
  // 'inchangee' (rien à faire : même arme, ou pas de personnage animé), 'depassee' (un choix plus récent est arrivé entre-temps).
  async function changerArme(id) {
    const numero = ++changements;
    etat.armeId = id;
    await chargement; // on attend la fin du premier chargement (personnage compris)
    if (numero !== changements) return 'depassee';
    if (!racinePerso || !etat.disponible) return 'inchangee';
    if (id === armeAffichee) return etat.arme;
    let arme = null;
    let bouche = null;
    let genre = 'modele';
    try {
      const chargee = await new Promise((resoudre) => resoudre(chargerArme(id)));
      if (!chargee?.modele) throw new Error('pas de modèle');
      arme = chargee.modele;
      bouche = chargee.bouche;
    } catch {
      const simple = fusilSimple();
      arme = simple.modele;
      bouche = simple.bouche;
      genre = 'simple';
    }
    if (numero !== changements || !etat.disponible) {
      if (genre === 'simple') jeter(arme);
      return 'depassee';
    }
    try {
      pose?.liberer?.(); // les bras reviennent au repos avant la nouvelle pose
      pose = null;
      suivreMain = null;
      if (armeActuelle) {
        perso.remove(armeActuelle);
        if (etat.arme === 'simple') jeter(armeActuelle);
      }
      etat.arme = genre;
      armeAffichee = id;
      equiper(arme, bouche);
    } catch (erreur) {
      // Comme au premier chargement : un défaut de pose ne doit jamais casser l'accueil
      etat.erreur = `arme : ${erreur?.message ?? erreur}`;
      console.info('Changement d’arme à l’accueil impossible :', etat.erreur);
    }
    return genre;
  }

  // --- Taille et cadrage ---
  function redimensionner() {
    const largeur = Math.max(1, fenetre?.innerWidth ?? 1280);
    const hauteur = Math.max(1, fenetre?.innerHeight ?? 720);
    renderer.setPixelRatio(Math.min(fenetre?.devicePixelRatio || 1, pixelRatioMax));
    renderer.setSize(largeur, hauteur, false);
    const format = largeur / hauteur;
    camera.aspect = format;
    camera.fov = format < 0.85 ? 40 : CAMERA.fov; // écran étroit (téléphone vertical) : on s'éloigne pour tout garder
    // Le personnage est à gauche sur un grand écran, au milieu sur un écran étroit
    const part = format > 1.25 ? PART_ECRAN : 0.5;
    camera.setViewOffset(largeur, hauteur, (0.5 - part) * largeur, 0, largeur, hauteur);
    camera.updateProjectionMatrix();
  }

  // --- La boucle de dessin : seulement quand l'accueil est visible (et l'onglet au premier plan) ---
  let identifiant = null;
  let dernier = 0;
  let temps = 0;
  const souris = { x: 0, y: 0, lissage: { x: 0, y: 0 } };
  const base = new THREE.Vector3(...CAMERA.position);
  const cible = new THREE.Vector3(...CAMERA.cible);
  const regard = new THREE.Vector3();

  function image(maintenant) {
    identifiant = fenetre.requestAnimationFrame(image);
    const dt = dernier ? Math.min((maintenant - dernier) / 1000, 0.05) : 0.016;
    dernier = maintenant;
    temps += dt;
    try {
      decor.mettreAJour(temps, dt);
      if (charge && entree < 1) entree = Math.min(1, entree + dt / DUREE_ENTREE);
      const e = adoucir(entree);
      if (charge) perso.position.x = -0.6 * (1 - e); // il entre par la gauche
      pose?.mettreAJour(temps);
      suivreMain?.();
      // La caméra flotte doucement et suit un peu la souris
      souris.lissage.x += (souris.x - souris.lissage.x) * Math.min(1, dt * 3);
      souris.lissage.y += (souris.y - souris.lissage.y) * Math.min(1, dt * 3);
      camera.position.set(
        base.x + Math.sin(temps * 0.21) * 0.1 + souris.lissage.x * 0.35,
        base.y + Math.sin(temps * 0.17) * 0.03 - souris.lissage.y * 0.12,
        base.z + Math.sin(temps * 0.13) * 0.12,
      );
      regard.set(cible.x + souris.lissage.x * 0.1, cible.y, cible.z);
      camera.lookAt(regard);
      renderer.render(scene, camera);
      etat.images += 1;
    } catch (erreur) {
      // Le contexte WebGL peut être perdu (carte graphique, onglet en veille) : on arrête proprement, l'accueil reste utilisable
      etat.erreur = `rendu : ${erreur?.message ?? erreur}`;
      arreter();
      etat.disponible = false;
      toile.style.display = 'none';
      restaurerScene();
      console.info('Décor 3D de l’accueil arrêté :', etat.erreur);
    }
  }
  function demarrer() {
    if (identifiant !== null || !etat.disponible) return;
    dernier = 0;
    identifiant = fenetre.requestAnimationFrame(image);
  }
  function arreter() {
    if (identifiant === null) return;
    fenetre.cancelAnimationFrame?.(identifiant);
    identifiant = null;
  }

  // --- On masque la scène du jeu pendant l'accueil (économie), et on la remet ensuite exactement comme elle était ---
  let sceneJeuAvant = null; // la valeur de game.scene.visible avant de la masquer (null : pas masquée)
  function masquerScene() {
    if (sceneJeuAvant !== null || !game?.scene) return;
    sceneJeuAvant = game.scene.visible !== false;
    game.scene.visible = false;
  }
  function restaurerScene() {
    if (sceneJeuAvant === null || !game?.scene) return;
    game.scene.visible = sceneJeuAvant;
    sceneJeuAvant = null;
  }

  const surSouris = (e) => {
    const l = Math.max(1, fenetre.innerWidth || 1);
    const h = Math.max(1, fenetre.innerHeight || 1);
    souris.x = Math.max(-0.5, Math.min(0.5, (e.clientX ?? l / 2) / l - 0.5));
    souris.y = Math.max(-0.5, Math.min(0.5, (e.clientY ?? h / 2) / h - 0.5));
  };
  const surVisibilite = () => {
    if (!etat.visible) return;
    if (document.hidden) arreter();
    else demarrer();
  };
  const surResize = () => {
    if (etat.visible) redimensionner();
  };
  const surPerte = (e) => {
    e.preventDefault?.();
    arreter();
  };
  const surRetour = () => {
    if (etat.visible) demarrer();
  };
  toile.addEventListener('webglcontextlost', surPerte);
  toile.addEventListener('webglcontextrestored', surRetour);
  fenetre.addEventListener('resize', surResize);
  document.addEventListener('visibilitychange', surVisibilite);

  return {
    get disponible() {
      return etat.disponible;
    },
    chargement, // une promesse : finie quand le personnage est prêt (ou quand on a renoncé)
    definirArme: changerArme, // (étape 25) change l'arme tenue par le personnage ; voir changerArme ci-dessus
    get armeId() {
      return etat.armeId;
    },
    afficher() {
      if (!etat.disponible) return;
      etat.visible = true;
      toile.style.display = '';
      masquerScene();
      redimensionner();
      fenetre.addEventListener('pointermove', surSouris);
      if (!document.hidden) demarrer();
    },
    cacher() {
      etat.visible = false;
      arreter();
      fenetre.removeEventListener?.('pointermove', surSouris);
      restaurerScene();
    },
    redimensionner,
    etat: () => etat,
    liberer() {
      this.cacher();
      fenetre.removeEventListener?.('resize', surResize);
      document.removeEventListener?.('visibilitychange', surVisibilite);
      toile.removeEventListener?.('webglcontextlost', surPerte);
      toile.removeEventListener?.('webglcontextrestored', surRetour);
      pose?.liberer?.();
      personnageLibre?.();
      animateur = null;
      decor.liberer();
      renderer.dispose?.();
      etat.disponible = false;
    },
  };
}
