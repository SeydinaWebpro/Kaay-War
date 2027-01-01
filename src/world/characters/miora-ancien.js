import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

// (Version pour Kaay War : peut créer plusieurs personnages, chacun avec ses propres animations.)
// Vitesses de référence pour choisir entre marche et course (m/s). La vitesse réelle du personnage est donnée à update().
const WALK_SPEED = 1.6;
const RUN_SPEED = 3.6;

// Le personnage fourni par la plateforme Miora : un seul maillage rattaché à un squelette de 28 os,
// avec sa texture, et des animations enregistrées (repos, marche, course, saut).
// Les fichiers sont dans public/models/ :
//   noam.fbx          le personnage (et l'animation de repos), sans texture intégrée
//   noam_texture.jpg  sa texture (2048 x 2048)
//   anim_walk.fbx, anim_run.fbx, anim_jump.fbx   les animations (squelette seul)

const MODELS = './models/private/characters/'; // chemin relatif : marche aussi sur GitHub Pages
const SCALE = 0.01;          // le fichier est en centimètres, le jeu en mètres
const FADE = 0.2;            // durée du fondu entre deux animations (secondes)

// Vitesse à laquelle chaque animation fait avancer le personnage « naturellement » (mesurée sur les fichiers).
// Le jeu accélère ou ralentit l'animation pour que les pieds ne glissent pas sur le sol.
const WALK_NATURAL = 1.05;   // m/s
const RUN_NATURAL = 2.8;     // m/s

// Le saut : on ne garde que la première impulsion de l'animation (le fichier en contient plusieurs).
const JUMP_FPS = 60;
const JUMP_FROM = 0.1;       // secondes : juste avant le décollage
const JUMP_TO = 0.8;         // secondes : l'atterrissage (durée utile : 0,7 s, comme le saut du jeu)

// Posture : on plie des os par-dessus l'animation en cours (angles en radians).
// Un angle positif envoie le haut du corps vers l'avant et une jambe vers l'arrière (rotation autour de l'axe gauche-droite).
//  - « accroupi » : valeur pour « complètement accroupi » (touche C)
//  - « fixe » : toujours appliqué. Les animations de la plateforme penchent la tête de 22° à 34° vers l'avant :
//    on la redresse pour que le personnage regarde devant lui.
const CROUCH_HIP = 1.1;      // cuisses vers l'avant
const CROUCH_KNEE = 2.1;     // genoux pliés (le pied reste à plat : la cheville compense)
const CROUCH_LEAN = 0.35;    // buste penché vers l'avant, réparti sur le dos ; la tête se redresse de moitié
const HEAD_UP_NECK = -0.2;   // redressement du cou
const HEAD_UP_HEAD = -0.15;  // redressement de la tête
const POSTURE_BONES = [
  // [os, angle accroupi, angle fixe] : les parents d'abord
  ['LeftUpLeg', -CROUCH_HIP, 0], ['RightUpLeg', -CROUCH_HIP, 0],
  ['LeftLeg', CROUCH_KNEE, 0], ['RightLeg', CROUCH_KNEE, 0],
  ['LeftFoot', CROUCH_HIP - CROUCH_KNEE, 0], ['RightFoot', CROUCH_HIP - CROUCH_KNEE, 0],
  ['Spine', CROUCH_LEAN * 0.45, 0], ['Spine1', CROUCH_LEAN * 0.35, 0], ['Spine2', CROUCH_LEAN * 0.2, 0],
  ['Neck', -CROUCH_LEAN * 0.5, HEAD_UP_NECK], ['Head', -CROUCH_LEAN * 0.5, HEAD_UP_HEAD],
];

const RUN_THRESHOLD = (WALK_SPEED + RUN_SPEED) / 2; // au-dessus : on court
const MOVING = 0.3;          // en dessous (m/s) : on est à l'arrêt

const clamp = THREE.MathUtils.clamp;

