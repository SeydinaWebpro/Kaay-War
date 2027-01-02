// Retard de l'arme quand on tourne la caméra (étape 78, Claude A) : quand tu tournes vite, l'arme est un peu « en retard » puis rattrape, comme si elle avait du poids.
//   const b = creerBalancement();  const { ry, rx, px } = b.maj(dt, yaw, pitch);   // à chaque image ; yaw, pitch de la caméra (radians)
//   ry / rx : rotations à AJOUTER à l'arme ; px : petit décalage latéral (mètres)
const FORCE = 0.012;        // rotation par rad/s de vitesse de la caméra
const MAX = 0.06;           // rotation maximale (≈ 3,4°)
const DECALAGE = 0.015;     // décalage latéral maximal (m)
const RACCOURCI = 14;       // vitesse à laquelle l'arme rattrape la caméra (plus grand = plus raide)

const borne = (v, m) => Math.max(-m, Math.min(m, v));
const ecart = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export function creerBalancement() {
  let yawPrec = null, pitchPrec = 0, ry = 0, rx = 0;
  return {
    maj(dt, yaw, pitch) {
      if (yawPrec === null || !(dt > 0)) { yawPrec = yaw; pitchPrec = pitch; return { ry, rx, px: 0 }; }
      const vYaw = ecart(yaw, yawPrec) / dt, vPitch = (pitch - pitchPrec) / dt;
      yawPrec = yaw; pitchPrec = pitch;
      const cibleRy = borne(-vYaw * FORCE, MAX), cibleRx = borne(-vPitch * FORCE, MAX);
      const k = 1 - Math.exp(-RACCOURCI * dt);
      ry += (cibleRy - ry) * k; rx += (cibleRx - rx) * k;
      return { ry, rx, px: (ry / MAX) * DECALAGE };
    },
    // après une téléportation ou un respawn : repartir de zéro sans à-coup
    remettre() { yawPrec = null; ry = 0; rx = 0; },
  };
}
