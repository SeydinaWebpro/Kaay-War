// Un ennemi (bot). Il commence comme une forme simple (une "pilule" + une tête + une visière).
// Si on lui donne un chargeur de personnage (chargerApparence), il devient ce personnage dès qu'il
// arrive ; si le chargement échoue, il reste une capsule. Dans les deux cas il respecte CONTRACT.md :
// object3D, alive, takeDamage(amount, info).
import { voitLaCible } from './vision.js';
import { RAYON, HAUTEUR_BOT, HAUTEUR_MARCHE } from './dimensions.js';
import { limitesDuSecteur, garderDansLesLimites } from '../modes/secteur.js';

const VIE_MAX = 100;
const DUREE_FLASH = 0.1; // secondes pendant lesquelles le bot devient rouge quand il est touché
const VITESSE_ROTATION = 4; // radians par seconde (4 ≈ un demi-tour en 0,8 s)

const DISTANCE_VUE = 25; // le bot ne voit pas le joueur au-delà de cette distance (en mètres)
const HAUTEUR_YEUX = 1.6; // hauteur des yeux du bot au-dessus de ses pieds (mètres)

const VITESSE_MARCHE = 3; // mètres par seconde
const DISTANCE_ARRET = 5; // le bot s'arrête à cette distance du joueur (en mètres)
const DISTANCE_MIN_BOTS = 2 * RAYON; // deux bots ne se rapprochent pas à moins de 0,8 m l'un de l'autre

const DEGATS_TIR = 10; // points de vie retirés au joueur à chaque tir
const DELAI_TIR = 1; // secondes entre deux tirs
const DELAI_REACTION = 0.5; // secondes avant le premier tir, une fois le joueur à portée et en face
const PORTEE_TIR = 6; // mètres
const ANGLE_TIR = 0.3; // radians (≈ 17°) : le bot ne tire que s'il regarde à peu près vers le joueur
const DUREE_ECLAIR = 0.1; // secondes pendant lesquelles la visière devient blanche à chaque tir

// Chasse : le bot qui ne voit pas le joueur suit un chemin (calculé par navigation.js) pour le rejoindre.
const DELAI_RECALCUL = 1; // secondes entre deux recherches de chemin (le joueur bouge)
const DELAI_RECALCUL_MIN = 0.4; // même si le joueur a beaucoup bougé, pas de nouvelle recherche avant ce délai
const DEPLACEMENT_RECALCUL = 4; // le joueur a bougé de plus de 4 m depuis la dernière recherche : on recalcule plus tôt
// Sur une grande carte (Île Verte : 380 m), une recherche de chemin sur 250 m coûte une trentaine de millisecondes :
// un bot loin du joueur ne recalcule pas chaque seconde, de plus en plus rarement quand il est loin (×2 à 100 m, ×4 à 200 m).
const DISTANCE_RECALCUL_LENT = 30; // mètres : en dessous, le délai ne change pas
const ECHELLE_RECALCUL_LENT = 50; // mètres de plus qui ajoutent chacun « un délai » au délai
const DELAI_RECALCUL_AUCUN = 3; // secondes avant de réessayer quand il n'y avait aucun chemin
const VITESSE_MONTEE = 3.5; // m/s : on monte sur un appui de fenêtre en environ 0,25 s
const VITESSE_DESCENTE = 6; // m/s
const VITESSE_SAUT_ANIM = 2.0; // m/s de changement de hauteur au-delà desquels le bot joue l'animation de saut
const DUREE_CADAVRE = 5; // secondes pendant lesquelles un bot tombé reste visible avant de disparaître
const DELAI_FIN_DE_CHEMIN = 0.3; // arrivé au bout du chemin sans voir le joueur : on recherche de nouveau après ce délai
const DISTANCE_POINT = 0.35; // un point du chemin est "atteint" à moins de 35 cm
let graine = 0; // petit "hasard" déterministe pour que les bots ne cherchent pas tous leur chemin à la même image
const variation = () => 0.8 + 0.4 * (graine = (graine + 0.6180339887) % 1); // entre 0,8 et 1,2

