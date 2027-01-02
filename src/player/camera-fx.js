// Mouvements de la caméra du joueur (étape 79, Claude A) : balancement de la tête en marchant, petit plongeon à l'atterrissage.
//   const fx = createCameraFx();
//   fx.atterrir(chute);                      // au retour au sol après une chute de `chute` mètres
//   fx.appliquer(camera, dt, { vitesse, auSol, accroupi, visee, actif });   // à la FIN de l'image du joueur
// La caméra est remise à sa vraie position par le mouvement à chaque image : on ne touche qu'à la hauteur (y) et au roulis (rotation.z),
// jamais à x, z ni à l'inclinaison (le regard et les tirs restent exacts). Si personne n'a remis la caméra en place, on retire d'abord notre décalage précédent.
const LONGUEUR_PAS = 2.4;   // mètres par pas (comme le bruit de pas)
const AMPLITUDE_Y = 0.016;  // mètres : montée/descente de la tête à pleine vitesse
const AMPLITUDE_ROULIS = 0.006; // radians (≈ 0,34°)
const VITESSE_PLEINE = 6;   // m/s
const DIP_MAX = 0.14;       // mètres : plongeon maximal à l'atterrissage
const RETOUR_DIP = 9;       // vitesse de retour du plongeon (1/s)

export function createCameraFx() {
  let distance = 0, dip = 0;
  let yEcrit = null, decalageY = 0;   // ce qu'on a écrit la dernière fois
  let rollEcrit = null;
  return {
    atterrir(chute = 0) {
      if (!(chute > 0.3)) return;
      dip = Math.max(dip, Math.min(DIP_MAX, 0.03 + chute * 0.035));
    },
    appliquer(camera, dt, { vitesse = 0, auSol = true, accroupi = false, visee = 0, actif = true } = {}) {
      // 1) annuler notre décalage précédent si le mouvement n'a pas réécrit la position
      if (yEcrit !== null && camera.position.y === yEcrit) camera.position.y -= decalageY;
      yEcrit = null; decalageY = 0;
      if (rollEcrit !== null && camera.rotation.z === rollEcrit) camera.rotation.z = 0;
      rollEcrit = null;
      dip *= Math.exp(-RETOUR_DIP * dt);
      if (dip < 0.0005) dip = 0;
      if (!actif) { distance = 0; dip = 0; return; }
      // 2) balancement en marchant (au sol seulement), presque supprimé en visée et accroupi
      const calme = (1 - 0.85 * Math.min(1, visee)) * (accroupi ? 0.5 : 1);
      const force = auSol ? Math.min(1, vitesse / VITESSE_PLEINE) * calme : 0;
      if (auSol) distance += vitesse * dt;
      const phase = (distance / LONGUEUR_PAS) * Math.PI * 2;
      const y = Math.sin(phase) * AMPLITUDE_Y * force - dip * (1 - 0.7 * Math.min(1, visee));
      const roulis = Math.sin(phase / 2) * AMPLITUDE_ROULIS * force;
      camera.position.y += y; decalageY = y; yEcrit = camera.position.y;
      camera.rotation.z = roulis; rollEcrit = roulis;
    },
    _etat: () => ({ dip, decalageY }),
  };
}
