// Déplacement : Z Q S D (position des touches, AZERTY), Espace = saut, C = accroupi.
// Collisions : le joueur est une boîte (0,6 m de large) qui ne traverse pas
// les `colliders` du monde (des THREE.Box3 fournis par B, voir CONTRACT.md).
// Le sol y = 0 est toujours présent, même si B ne fournit pas de sol.
const VITESSE_MARCHE = 5;      // mètres par seconde
const VITESSE_ACCROUPI = 2.5;
const GRAVITE = 20;            // mètres par seconde au carré
const VITESSE_SAUT = 7;        // donne un saut d'environ 1,2 m
const RAYON = 0.3;             // demi-largeur du joueur
const TAILLE_DEBOUT = 1.8;     // hauteur de la boîte du joueur
const TAILLE_ACCROUPI = 1.2;
const YEUX_DEBOUT = 1.7;       // hauteur des yeux au-dessus des pieds
const YEUX_ACCROUPI = 1.1;
const YEUX_MORT = 0.4;         // la caméra tombe près du sol
const EPS = 1e-4;

const TOUCHES = {
  avant: 'KeyW',   // Z sur AZERTY
  arriere: 'KeyS', // S
  gauche: 'KeyA',  // Q sur AZERTY
  droite: 'KeyD',  // D
  saut: 'Space',
  accroupi: 'KeyC',
};

export function createMovement(camera, look, solY = 0, world = { colliders: [] }) {
  const enfoncees = new Set();

  let piedsY = solY;           // hauteur des pieds
  let vitesseVerticale = 0;
  let auSol = true;
  let accroupi = false;
  let mort = false;            // mort : plus de déplacement, la caméra tombe au sol
  let hauteurYeux = YEUX_DEBOUT;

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

  const pressee = (nom) => (enfoncees.has(TOUCHES[nom]) ? 1 : 0);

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
  function toucheQuelqueChose(x, y, z, h) {
    return world.colliders.some((b) => chevauche(b, x, y, z, h));
  }

  return {
    isCrouching: () => accroupi,
    isDead: () => mort,
    setDead(valeur) {
      mort = valeur;
    },
    // Remet le joueur debout, vivant, aux pieds du point donné.
    reset(x, y, z) {
      mort = false;
      accroupi = false;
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

      // --- Accroupi : on ne se relève pas s'il y a un plafond au-dessus ---
      const veutEtreAccroupi = actif && pressee('accroupi') === 1;
      if (veutEtreAccroupi) {
        accroupi = true;
      } else if (accroupi) {
        const x = camera.position.x;
        const z = camera.position.z;
        if (!toucheQuelqueChose(x, piedsY, z, TAILLE_DEBOUT)) accroupi = false;
      }
      const taille = accroupi ? TAILLE_ACCROUPI : TAILLE_DEBOUT;

      // --- Déplacement à plat, un axe après l'autre (on glisse le long des murs) ---
      let dx = 0;
      let dz = 0;
      if (actif) {
        const avance = pressee('avant') - pressee('arriere');
        const cote = pressee('droite') - pressee('gauche');
        if (avance !== 0 || cote !== 0) {
          const yaw = look.getYaw();
          let x = -Math.sin(yaw) * avance + Math.cos(yaw) * cote;
          let z = -Math.cos(yaw) * avance - Math.sin(yaw) * cote;
          const longueur = Math.hypot(x, z); // pas plus vite en diagonale
          const vitesse = accroupi ? VITESSE_ACCROUPI : VITESSE_MARCHE;
          dx = (x / longueur) * vitesse * dt;
          dz = (z / longueur) * vitesse * dt;
        }
      }

      let px = camera.position.x + dx;
      let pz = camera.position.z;
      for (const b of colliders) {
        if (chevauche(b, px, piedsY, pz, taille)) {
          px = dx > 0 ? b.min.x - RAYON - EPS : b.max.x + RAYON + EPS;
        }
      }
      pz += dz;
      for (const b of colliders) {
        if (chevauche(b, px, piedsY, pz, taille)) {
          pz = dz > 0 ? b.min.z - RAYON - EPS : b.max.z + RAYON + EPS;
        }
      }
      camera.position.x = px;
      camera.position.z = pz;

      // --- Saut et gravité (verticalement) ---
      if (actif && auSol && pressee('saut') === 1) {
        vitesseVerticale = VITESSE_SAUT;
      }
      vitesseVerticale -= GRAVITE * dt;
      let nouveauY = piedsY + vitesseVerticale * dt;
      auSol = false;

      if (vitesseVerticale <= 0) {
        // On descend : on se pose sur le sol y = 0 ou sur le dessus d'une boîte.
        let dessus = null;
        if (nouveauY <= solY) dessus = solY;
        for (const b of colliders) {
          if (
            chevaucheAPlat(b, px, pz) &&
            piedsY >= b.max.y - 1e-3 && nouveauY < b.max.y
          ) {
            dessus = dessus === null ? b.max.y : Math.max(dessus, b.max.y);
          }
        }
        if (dessus !== null) {
          nouveauY = dessus;
          vitesseVerticale = 0;
          auSol = true;
        }
      } else {
        // On monte : on se cogne la tête sous une boîte.
        for (const b of colliders) {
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
      const cible = mort ? YEUX_MORT : accroupi ? YEUX_ACCROUPI : YEUX_DEBOUT;
      hauteurYeux += (cible - hauteurYeux) * Math.min(1, 12 * dt);

      camera.position.y = piedsY + hauteurYeux;
    },
  };
}
