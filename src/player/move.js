// Déplacement : Z Q S D (position des touches, AZERTY), Espace = saut, C = accroupi, Maj = courir.
// Escalade : Espace face à un rebord trop haut pour sauter (toit de conteneur, plateforme : 1,15 m à 2,9 m) → on se hisse dessus (escalade.js, 2 s).
// Glissade : en COURANT (Maj + avancer), appuyer sur C lance une glissade (élan fort qui ralentit, corps très bas, ~0,85 s).
// À l'arrêt ou en marchant, C = accroupi normal. Espace pendant la glissade : on se relève en sautant.
//
// Collisions, deux modes :
// - Monde complet (B fournit world.resolveMove et world.groundHeightAt) : les murs fins, les
//   caisses et les sols (planchers, marches) viennent de B. Le joueur glisse le long des murs.
// - Repli (placeholder, ces fonctions n'existent pas) : le joueur est une boîte (0,6 m de large)
//   qui ne traverse pas les `colliders` (THREE.Box3). Le sol y = 0 est toujours présent.
//
// Dans le monde complet, on garde l'ancien test contre les PETITES boîtes seulement (hauteur
// < 1,5 m, ex. les murets de 1,3 m de l'arène) : resolveMove laisse passer ce qui est plus bas
// que la marche (0,95 m) quand les pieds sont levés, donc en sautant on traverserait un muret.
// Les grandes boîtes de `colliders` (dont les boîtes englobantes du village, créées pour les
// balles) ne servent PAS au déplacement : elles bloqueraient les portes.
import { chercherBord, commencer, avancer } from './escalade.js';
import { chercherFenetre, commencer as commencerEnjambee, avancer as avancerEnjambee, DUREE as DUREE_ENJAMBEE } from './enjambee.js';

const VITESSE_MARCHE = 5;      // mètres par seconde
const BONUS_MAINS_VIDES = 1.15; // mains vides (armes rangées) : on va 15 % plus vite
const FACTEUR_VISEE = 0.6;     // en visée, on marche à 60 % de la vitesse
const VITESSE_COURSE = 8;      // Maj enfoncée, en avançant (pas accroupi)
const VITESSE_ACCROUPI = 2.5;
const GRAVITE = 20;            // mètres par seconde au carré
const VITESSE_SAUT = 7;        // donne un saut d'environ 1,2 m
const RAYON = 0.3;             // demi-largeur du joueur
const TAILLE_DEBOUT = 1.8;     // hauteur de la boîte du joueur
const TAILLE_ACCROUPI = 1.2;
const YEUX_DEBOUT = 1.7;       // hauteur des yeux au-dessus des pieds
const YEUX_ACCROUPI = 1.1;
const YEUX_MORT = 0.4;         // la caméra tombe près du sol
const MARCHE_MAX = 0.5;         // (étape 66) dans le monde complet : une marche ou une caisse jusqu'à 50 cm se monte en marchant, sans sauter
const HAUTEUR_PETITE_BOITE = 1.5; // dans le monde complet : en dessous, la boîte bloque comme avant
const EPS = 1e-4;
const DUREE_GLISSADE = 0.85;   // secondes
const VITESSE_GLISSADE = 11;   // départ (m/s) ; ralentit jusqu'à VITESSE_FIN_GLISSADE
const VITESSE_FIN_GLISSADE = 3;
const YEUX_GLISSADE = 0.75;    // la caméra descend plus bas qu'accroupi
const TEMPS_COURSE_MIN = 0.25; // il faut déjà courir depuis un instant (sinon Maj + avant + C ensemble = marche accroupie)
const PAUSE_GLISSADE = 0.6;    // temps avant de pouvoir glisser de nouveau

const TOUCHES = {
  avant: 'KeyW',   // Z sur AZERTY
  arriere: 'KeyS', // S
  gauche: 'KeyA',  // Q sur AZERTY
  droite: 'KeyD',  // D
  saut: 'Space',
  accroupi: 'KeyC',
  course: ['ShiftLeft', 'ShiftRight'], // Maj gauche ou droite
};

