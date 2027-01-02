// Battements de coeur quand la vie est basse (étape 77, Claude A) : sous SEUIL points de vie, un « boum-boum » revient régulièrement,
// de plus en plus vite quand la vie baisse. Rien quand on est en forme ou mort.
//   const c = createCoeur();   à chaque image :  if (c.maj(dt, vie, vivant)) son.jouer('coeur');
export const SEUIL = 30;
const PERIODE_LENTE = 1.1;   // secondes entre deux battements à 30 points de vie
const PERIODE_RAPIDE = 0.55; // à 1 point de vie

export function createCoeur() {
  let attente = 0;
  return {
    // Renvoie true au moment où il faut jouer un battement.
    maj(dt, vie, vivant = true) {
      if (!vivant || !(vie > 0) || vie > SEUIL) { attente = 0; return false; }
      attente -= dt;
      if (attente > 0) return false;
      attente = PERIODE_RAPIDE + (PERIODE_LENTE - PERIODE_RAPIDE) * Math.min(1, vie / SEUIL);
      return true;
    },
  };
}