// Les fichiers sont chargés une seule fois, même pour 20 personnages ; chacun en reçoit une copie.
let sharedAssets = null;
function loadAssets() {
  if (!sharedAssets) {
    sharedAssets = (async () => {
      const loader = new FBXLoader();
      const [source, walk, run, jump, texture] = await Promise.all([
        loader.loadAsync(MODELS + 'noam.fbx'),
        loader.loadAsync(MODELS + 'anim_walk.fbx'),
        loader.loadAsync(MODELS + 'anim_run.fbx'),
        loader.loadAsync(MODELS + 'anim_jump.fbx'),
        new THREE.TextureLoader().loadAsync(MODELS + 'noam_texture.jpg'),
      ]);

      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;

      // Ombrage « à bandes », comme NOAM : cohérent avec le style du jeu
      const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
      ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
      ramp.needsUpdate = true;
      // DoubleSide : sous les bras, la peau se plie quand les bras bougent et certains triangles se retournent ;
      // avec une seule face affichée, on verrait à travers le personnage à cet endroit.
      const material = new THREE.MeshToonMaterial({ map: texture, gradientMap: ramp, side: THREE.DoubleSide });
      return { source, walk, run, jump, material };
    })();
    sharedAssets.catch(() => { sharedAssets = null; }); // en cas d'échec, un nouvel essai sera possible
  }
  return sharedAssets;
}

