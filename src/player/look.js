// Regard à la souris (vue première personne) avec Pointer Lock.
// yaw = tourner à gauche/droite, pitch = regarder en haut/en bas (en radians).
const SENSIBILITE = 0.002;
export const SENSIBILITE_MIN = 0.2;  // réglage du joueur (menu) : multiplicateur de la sensibilité normale
export const SENSIBILITE_MAX = 3;
const PITCH_MAX = Math.PI / 2 - 0.01; // on ne peut pas se retourner la tête à l'envers

export function createLook(camera, canvas) {
  let yaw = 0;
  let pitch = 0;
  let facteur = 1; // 1 = normal ; plus petit en visée (le zoom ralentit la souris)
  let reglage = 1; // choisi par le joueur dans les réglages (1 = normal)

  camera.rotation.order = 'YXZ'; // d'abord tourner autour de Y, puis monter/descendre
  apply();

  function apply() {
    camera.rotation.set(pitch, yaw, 0);
  }

  // Un clic sur le jeu capture la souris.
  canvas.addEventListener('click', () => {
    if (document.pointerLockElement !== canvas) canvas.requestPointerLock();
  });

  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvas) return;
    yaw -= e.movementX * SENSIBILITE * facteur * reglage;
    pitch -= e.movementY * SENSIBILITE * facteur * reglage;
    pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch));
    apply();
  });

  return {
    isLocked: () => document.pointerLockElement === canvas,
    getYaw: () => yaw,
    getPitch: () => pitch,
    setFacteur: (f) => { facteur = f; },
    // Réglage du joueur : multiplicateur entre SENSIBILITE_MIN et SENSIBILITE_MAX (1 = normal)
    setReglage: (v) => { reglage = Math.max(SENSIBILITE_MIN, Math.min(SENSIBILITE_MAX, Number(v) || 1)); return reglage; },
    getReglage: () => reglage,
    // À appeler depuis un clic (le navigateur l'exige) : capture la souris pour jouer.
    lock: () => { if (document.pointerLockElement !== canvas) canvas.requestPointerLock(); },
    unlock: () => { if (document.pointerLockElement === canvas) document.exitPointerLock?.(); },
  };
}