// position : THREE.Vector3 (au sol)
// onDeath(enemy) : appelée une seule fois, au moment où le bot meurt
// chargerApparence : (facultatif) fonction qui renvoie une promesse de { root, animator } (voir apparence.js)
// camp : 1 = ennemi du joueur (le cas des vagues), 0 = allié du joueur (mode Classique, étape M4a). Un allié n'attaque jamais le joueur :
// c'est le gestionnaire (index.js) qui lui donne un adversaire, et un ennemi peut aussi recevoir un allié comme cible.
export function createEnemy(game, position, onDeath, chargerApparence = null, { camp = 1 } = {}) {
  const { THREE } = game;

  const COULEUR_NORMALE = new THREE.Color(camp === 0 ? 0x3fae6b : 0x3b6ea5); // vert pour un allié, bleu sinon
  const COULEUR_TOUCHE = new THREE.Color(0xff3030); // rouge
  const COULEUR_VISIERE = new THREE.Color(0xffd34d); // jaune
  const COULEUR_ECLAIR = new THREE.Color(0xffffff); // blanc

  // Un seul matériau pour le corps et la tête : changer sa couleur colore tout le bot.
  const material = new THREE.MeshStandardMaterial({ color: COULEUR_NORMALE });
  // La visière a son propre matériau : elle reste jaune, même quand le bot est touché.
  const materialVisiere = new THREE.MeshStandardMaterial({ color: COULEUR_VISIERE });

  // Capsule : hauteur totale = 0.8 + 2 × 0.35 = 1.5 m. Elle est posée au sol (y = 0).
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 4, 12), material);
  corps.position.y = 0.75;
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), material);
  tete.position.y = 1.65;
  // La visière marque l'AVANT du bot : on voit ainsi où il regarde.
  // Convention : l'avant du bot est son axe +Z (quand rotation.y = 0, il regarde vers +Z).
  const visiere = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), materialVisiere);
  visiere.position.set(0, 1.68, 0.17);

  // Le groupe est ce que les armes de A visent (object3D dans le contrat).
  const object3D = new THREE.Group();
  object3D.add(corps, tete, visiere);
  // Un allié porte une petite pointe verte au-dessus de la tête : on le reconnaît de loin, même habillé du personnage.
  const marqueur = camp === 0 ? new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0x45e08a })) : null;
  if (marqueur) {
    marqueur.rotation.x = Math.PI; // la pointe vers le bas
    marqueur.position.y = 2.3;
    marqueur.raycast = () => {}; // les tirs la traversent
    object3D.add(marqueur);
  }
  object3D.position.copy(position);
  let dtImage = 0; // durée de l'image en cours (0 : pose instantanée, à la création) ; déclarée AVANT poserSurLeSol() qui la lit
  poserSurLeSol(); // y = le sol de la carte (colline, plancher), pas forcément 0
  let flash = 0; // temps restant (en secondes) pendant lequel le bot reste rouge
  let eclair = 0; // temps restant pendant lequel la visière reste blanche (il vient de tirer)
  let attente = DELAI_REACTION; // temps restant avant le prochain tir
  // Chasse
  let chemin = null; // les points à suivre ({ x, z }), ou null
  let indexChemin = 0; // le prochain point à atteindre
  let delaiChemin = 0; // temps restant avant la prochaine recherche de chemin
  const cibleDuChemin = { x: 0, z: 0 }; // où était le joueur quand le chemin a été calculé
  const yeux = { x: 0, y: 0, z: 0 }; // position des yeux, recalculée à chaque image
  // Rempli quand le personnage est arrivé : { animator, materiaux, couleurs, materialInvisible, eclairTir }
  let modele = null;

  const pointVise = new THREE.Vector3(); // réutilisé à chaque appel de enemy.pointVise()

  const enemy = {
    object3D,
    camp,
    alive: true,
    health: VIE_MAX,

    // Où viser ce bot quand un bot de l'autre camp le prend pour cible : à hauteur d'yeux, comme la caméra du joueur.
    pointVise() {
      const p = object3D.position;
      return pointVise.set(p.x, p.y + HAUTEUR_YEUX, p.z);
    },

    // Cadavre : null tant que le bot est en vie (ou mort sans animation). Voir die().
    cadavre: null,

    // Fait avancer la chute du bot mort. Renvoie true quand le cadavre peut être retiré de la scène.
    avancerCadavre(dt) {
      const c = enemy.cadavre;
      if (!c) return true;
      try {
        modele?.animator?.update(dt, { speed: 0 });
      } catch (erreur) {
        c.restant = 0;
      }
      c.restant -= dt;
      return c.restant <= 0;
    },

    // Libère la mémoire d'un cadavre retiré de la scène.
    libererCadavre() {
      if (!enemy.cadavre) return;
      enemy.cadavre = null;
      liberer();
    },

    // Retire le bot sans le tuer : pas de points, pas d'événement enemy:killed (voir die()).
    // Sert quand on remet la partie à zéro. Le gestionnaire (index.js) le sort de la scène lui-même.
    retirer() {
      if (!enemy.alive) return;
      enemy.alive = false;
      liberer();
    },

    // Appelée par les armes de A. "info" est ignoré pour l'instant.
    takeDamage(amount, info) {
      if (!enemy.alive || !(amount > 0)) return; // déjà mort, ou dégâts invalides
      enemy.health = Math.max(0, enemy.health - amount);
      colorerCorps(true);
      flash = DUREE_FLASH;
      if (enemy.health <= 0) die();
    },

    // dt : secondes écoulées.
    // cible : THREE.Vector3 (position du joueur), ou undefined.
    // colliders : liste de THREE.Box3 (obstacles fournis par le monde de B).
    // autres : liste des ennemis du jeu (le bot lui-même et les morts sont ignorés).
    // nav : (facultatif) la navigation (voir navigation.js). Sans elle, un bot qui ne voit pas le joueur reste sur place.
    // victime : (facultatif, étape M4a) le bot de l'autre camp visé. Alors `cible` est son point de visée (victime.pointVise()), et les tirs
    //   lui font des dégâts à lui, pas au joueur. Sans victime, la cible est le joueur (comme avant).
    update(dt, cible, colliders, autres, nav = null, victime = null) {
      dtImage = dt;
      const y0 = object3D.position.y;
      const x0 = object3D.position.x; // pour mesurer la vitesse réelle de cette image
      const z0 = object3D.position.z;
      if (flash > 0) {
        flash -= dt;
        if (flash <= 0) colorerCorps(false);
      }
      if (eclair > 0) {
        eclair -= dt;
        if (eclair <= 0) {
          materialVisiere.color.copy(COULEUR_VISIERE);
          if (modele) modele.eclairTir.visible = false;
        }
      }

      const obstacles = colliders ?? [];
      const voisins = autres ?? [];
      if (cible && voit(cible, obstacles)) {
        tournerVers(cible, dt);
        if (nav && distanceA(cible) > DISTANCE_ARRET && !nav.segmentLibre(x0, z0, cible.x, cible.z)) {
          // Il voit le joueur mais son corps accrocherait un coin sur la ligne droite : il passe par un chemin
          // (et continue de regarder le joueur).
          suivreChemin(cible, dt, obstacles, voisins, nav, false);
        } else {
          oublierLeChemin(); // la ligne droite est libre : plus besoin du chemin
          avancerVers(cible, dt, obstacles, voisins);
        }
        attaquer(cible, dt, victime);
      } else {
        // Il ne voit pas le joueur : il ne tire pas. Quand il le reverra, il aura un temps de réaction.
        attente = Math.max(attente, DELAI_REACTION);
        if (cible && nav) suivreChemin(cible, dt, obstacles, voisins, nav, true); // il le cherche
        else oublierLeChemin(); // pas de joueur, ou pas de navigation : il reste sur place
      }

      regler(); // les murs et l'eau du monde de B, puis la hauteur du sol
      animer(dt, Math.hypot(object3D.position.x - x0, object3D.position.z - z0), Math.abs(object3D.position.y - y0) / dt > VITESSE_SAUT_ANIM);
    },
  };

  // Si on a un chargeur de personnage, on le lance maintenant. Si ça échoue (fichiers absents), on ne
  // fait rien : apparence.js l'a déjà dit dans la console, et le bot reste une capsule.
  if (chargerApparence) {
    Promise.resolve()
      .then(chargerApparence)
      .then(habiller, () => {})
      .catch((erreur) => console.warn('Habillage du bot impossible :', erreur));
  }

  // Pose le bot sur le sol de la carte : le terrain (collines) ou un plancher à moins d'une marche de ses pieds
  // (world.groundHeightAt, de B). Sans monde (tests, ancienne arène), il garde sa hauteur.
  function poserSurLeSol() {
    const monde = game.world;
    if (typeof monde?.groundHeightAt !== 'function') return;
    const pos = object3D.position;
    const sol = monde.groundHeightAt(pos.x, pos.z, pos.y);
    if (!Number.isFinite(sol)) return;
    // (étape 66) Un changement de hauteur brusque (appui de fenêtre : 0,9 m) se fait en douceur au lieu d'un saut instantané.
    if (dtImage > 0) {
      const ecart = sol - pos.y;
      const pas = (ecart > 0 ? VITESSE_MONTEE : VITESSE_DESCENTE) * dtImage;
      pos.y = Math.abs(ecart) <= pas ? sol : pos.y + Math.sign(ecart) * pas;
    } else pos.y = sol;
  }

  // À la fin de chaque image : B repousse le bot hors des murs fins et de l'eau profonde (world.resolveMove),
  // puis on le repose sur le sol à sa nouvelle place.
  function regler() {
    const monde = game.world;
    const pos = object3D.position;
    if (typeof monde?.resolveMove === 'function') monde.resolveMove(pos, RAYON, pos.y);
    garderDansLesLimites(pos, limitesDuSecteur(monde)); // en mode Classique, un bot ne sort pas de son secteur
    poserSurLeSol();
  }

  // Colore le corps : rouge quand le bot est touché, couleur normale sinon.
  // Avec un personnage, on colore SES matériaux (copies propres à ce bot) ; sinon, la capsule.
  function colorerCorps(touche) {
    if (modele) {
      modele.materiaux.forEach((m, i) => m.color.copy(touche ? COULEUR_TOUCHE : modele.couleurs[i]));
    } else {
      material.color.copy(touche ? COULEUR_TOUCHE : COULEUR_NORMALE);
    }
  }

  // Remplace la capsule par le personnage, s'il arrive à temps.
  function habiller(apparence) {
    if (!enemy.alive || modele) return; // le bot est déjà mort : on jette le personnage
    const root = apparence?.root;
    const animator = apparence?.animator;
    if (!root || typeof animator?.update !== 'function') return; // personnage inutilisable : on garde la capsule

    // Chaque bot a ses propres copies des matériaux : sinon, toucher un bot ferait rougir tous les autres.
    // Les géométries, elles, restent partagées avec les autres bots : on ne les touche jamais.
    const materiaux = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.raycast = () => {}; // les tirs de A visent la capsule invisible, pas des milliers de triangles animés
      if (Array.isArray(o.material)) {
        o.material = o.material.map((m) => m.clone());
        materiaux.push(...o.material);
      } else {
        o.material = o.material.clone();
        materiaux.push(o.material);
      }
    });

    // La capsule reste en place comme zone de tir (même zone que depuis le début, quelle que soit la pose
    // du personnage), mais elle ne dessine plus rien.
    const materialInvisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    corps.material = materialInvisible;
    tete.material = materialInvisible;
    visiere.visible = false;

    // Petit éclair devant le bot quand il tire (à la place de la visière, qui ne se voit plus).
    const eclairTir = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff2a0 }));
    eclairTir.name = 'eclair_tir';
    eclairTir.position.set(0.25, 1.2, 0.5);
    eclairTir.visible = false;
    eclairTir.raycast = () => {};

    object3D.add(root, eclairTir);
    modele = { animator, materiaux, couleurs: materiaux.map((m) => m.color.clone()), materialInvisible, eclairTir };
    if (flash > 0) colorerCorps(true); // il a été touché pendant le chargement
    if (eclair > 0) eclairTir.visible = true;
  }

  // Fait marcher, courir ou rester immobile le personnage selon la vitesse réelle du bot.
  // Si l'animation plante, on la coupe (le bot continue sans) : une erreur ici arrêterait tout le jeu.
  function animer(dt, distanceParcourue, enSaut = false) {
    if (!modele?.animator || !(dt > 0)) return;
    try {
      modele.animator.update(dt, { speed: distanceParcourue / dt, airborne: enSaut, crouch: 0 });
    } catch (erreur) {
      console.warn('Animation du bot coupée :', erreur);
      modele.animator = null;
    }
  }

  // Vrai si le bot voit le joueur : assez près, et aucun obstacle (ni colline) entre ses yeux et la cible.
  // "cible" est la position donnée par le joueur (CONTRACT.md : getPosition), à hauteur de caméra.
  function voit(cible, colliders) {
    yeux.x = object3D.position.x;
    yeux.y = object3D.position.y + HAUTEUR_YEUX;
    yeux.z = object3D.position.z;
    const monde = game.world;
    return voitLaCible(yeux, cible, colliders, DISTANCE_VUE, typeof monde?.hauteurSol === 'function' ? monde.hauteurSol : null);
  }

  // Écart d'angle (en radians, entre -π et +π) entre là où le bot regarde
  // et la direction de la cible. 0 = il regarde droit vers elle.
  function ecartVers(cible) {
    const dx = cible.x - object3D.position.x;
    const dz = cible.z - object3D.position.z;
    if (dx * dx + dz * dz < 0.0001) return 0; // cible pile au même endroit : rien à viser
    const angleVoulu = Math.atan2(dx, dz); // 0 = vers +Z
    const ecart = angleVoulu - object3D.rotation.y;
    // On ramène l'écart entre -π et +π, pour tourner par le chemin le plus court.
    return Math.atan2(Math.sin(ecart), Math.cos(ecart));
  }

  // Tourne le bot (autour de l'axe vertical seulement) vers la cible, progressivement.
  function tournerVers(cible, dt) {
    const pasMax = VITESSE_ROTATION * dt; // on ne tourne pas plus vite que ça
    object3D.rotation.y += Math.max(-pasMax, Math.min(pasMax, ecartVers(cible)));
  }

  // Avance en ligne droite vers la cible, et s'arrête à DISTANCE_ARRET mètres d'elle.
  // Il n'y a pas encore de recherche de chemin : si le corps du bot (plus épais que son
  // regard) accroche un obstacle ou un autre bot, il glisse le long ; s'il est vraiment
  // coincé, il reste là (par exemple, derrière un autre bot qui lui barre la route).
  function avancerVers(cible, dt, colliders, voisins) {
    const pos = object3D.position;
    const dx = cible.x - pos.x;
    const dz = cible.z - pos.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= DISTANCE_ARRET) return; // assez près : on reste là

    // Le pas ne dépasse jamais la distance d'arrêt (pas de va-et-vient).
    const pas = Math.min(VITESSE_MARCHE * dt, distance - DISTANCE_ARRET);
    const mx = (dx / distance) * pas;
    const mz = (dz / distance) * pas;

    faireUnPas(mx, mz, colliders, voisins);
  }

  // Déplace le bot de (mx, mz). On essaie l'axe X puis l'axe Z séparément : si un seul est bloqué,
  // le bot continue sur l'autre et glisse le long du mur.
  function faireUnPas(mx, mz, colliders, voisins) {
    const pos = object3D.position;
    if (!toucheUnObstacle(pos.x + mx, pos.z, colliders) && !percuteUnBot(pos.x + mx, pos.z, voisins)) pos.x += mx;
    if (!toucheUnObstacle(pos.x, pos.z + mz, colliders) && !percuteUnBot(pos.x, pos.z + mz, voisins)) pos.z += mz;
  }

  // Distance (à plat) entre le bot et la cible.
  function distanceA(cible) {
    return Math.hypot(cible.x - object3D.position.x, cible.z - object3D.position.z);
  }

  // Efface le chemin : à la prochaine recherche (s'il reperd le joueur), il cherche tout de suite.
  function oublierLeChemin() {
    chemin = null;
    delaiChemin = 0;
  }

  // Cherche le joueur : le bot suit un chemin qui contourne les obstacles, et le recalcule régulièrement
  // (le joueur bouge). nav.chemin() peut répondre "plus tard" quand trop de bots cherchent en même temps :
  // dans ce cas le bot garde son ancien chemin et réessaie à l'image suivante.
  function suivreChemin(cible, dt, colliders, voisins, nav, orienter) {
    const pos = object3D.position;
    delaiChemin -= dt;
    const joueurAEnBouge = chemin ? Math.hypot(cible.x - cibleDuChemin.x, cible.z - cibleDuChemin.z) > DEPLACEMENT_RECALCUL : false;
    // On cherche un chemin quand le délai est écoulé (au départ il vaut 0 : première recherche tout de suite),
    // ou plus tôt si le joueur a beaucoup bougé. Sans chemin et avant la fin du délai, le bot attend.
    const recalculer = delaiChemin <= 0 || (chemin !== null && joueurAEnBouge && delaiChemin <= DELAI_RECALCUL - DELAI_RECALCUL_MIN);
    if (recalculer) {
      const reponse = nav.chemin(pos, cible);
      if (reponse.etat === 'ok') {
        chemin = reponse.points;
        indexChemin = 0;
        cibleDuChemin.x = cible.x;
        cibleDuChemin.z = cible.z;
        delaiChemin = DELAI_RECALCUL * variation() * (1 + Math.max(0, distanceA(cible) - DISTANCE_RECALCUL_LENT) / ECHELLE_RECALCUL_LENT);
      } else if (reponse.etat === 'aucun') {
        chemin = null; // la cible est inatteignable : il attend un peu avant de réessayer (la recherche a exploré toute la carte : elle coûte cher)
        delaiChemin = DELAI_RECALCUL_AUCUN;
        return;
      }
      // 'plus_tard' : on garde l'ancien chemin (s'il y en a un) et on réessaie à l'image suivante.
    }
    if (!chemin) return;

    // On passe les points déjà atteints.
    while (indexChemin < chemin.length && Math.hypot(chemin[indexChemin].x - pos.x, chemin[indexChemin].z - pos.z) < DISTANCE_POINT) indexChemin += 1;
    if (indexChemin >= chemin.length) {
      chemin = null; // arrivé : si le joueur n'est toujours pas en vue, on recherche bientôt
      delaiChemin = Math.min(delaiChemin, DELAI_FIN_DE_CHEMIN);
      return;
    }

    const but = chemin[indexChemin];
    const dx = but.x - pos.x;
    const dz = but.z - pos.z;
    const distance = Math.hypot(dx, dz);
    if (orienter) tournerVers(but, dt); // en chemin sans voir le joueur, il regarde où il va
    const pas = Math.min(VITESSE_MARCHE * dt, distance);
    faireUnPas((dx / distance) * pas, (dz / distance) * pas, colliders, voisins);
  }

  // Tire sur le joueur : il faut qu'il soit vivant, à portée, et que le bot le regarde.
  // (Cette fonction n'est appelée que si le bot VOIT le joueur : pas de tir à travers les murs.)
  // Le tir touche toujours : pas de visée approximative pour l'instant.
  function attaquer(cible, dt, victime = null) {
    const joueur = victime ?? game.player; // le joueur, ou le bot de l'autre camp que ce bot a pris pour cible
    const distance = Math.hypot(cible.x - object3D.position.x, cible.z - object3D.position.z);
    const pret =
      joueur &&
      joueur.health > 0 &&
      distance <= PORTEE_TIR &&
      Math.abs(ecartVers(cible)) <= ANGLE_TIR;

    if (!pret) {
      // Pas en position : le prochain tir ne partira pas avant un petit temps de réaction.
      attente = Math.max(attente, DELAI_REACTION);
      return;
    }
    attente -= dt;
    if (attente > 0) return;

    if (victime) victime.takeDamage(DEGATS_TIR, { source: enemy });
    else joueur.takeDamage(DEGATS_TIR); // CONTRACT.md : le joueur (A) gère sa vie et sa mort
    attente = DELAI_TIR;
    materialVisiere.color.copy(COULEUR_ECLAIR); // petit éclair blanc : "il vient de tirer"
    eclair = DUREE_ECLAIR;
    if (modele) modele.eclairTir.visible = true;
  }

  // Vrai si, en allant en (x, z), le bot se rapprocherait d'un autre bot déjà trop près de lui.
  // On ne bloque que les mouvements qui RAPPROCHENT : un bot déjà collé à un autre (par exemple
  // parce qu'ils sont apparus au même endroit) peut toujours s'éloigner, donc il n'est jamais figé.
  function percuteUnBot(x, z, voisins) {
    const px = object3D.position.x;
    const pz = object3D.position.z;
    for (const autre of voisins) {
      if (autre === enemy || !autre.alive) continue;
      const o = autre.object3D.position;
      const apres = (x - o.x) ** 2 + (z - o.z) ** 2;
      if (apres >= DISTANCE_MIN_BOTS * DISTANCE_MIN_BOTS) continue; // assez loin : pas de souci
      const avant = (px - o.x) ** 2 + (pz - o.z) ** 2;
      if (apres < avant) return true; // il se rapprocherait d'un bot déjà trop près : refusé
    }
    return false;
  }

  // Vrai si le bot, placé en (x, z), toucherait un obstacle.
  // Vu du dessus, le bot est un cercle et chaque obstacle un rectangle.
  function toucheUnObstacle(x, z, colliders) {
    const pied = object3D.position.y;
    for (const boite of colliders) {
      // On ignore les boîtes qui ne gênent pas la marche : le sol (ou une bordure basse)
      // et tout ce qui est au-dessus de la tête du bot.
      if (boite.max.y <= pied + HAUTEUR_MARCHE || boite.min.y >= pied + HAUTEUR_BOT) continue;
      if (boite.appui) continue; // (étape 66) appui ou linteau de fenêtre : le bot l'enjambe
      // Point de la boîte le plus proche du centre du bot.
      const px = Math.max(boite.min.x, Math.min(x, boite.max.x));
      const pz = Math.max(boite.min.z, Math.min(z, boite.max.z));
      const ex = x - px;
      const ez = z - pz;
      if (ex * ex + ez * ez < RAYON * RAYON) return true;
    }
    return false;
  }

  function die() {
    enemy.alive = false;
    // (étape 65, Claude A) Un personnage animé tombe avant de disparaître : le bot reste dans la scène quelques secondes
    // (enemy.cadavre) et c'est le gestionnaire (index.js) qui le retire, puis appelle enemy.libererCadavre().
    // Mort pour le jeu dès maintenant : points, événement, plus de tirs ni de cible.
    let tombe = false;
    if (modele?.animator?.mourir) {
      try {
        colorerCorps(false); // plus de rouge : on voit tomber Neo, pas une tache
        tombe = modele.animator.mourir() === true;
      } catch (erreur) {
        console.warn('Animation de mort impossible :', erreur);
      }
    }
    if (tombe) enemy.cadavre = { restant: DUREE_CADAVRE };
    onDeath(enemy); // le gestionnaire (index.js) prévient les autres ; il garde le bot dans la scène s'il a un cadavre
    if (!tombe) liberer();
  }

  // On libère la mémoire graphique du bot (appelée une seule fois : à sa mort, ou s'il est retiré).
  function liberer() {
    corps.geometry.dispose();
    tete.geometry.dispose();
    visiere.geometry.dispose();
    if (marqueur) {
      marqueur.geometry.dispose();
      marqueur.material.dispose();
    }
    material.dispose();
    materialVisiere.dispose();
    if (modele) {
      // Seulement ce qui appartient à ce bot : ses copies de matériaux et son éclair.
      // La géométrie et les textures du personnage sont partagées avec les autres bots : on n'y touche pas.
      for (const m of modele.materiaux) m.dispose();
      modele.materialInvisible.dispose();
      modele.eclairTir.geometry.dispose();
      modele.eclairTir.material.dispose();
    }
  }

  return enemy;
}
