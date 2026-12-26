// Arme de mêlée (Claude A) : on appuie sur V, un coup de couteau devant soi, tout de suite, sans changer d'arme.
// Si les mains sont vides (touche X), c'est un coup de poing : moins fort, mais le bras part plus vite.
//   const m = createMelee(game, { son, onHit, estRange });
//   m.attaquer(position, direction)  → true si le coup part (false s'il faut attendre)
//   m.update(dt);  m.reset();  m.estEnTrain()
// Pas de tir à distance : on touche le PLUS PROCHE ennemi vivant dans un cône devant soi, à PORTEE mètres au plus.
import * as THREE from 'three';

export const PORTEE = 2.2;            // mètres, depuis les yeux
export const DEMI_ANGLE = 0.7;        // radians (≈ 40° de chaque côté du regard)
export const DEGATS_COUTEAU = 55;     // deux coups tuent un bot (100 points de vie)
export const DEGATS_POING = 25;       // quatre coups
export const DELAI_COUTEAU = 0.55;    // secondes entre deux coups
export const DELAI_POING = 0.38;
const DUREE_COUTEAU = 0.26;           // durée de l'animation
const DUREE_POING = 0.2;
const RAYON_ENNEMI = 0.4;             // un ennemi est un cylindre : on compte son épaisseur
const ECART_VERTICAL = 1.9;           // au-dessus ou au-dessous des yeux, on ne frappe pas

// Le couteau : lame grise + manche noir, posé devant la caméra (coin droit). Masqué hors animation.
function fabriquerCouteau() {
  const g = new THREE.Group();
  const lame = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.26), new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.6, roughness: 0.35 }));
  lame.position.z = -0.17;
  const manche = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.12), new THREE.MeshStandardMaterial({ color: 0x1b1b1b }));
  g.add(lame, manche);
  g.visible = false;
  return g;
}

export function createMelee(game, { son, onHit, estRange } = {}) {
  const couteau = fabriquerCouteau();
  game.camera.add(couteau);
  const vers = new THREE.Vector3();
  let attente = 0;       // secondes avant le prochain coup
  let anim = 0;          // secondes écoulées dans l'animation (0 = pas de coup en cours)
  let duree = DUREE_COUTEAU;
  let poing = false;

  // Le plus proche ennemi vivant dans le cône de frappe, ou null
  function cible(position, direction) {
    let meilleur = null, dMin = Infinity;
    for (const e of game.enemies?.list ?? []) {
      if (!e.alive || !e.object3D) continue;
      const p = e.object3D.position;
      const dx = p.x - position.x, dz = p.z - position.z;
      const distH = Math.hypot(dx, dz);
      if (distH > PORTEE + RAYON_ENNEMI) continue;
      const hauteur = p.y + 1 - position.y; // le centre du corps par rapport aux yeux
      if (Math.abs(hauteur) > ECART_VERTICAL) continue;
      // angle entre le regard (à plat) et l'ennemi ; tout près de soi on frappe même un peu de côté
      const hx = Math.hypot(direction.x, direction.z) || 1;
      const cos = distH < 0.6 ? 1 : (dx * direction.x + dz * direction.z) / (distH * hx);
      if (Math.acos(Math.max(-1, Math.min(1, cos))) > DEMI_ANGLE) continue;
      const d = Math.hypot(distH, hauteur);
      if (d < dMin) { dMin = d; meilleur = e; }
    }
    return meilleur;
  }

  function attaquer(position, direction) {
    if (attente > 0) return false;
    poing = !!estRange?.();
    attente = poing ? DELAI_POING : DELAI_COUTEAU;
    duree = poing ? DUREE_POING : DUREE_COUTEAU;
    anim = 1e-4;
    couteau.visible = !poing; // les poings existent déjà (mains vides), seul le couteau est à montrer
    son?.jouer('coup');
    const e = cible(position, direction);
    if (e) {
      const degats = poing ? DEGATS_POING : DEGATS_COUTEAU;
      const p = e.object3D.position;
      e.takeDamage(degats, { source: 'player', zone: 'torse', melee: true });
      son?.jouer('coup_touche');
      onHit?.(e, !e.alive, { degats, zone: 'torse', point: { x: p.x, y: p.y + 1.1, z: p.z } });
    }
    return true;
  }

  // Animation : le couteau part de la droite et balaie vers la gauche (rotation + glissement), puis disparaît
  function update(dt) {
    if (attente > 0) attente = Math.max(0, attente - dt);
    if (anim <= 0) return;
    anim += dt;
    const t = Math.min(1, anim / duree);
    if (t >= 1) { anim = 0; couteau.visible = false; return; }
    const balayage = Math.sin(t * Math.PI);                 // 0 → 1 → 0
    couteau.position.set(0.28 - 0.42 * t, -0.2 + 0.08 * balayage, -0.38 - 0.12 * balayage);
    couteau.rotation.x = -0.3 * balayage; couteau.rotation.y = 0.9 - 1.8 * t; couteau.rotation.z = -0.5 + 0.9 * t;
  }

  return {
    attaquer, update,
    estEnTrain: () => anim > 0,
    reset() { attente = 0; anim = 0; couteau.visible = false; },
    couteau,
  };
}