export function createMovement(camera, look, solY = 0, world = { colliders: [] }) {
  const enfoncees = new Set();

  let piedsY = solY;           // hauteur des pieds
  let vitesseVerticale = 0;
  let auSol = true;
  let accroupi = false;
  let mainsVides = false;      // armes rangées : un peu plus rapide
  let vise = false;            // en visée : plus lent, pas de course
  let mort = false;            // mort : plus de déplacement, la caméra tombe au sol
  let hauteurYeux = YEUX_DEBOUT;
  let glisse = null;           // { restant, x, z } pendant une glissade (x, z = direction)
  let pause = 0;               // attente avant la prochaine glissade
  let courseDepuis = 0;        // depuis combien de secondes on court sans s'arrêter
  let cAvant = false;          // la touche C était-elle enfoncée à l'image précédente ?
  let grimpe = null;           // pendant une escalade : { t, x0, y0, z0, ... } (escalade.js)
  let yeuxDepart = YEUX_DEBOUT;
  let decalageMarche = 0;      // (étape 66) retard de la caméra après une marche montée (négatif), qui revient à 0
  let attendreRelache = false; // fin d'escalade : Espace doit être relâchée avant de pouvoir sauter (sinon on sauterait du toit tout de suite)

  document.addEventListener('keydown', (e) => {
    // Évite que la barre d'espace fasse défiler la page pendant le jeu.
    if (e.code === 'Space' && look.isLocked()) e.preventDefault();
    enfoncees.add(e.code);
  });
  document.addEventListener('keyup', (e) => enfoncees.delete(e.code));
  // Évite une touche "bloquée" si on quitte la fenêtre ou libère la souris.
  window.addEventListener('blur', () => enfoncees.clear());
  document.addEventListener('pointerlockchange', () => {
    if (!look.isLocked()) enfoncees.clear();
  });

  const pressee = (nom) => {
    const code = TOUCHES[nom];
    const touches = Array.isArray(code) ? code : [code];
    return touches.some((t) => enfoncees.has(t)) ? 1 : 0;
  };

  // Les fonctions de B existent-elles ? (sinon : repli sur les boîtes)
  const monde = () =>
    typeof world.resolveMove === 'function' && typeof world.groundHeightAt === 'function';
  // Cette boîte compte-t-elle pour le déplacement ?
  const compte = (b, mondeComplet) => !mondeComplet || b.max.y < HAUTEUR_PETITE_BOITE;
  // Cette boîte est-elle assez basse pour qu'on monte dessus en marchant (marche d'escalier, bordure) ? Alors elle ne bloque pas de côté.
  const marchable = (b, mondeComplet) => mondeComplet && auSol && b.max.y <= piedsY + MARCHE_MAX + 1e-3;

  // Le joueur (boîte centrée en x,z, pieds à y, hauteur h) touche-t-il cette boîte ?
  // Se toucher juste par une face ne compte pas.
  function chevauche(b, x, y, z, h) {
    return (
      x + RAYON > b.min.x + EPS && x - RAYON < b.max.x - EPS &&
      y + h > b.min.y + EPS && y < b.max.y - EPS &&
      z + RAYON > b.min.z + EPS && z - RAYON < b.max.z - EPS
    );
  }
  // Même chose mais seulement à plat (x, z), pour savoir si on est au-dessus / en dessous.
  function chevaucheAPlat(b, x, z) {
    return (
      x + RAYON > b.min.x + EPS && x - RAYON < b.max.x - EPS &&
      z + RAYON > b.min.z + EPS && z - RAYON < b.max.z - EPS
    );
  }
  function toucheQuelqueChose(x, y, z, h, mondeComplet) {
    return world.colliders.some((b) => compte(b, mondeComplet) && chevauche(b, x, y, z, h));
  }

  return {
    isCrouching: () => accroupi,
    isSliding: () => glisse !== null,
    isClimbing: () => grimpe !== null,
    climbProgress: () => (grimpe ? grimpe.t / (grimpe.enjambee ? DUREE_ENJAMBEE : 2.0) : 0),
    setMainsVides(valeur) { mainsVides = !!valeur; },
    setVisee(valeur) {
      vise = valeur;
    },
    isDead: () => mort,
    setDead(valeur) {
      mort = valeur;
      if (valeur) { glisse = null; grimpe = null; }
    },
    // Remet le joueur debout, vivant, aux pieds du point donné.
    reset(x, y, z) {
      mort = false;
      accroupi = false;
      glisse = null; pause = 0; cAvant = false; grimpe = null; attendreRelache = false; decalageMarche = 0;
      vitesseVerticale = 0;
      auSol = true;
      piedsY = y;
      hauteurYeux = YEUX_DEBOUT;
      camera.position.set(x, y + hauteurYeux, z);
    },
    isOnGround: () => auSol,

    update(dt) {
      const actif = look.isLocked() && !mort;
      const colliders = world.colliders;
      const mondeComplet = monde();

      // --- Accroupi : on ne se relève pas s'il y a un plafond au-dessus ---
      const cEnfoncee = actif && pressee('accroupi') === 1;
      const cVientDAppuyer = cEnfoncee && !cAvant;
      cAvant = cEnfoncee;
      pause = Math.max(0, pause - dt);
      const courtMaintenant = actif && pressee('course') === 1 && pressee('avant') - pressee('arriere') > 0 && auSol && !accroupi && !vise;
      courseDepuis = courtMaintenant ? courseDepuis + dt : 0;
      // Glissade : C pressée en courant (Maj + avancer), au sol, pas en visée, pas déjà accroupi
      if (cVientDAppuyer && !glisse && auSol && pause === 0 && !accroupi && !vise && courseDepuis >= TEMPS_COURSE_MIN) {
        const avance = pressee('avant') - pressee('arriere'), cote = pressee('droite') - pressee('gauche');
        const yaw = look.getYaw();
        const gx = -Math.sin(yaw) * avance + Math.cos(yaw) * cote, gz = -Math.cos(yaw) * avance - Math.sin(yaw) * cote;
        const l = Math.hypot(gx, gz);
        glisse = { restant: DUREE_GLISSADE, x: gx / l, z: gz / l };
      }
      if (glisse && (!actif || !auSol || pressee('saut') === 1)) { glisse = null; pause = PAUSE_GLISSADE; } // en l'air ou saut : fini
      const veutEtreAccroupi = cEnfoncee || glisse !== null;
      if (veutEtreAccroupi) {
        accroupi = true;
      } else if (accroupi) {
        const x = camera.position.x;
        const z = camera.position.z;
        if (!toucheQuelqueChose(x, piedsY, z, TAILLE_DEBOUT, mondeComplet)) accroupi = false;
      }
      const taille = accroupi ? TAILLE_ACCROUPI : TAILLE_DEBOUT;

      // --- Escalade en cours : la caméra suit la montée, plus de déplacement libre ---
      if (grimpe) {
        const e = grimpe.enjambee ? avancerEnjambee(grimpe, dt) : avancer(grimpe, dt);
        camera.position.x = e.x;
        camera.position.z = e.z;
        camera.position.y = grimpe.y0 + yeuxDepart + e.decalageY;
        if (e.fini) { piedsY = e.piedsY; vitesseVerticale = 0; auSol = true; grimpe = null; attendreRelache = true; hauteurYeux = YEUX_DEBOUT; camera.position.y = piedsY + hauteurYeux; }
        return;
      }
      if (pressee('saut') === 0) attendreRelache = false;
      // Espace face à un rebord trop haut pour sauter : on grimpe au lieu de sauter
      if (actif && auSol && pressee('saut') === 1 && !attendreRelache && !accroupi && !glisse && mondeComplet) {
        const yaw = look.getYaw();
        const dirX = -Math.sin(yaw), dirZ = -Math.cos(yaw);
        const bord = chercherBord(world, camera.position.x, camera.position.z, dirX, dirZ, piedsY);
        if (bord) {
          grimpe = commencer(camera.position.x, piedsY, camera.position.z, bord, dirX, dirZ);
          yeuxDepart = hauteurYeux;
          vitesseVerticale = 0;
          return;
        }
        // Pas de rebord : une fenêtre ouverte devant nous ? On l'enjambe (enjambee.js).
        const fenetre = chercherFenetre(world, camera.position.x, camera.position.z, dirX, dirZ, piedsY);
        if (fenetre) {
          grimpe = commencerEnjambee(world, camera.position.x, piedsY, camera.position.z, fenetre);
          yeuxDepart = hauteurYeux;
          vitesseVerticale = 0;
          return;
        }
      }

      // --- Déplacement à plat, un axe après l'autre (on glisse le long des murs) ---
      let dx = 0;
      let dz = 0;
      if (glisse) {
        const p = 1 - glisse.restant / DUREE_GLISSADE; // 0 -> 1
        const v = VITESSE_GLISSADE + (VITESSE_FIN_GLISSADE - VITESSE_GLISSADE) * p;
        dx = glisse.x * v * dt;
        dz = glisse.z * v * dt;
        glisse.restant -= dt;
      } else if (actif) {
        const avance = pressee('avant') - pressee('arriere');
        const cote = pressee('droite') - pressee('gauche');
        if (avance !== 0 || cote !== 0) {
          const yaw = look.getYaw();
          let x = -Math.sin(yaw) * avance + Math.cos(yaw) * cote;
          let z = -Math.cos(yaw) * avance - Math.sin(yaw) * cote;
          const longueur = Math.hypot(x, z); // pas plus vite en diagonale
          // On court seulement en avançant (tout droit ou en diagonale avant), jamais accroupi.
          const court = pressee('course') === 1 && avance > 0 && !accroupi && !vise;
          const base = accroupi ? VITESSE_ACCROUPI : court ? VITESSE_COURSE : VITESSE_MARCHE;
          const vitesse = (vise ? base * FACTEUR_VISEE : base) * (mainsVides ? BONUS_MAINS_VIDES : 1);
          dx = (x / longueur) * vitesse * dt;
          dz = (z / longueur) * vitesse * dt;
        }
      }

      let px = camera.position.x + dx;
      let pz = camera.position.z;
      for (const b of colliders) {
        if (!compte(b, mondeComplet) || marchable(b, mondeComplet)) continue;
        if (chevauche(b, px, piedsY, pz, taille)) {
          px = dx > 0 ? b.min.x - RAYON - EPS : b.max.x + RAYON + EPS;
        }
      }
      pz += dz;
      for (const b of colliders) {
        if (!compte(b, mondeComplet) || marchable(b, mondeComplet)) continue;
        if (chevauche(b, px, piedsY, pz, taille)) {
          pz = dz > 0 ? b.min.z - RAYON - EPS : b.max.z + RAYON + EPS;
        }
      }
      if (mondeComplet) {
        // B repousse hors des murs fins, des caisses et des murs, et nous fait glisser.
        const position = { x: px, z: pz };
        world.resolveMove(position, RAYON, piedsY);
        px = position.x;
        pz = position.z;
      }
      if (glisse) {
        // Un mur arrête la glissade : si on avance beaucoup moins que prévu, on s'arrête
        const prevu = Math.hypot(dx, dz), reel = Math.hypot(px - camera.position.x, pz - camera.position.z);
        if (prevu > 0 && reel < prevu * 0.3) glisse.restant = 0;
        if (glisse.restant <= 0) { glisse = null; pause = PAUSE_GLISSADE; }
      }
      camera.position.x = px;
      camera.position.z = pz;

      // --- Saut et gravité (verticalement) ---
      if (actif && auSol && pressee('saut') === 1 && !attendreRelache) {
        vitesseVerticale = VITESSE_SAUT;
      }
      vitesseVerticale -= GRAVITE * dt;
      let nouveauY = piedsY + vitesseVerticale * dt;
      auSol = false;

      if (vitesseVerticale <= 0) {
        // On descend : on se pose sur le sol, un plancher / une marche, ou le dessus d'une boîte.
        let dessus = null;
        // Hauteur du sol : y = 0 (solY), ou celle donnée par B (plancher, marche à portée des pieds).
        const sol = mondeComplet
          ? Math.max(solY, world.groundHeightAt(px, pz, piedsY))
          : solY;
        if (nouveauY <= sol) dessus = sol;
        for (const b of colliders) {
          if (!compte(b, mondeComplet)) continue;
          if (
            chevaucheAPlat(b, px, pz) &&
            (marchable(b, mondeComplet) || piedsY >= b.max.y - 1e-3) && nouveauY < b.max.y
          ) {
            dessus = dessus === null ? b.max.y : Math.max(dessus, b.max.y);
          }
        }
        if (dessus !== null) {
          // On vient de monter une marche : la caméra rattrape en douceur au lieu de sauter d'un coup.
          if (vitesseVerticale <= 0 && dessus > piedsY + 0.02 && dessus - piedsY <= MARCHE_MAX + 0.5) decalageMarche -= dessus - piedsY;
          nouveauY = dessus;
          vitesseVerticale = 0;
          auSol = true;
        }
      } else {
        // On monte : on se cogne la tête sous une boîte.
        for (const b of colliders) {
          if (!compte(b, mondeComplet)) continue;
          if (
            chevaucheAPlat(b, px, pz) &&
            piedsY + taille <= b.min.y + 1e-3 && nouveauY + taille > b.min.y
          ) {
            nouveauY = b.min.y - taille - EPS;
            vitesseVerticale = 0;
          }
        }
      }
      piedsY = nouveauY;

      // --- Hauteur des yeux (transition douce debout <-> accroupi) ---
      const cible = mort ? YEUX_MORT : glisse ? YEUX_GLISSADE : accroupi ? YEUX_ACCROUPI : YEUX_DEBOUT;
      hauteurYeux += (cible - hauteurYeux) * Math.min(1, 12 * dt);

      decalageMarche *= Math.exp(-14 * dt);
      if (Math.abs(decalageMarche) < 0.001) decalageMarche = 0;
      camera.position.y = piedsY + hauteurYeux + decalageMarche;
    },
  };
}