// Renvoie { root, animator : { update(dt, { speed, airborne, crouch }), isAnimating() } }.
// root regarde vers +Z et a ses pieds à y = 0 ; hauteur environ 1,84 m.
export async function loadMioraCharacter() {
  const { source, walk, run, jump, material } = await loadAssets();
  const model = cloneSkinned(source);

  const bones = {};
  const postureNames = POSTURE_BONES.map(([name]) => name);
  model.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) {
      o.material = material;
      o.frustumCulled = false; // la boîte englobante est celle de la pose de départ : on ne la fait pas confiance
    }
  });
  for (const name of ['Hips', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', ...postureNames]) {
    if (!bones[name]) throw new Error('os manquant dans noam.fbx : ' + name);
  }

  model.scale.setScalar(SCALE);
  const root = new THREE.Group();
  root.add(model);

  // Animations
  const idleClip = source.animations[0];
  const jumpFull = jump.animations[0];
  const jumpClip = THREE.AnimationUtils.subclip(jumpFull, 'jump', Math.round(JUMP_FROM * JUMP_FPS), Math.round(JUMP_TO * JUMP_FPS), JUMP_FPS);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {
    idle: mixer.clipAction(idleClip),
    walk: mixer.clipAction(walk.animations[0]),
    run: mixer.clipAction(run.animations[0]),
    jump: mixer.clipAction(jumpClip),
  };
  actions.jump.setLoop(THREE.LoopOnce, 1);
  actions.jump.clampWhenFinished = true;

  // Pose de départ : repos, pieds posés au sol (le bas du modèle à la hauteur 0)
  actions.idle.play();
  mixer.update(0);
  root.updateMatrixWorld(true);

  // Sens du personnage : les pointes de pied doivent être devant les chevilles (vers +Z, comme NOAM).
  // Sinon on le retourne d'un demi-tour : il marcherait à reculons.
  const toe = new THREE.Vector3();
  const ankle = new THREE.Vector3();
  let facing = 0;
  for (const side of ['Left', 'Right']) {
    bones[side + 'ToeBase'].getWorldPosition(toe);
    bones[side + 'Foot'].getWorldPosition(ankle);
    root.worldToLocal(toe);
    root.worldToLocal(ankle);
    facing += toe.z - ankle.z;
  }
  if (facing < 0) {
    model.rotation.y = Math.PI;
    root.updateMatrixWorld(true);
  }

  const box = new THREE.Box3().setFromObject(root, true);
  model.position.y = -box.min.y;
  root.updateMatrixWorld(true);

  // Hauteur de référence des chevilles quand le personnage est debout au repos (dans le repère de root, en mètres)
  const tmp = new THREE.Vector3();
  const ankleHeight = () => {
    root.updateMatrixWorld(true);
    let low = Infinity;
    for (const name of ['LeftFoot', 'RightFoot']) {
      bones[name].getWorldPosition(tmp);
      root.worldToLocal(tmp);
      low = Math.min(low, tmp.y);
    }
    return low - model.position.y; // sans le décalage de calage
  };
  const referenceAnkle = ankleHeight();
  const baseY = model.position.y;

  // --- Machine à états : repos / marche / course / saut ---
  let state = 'idle';
  let fading = 0;      // temps restant de fondu
  let settled = true;  // vrai : repos atteint, le mixeur est en pause (la scène ne se redessine plus)
  let groundShift = 0; // correction de hauteur (m) pour que le pied le plus bas touche le sol

  function enter(next) {
    if (next === state) return;
    const from = actions[state];
    const to = actions[next];
    to.reset();
    to.enabled = true;
    to.setEffectiveWeight(1);
    to.fadeIn(FADE).play();
    from.fadeOut(FADE);
    state = next;
    fading = FADE;
  }

  // --- Posture (accroupi, tête relevée) : on plie des os par-dessus la pose de l'animation ---
  const postureBones = POSTURE_BONES.map(([name, crouchAngle, fixedAngle]) => ({
    bone: bones[name], crouchAngle, fixedAngle, saved: new THREE.Quaternion(),
  }));
  const sideAxis = new THREE.Vector3();
  const qRoot = new THREE.Quaternion();
  const qParent = new THREE.Quaternion();
  const qParentInverse = new THREE.Quaternion();
  const qTurn = new THREE.Quaternion();
  let postureApplied = false; // vrai : les os portent encore la posture de l'image précédente
  let lastCrouch = 0;

  function restoreBones() {
    for (const c of postureBones) c.bone.quaternion.copy(c.saved);
    postureApplied = false;
  }

  // Fait tourner chaque os de (angle fixe + angle accroupi x amount) autour de l'axe gauche-droite du personnage.
  // On part des parents vers les enfants : la rotation d'un os déplace tout ce qui est en dessous.
  function applyPosture(amount) {
    const eased = amount * amount * (3 - 2 * amount); // départ et arrivée en douceur
    root.getWorldQuaternion(qRoot);
    sideAxis.set(1, 0, 0).applyQuaternion(qRoot);
    for (const c of postureBones) {
      c.saved.copy(c.bone.quaternion);
      c.bone.parent.updateWorldMatrix(true, false);
      c.bone.parent.getWorldQuaternion(qParent);
      qParentInverse.copy(qParent).invert();
      qTurn.setFromAxisAngle(sideAxis, c.fixedAngle + c.crouchAngle * eased);
      // rotation locale = parent⁻¹ · tour · parent · rotation locale
      c.bone.quaternion.premultiply(qParent).premultiply(qTurn).premultiply(qParentInverse);
    }
    postureApplied = true;
    lastCrouch = amount;
  }

  applyPosture(0); // tête relevée dès la pose de départ

  function update(dt, { speed = 0, airborne = false, crouch = 0 } = {}) {
    let wanted = 'idle';
    if (airborne) wanted = 'jump';
    else if (speed > RUN_THRESHOLD) wanted = 'run';
    else if (speed > MOVING) wanted = 'walk';

    // Au repos, immobile et debout (ou accroupi sans changement) : rien à faire
    const crouching = crouch > 0 || lastCrouch > 0;
    if (settled && wanted === 'idle' && !crouching) return;
    settled = false;

    // On retire la posture de l'image précédente : l'animation repart de sa vraie pose
    if (postureApplied) restoreBones();

    // Une fois le saut terminé au sol, on repart sur la bonne animation même si l'état n'a pas changé
    enter(wanted);

    // Le rythme des pas suit la vitesse réelle : pas de glissement
    actions.walk.timeScale = clamp(speed / WALK_NATURAL, 0.5, 2.2);
    actions.run.timeScale = clamp(speed / RUN_NATURAL, 0.6, 2.0);

    mixer.update(dt);
    if (fading > 0) fading = Math.max(0, fading - dt);
    applyPosture(crouch);

    // Au sol : on descend ou on remonte le modèle pour que le pied le plus bas touche exactement le sol
    // (les animations ne font pas bouger le bassin en hauteur). En l'air : la physique du jeu décide.
    const target = airborne ? 0 : referenceAnkle - ankleHeight();
    groundShift += (target - groundShift) * (1 - Math.exp(-25 * dt));
    model.position.y = baseY + groundShift;

    if (state === 'idle' && fading === 0) {
      settled = true; // on fige la pose de repos : plus aucun calcul tant qu'on ne bouge pas
    }
  }

  const isAnimating = () => !settled;

  return { root, animator: { update, isAnimating } };
}
