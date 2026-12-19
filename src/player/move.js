// Déplacement : Z Q S D (position des touches, AZERTY), Espace = saut, C = accroupi.
// Pour l'instant le sol est un plan plat à la hauteur du point d'apparition
// (y = 0). Les collisions avec le monde de B viendront dans une étape à part.
const VITESSE_MARCHE = 5;      // mètres par seconde
const VITESSE_ACCROUPI = 2.5;
const GRAVITE = 20;            // mètres par seconde au carré
const VITESSE_SAUT = 7;        // donne un saut d'environ 1,2 m
const HAUTEUR_YEUX_DEBOUT = 1.7;
const HAUTEUR_YEUX_ACCROUPI = 1.1;

const TOUCHES = {
  avant: 'KeyW',   // Z sur AZERTY
  arriere: 'KeyS', // S
  gauche: 'KeyA',  // Q sur AZERTY
  droite: 'KeyD',  // D
  saut: 'Space',
  accroupi: 'KeyC',
};

export function createMovement(camera, look, solY = 0) {
  const enfoncees = new Set();

  let piedsY = solY;           // hauteur des pieds
  let vitesseVerticale = 0;
  let auSol = true;
  let hauteurYeux = HAUTEUR_YEUX_DEBOUT;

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

  return {
    isCrouching: () => pressee('accroupi') === 1,
    isOnGround: () => auSol,

    update(dt) {
      const actif = look.isLocked();
      const accroupi = actif && pressee('accroupi') === 1;

      // --- Déplacement à plat ---
      if (actif) {
        const avance = pressee('avant') - pressee('arriere');
        const cote = pressee('droite') - pressee('gauche');
        if (avance !== 0 || cote !== 0) {
          const yaw = look.getYaw();
          let x = -Math.sin(yaw) * avance + Math.cos(yaw) * cote;
          let z = -Math.cos(yaw) * avance - Math.sin(yaw) * cote;
          const longueur = Math.hypot(x, z); // pas plus vite en diagonale
          x /= longueur;
          z /= longueur;
          const vitesse = accroupi ? VITESSE_ACCROUPI : VITESSE_MARCHE;
          camera.position.x += x * vitesse * dt;
          camera.position.z += z * vitesse * dt;
        }
      }

      // --- Saut et gravité ---
      if (actif && auSol && pressee('saut') === 1) {
        vitesseVerticale = VITESSE_SAUT;
        auSol = false;
      }
      if (!auSol) {
        vitesseVerticale -= GRAVITE * dt;
        piedsY += vitesseVerticale * dt;
        if (piedsY <= solY) {
          piedsY = solY;
          vitesseVerticale = 0;
          auSol = true;
        }
      }

      // --- Hauteur des yeux (transition douce debout <-> accroupi) ---
      const cible = accroupi ? HAUTEUR_YEUX_ACCROUPI : HAUTEUR_YEUX_DEBOUT;
      hauteurYeux += (cible - hauteurYeux) * Math.min(1, 12 * dt);

      camera.position.y = piedsY + hauteurYeux;
    },
  };
}
