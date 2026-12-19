// Regard à la souris (vue première personne) avec Pointer Lock.
// yaw = tourner à gauche/droite, pitch = regarder en haut/en bas (en radians).
const SENSIBILITE = 0.002;
const PITCH_MAX = Math.PI / 2 - 0.01; // on ne peut pas se retourner la tête à l'envers

export function createLook(camera, canvas) {
  let yaw = 0;
  let pitch = 0;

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
    yaw -= e.movementX * SENSIBILITE;
    pitch -= e.movementY * SENSIBILITE;
    pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch));
    apply();
  });

  return {
    isLocked: () => document.pointerLockElement === canvas,
    getYaw: () => yaw,
    getPitch: () => pitch,
  };
}
