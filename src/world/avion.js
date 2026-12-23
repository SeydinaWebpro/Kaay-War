// L'avion de largage de la bataille royale (Claude B). L'avion traverse l'île de part en part, en hauteur.
// Utilisation (par les modes de jeu, Claude C, et le joueur, Claude A) :
//   const avion = game.world.avion;
//   avion.lancer({ duree: 45 });      // l'avion décolle d'un bord de l'île et la traverse en 45 s (angle au hasard, ou { angle } en radians)
//   avion.enVol                       // true pendant le vol
//   avion.position                    // THREE.Vector3 : où est l'avion (y = altitude). Le joueur peut être placé ici pour « sauter ».
//   avion.direction                   // THREE.Vector3 horizontal unitaire : le cap de l'avion
//   avion.progression                 // 0 (départ) à 1 (arrivée)
//   avion.depart / avion.arrivee      // THREE.Vector3 : les deux bouts du trajet (pour dessiner la ligne sur la carte)
//   avion.arreter()                   // fait disparaître l'avion
//   avion.surFin(() => ...)           // appelée quand l'avion a fini de traverser l'île
// L'avion est une grande image (avion_cargo.png dans public/models/private/textures/) toujours tournée vers la caméra.
import * as THREE from 'three';

const ALTITUDE = 170;          // mètres
const ENVERGURE = 60;          // largeur de l'image en mètres (l'avion fait environ 40 m d'envergure, vu de loin)
const MARGE = 40;              // l'avion démarre et finit à cette distance au-delà du bord de l'île

export function createAvion(game, demiTaille = 190) {
  const position = new THREE.Vector3(0, ALTITUDE, 0);
  const direction = new THREE.Vector3(1, 0, 0);
  const depart = new THREE.Vector3();
  const arrivee = new THREE.Vector3();
  const etat = { enVol: false, temps: 0, duree: 45, progression: 0 };
  const fins = [];
  let sprite = null;
  let ratio = 1;

  const matiere = new THREE.SpriteMaterial({ transparent: true, fog: false, depthWrite: false });
  new THREE.TextureLoader().load('./models/private/textures/avion_cargo.png', (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    ratio = t.image.width / t.image.height;
    matiere.map = t;
    matiere.needsUpdate = true;
  }, undefined, (e) => console.warn('[avion] image absente :', e && e.message));
  sprite = new THREE.Sprite(matiere);
  sprite.visible = false;
  sprite.frustumCulled = false;
  game.scene.add(sprite);

  function lancer({ duree = 45, angle = Math.random() * Math.PI * 2, decalage = (Math.random() - 0.5) * demiTaille } = {}) {
    // la ligne passe à « decalage » mètres du centre, dans la direction « angle »
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const nx = -dz, nz = dx; // perpendiculaire
    const demi = demiTaille * 1.4142 + MARGE;
    depart.set(nx * decalage - dx * demi, ALTITUDE, nz * decalage - dz * demi);
    arrivee.set(nx * decalage + dx * demi, ALTITUDE, nz * decalage + dz * demi);
    direction.set(dx, 0, dz);
    etat.enVol = true; etat.temps = 0; etat.duree = Math.max(5, duree); etat.progression = 0;
    position.copy(depart);
    sprite.visible = true;
  }
  function arreter() { etat.enVol = false; sprite.visible = false; }
  function update(dt) {
    if (!etat.enVol) return;
    etat.temps += dt;
    etat.progression = Math.min(1, etat.temps / etat.duree);
    position.lerpVectors(depart, arrivee, etat.progression);
    sprite.position.copy(position);
    // l'image regarde vers la droite : on la retourne si l'avion file vers la gauche de l'écran
    const cam = game.camera;
    let droite = 1;
    if (cam && cam.matrixWorld && cam.matrixWorld.elements) {
      const e = cam.matrixWorld.elements; // premier axe = droite de la caméra
      droite = direction.x * e[0] + direction.z * e[2] >= 0 ? 1 : -1;
    }
    sprite.scale.set(ENVERGURE * droite, ENVERGURE / ratio, 1);
    if (etat.progression >= 1) {
      arreter();
      for (const f of fins) f();
    }
  }
  return {
    lancer, arreter, update,
    surFin: (f) => fins.push(f),
    get enVol() { return etat.enVol; },
    get progression() { return etat.progression; },
    position, direction, depart, arrivee,
  };
}
