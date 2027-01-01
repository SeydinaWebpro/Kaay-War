import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

// (Version pour Kaay War : peut créer plusieurs personnages, chacun avec ses propres animations.)
// Vitesses de référence pour choisir entre marche et course (m/s). La vitesse réelle du personnage est donnée à update().
const WALK_SPEED = 1.6;
const RUN_SPEED = 3.6;

// Le personnage du jeu (modélisé avec Meshy AI) : un seul maillage de 10 000 triangles rattaché à un squelette Mixamo de 52 os,
// avec sa texture (1024 px) et deux animations enregistrées (marche, course). Fichier : public/models/private/characters/heros.glb
// (l'ancien personnage est gardé dans miora-ancien.js). Au repos, on remet le squelette dans sa pose d'origine ; en l'air, on fige une foulée de course.
const MODELS = './models/private/characters/'; // chemin relatif : marche aussi sur GitHub Pages
const SCALE = 0.97;          // le modèle mesure 1,90 m ; le jeu garde ses 1,84 m
const FADE = 0.2;            // durée du fondu entre deux animations (secondes)

// Vitesse à laquelle chaque animation fait avancer le personnage « naturellement » (estimée sur les foulées).
// Le jeu accélère ou ralentit l'animation pour que les pieds ne glissent pas sur le sol.
const WALK_NATURAL = 1.3;    // m/s : vitesse de la marche enregistrée (mesurée sur les pas)
const RUN_NATURAL = 3.3;     // m/s : vitesse du « jog » enregistré (la course du jeu)
const SPRINT_NATURAL = 5.0;  // m/s : la course rapide enregistrée
const SPRINT_THRESHOLD = 4.6;
const JUMP_SPEED = 1.7;      // le saut enregistré dure 1,67 s : on l'accélère pour coller au saut du jeu (~0,9 s)
const LOOK_AFTER = 5;        // secondes d'immobilité avant de regarder à gauche puis à droite

const nettoyer = (nom) => String(nom).replace(/^mixamorig[:_]?/i, '');   // « mixamorigHips » -> « Hips »

// Posture : on plie des os par-dessus l'animation en cours (angles en radians).
// Un angle positif envoie le haut du corps vers l'avant et une jambe vers l'arrière (rotation autour de l'axe gauche-droite).
//  - « accroupi » : valeur pour « complètement accroupi » (touche C)
//  - « fixe » : toujours appliqué. Les animations de la plateforme penchent la tête de 22° à 34° vers l'avant :
//    on la redresse pour que le personnage regarde devant lui.
const CROUCH_HIP = 1.1;      // cuisses vers l'avant
const CROUCH_KNEE = 2.1;     // genoux pliés (le pied reste à plat : la cheville compense)
const CROUCH_LEAN = 0.35;    // buste penché vers l'avant, réparti sur le dos ; la tête se redresse de moitié
const HEAD_UP_NECK = 0;   // redressement du cou
const HEAD_UP_HEAD = 0;  // redressement de la tête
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

// Le fichier est chargé une seule fois, même pour 20 personnages ; chacun en reçoit une copie.
let sharedAssets = null;
function loadAssets() {
  if (!sharedAssets) {
    sharedAssets = (async () => {
      const gltf = await new GLTFLoader().loadAsync(MODELS + 'heros.glb');
      let texture = null;
      gltf.scene.traverse((o) => { if (o.isMesh && o.material?.map) texture = o.material.map; });
      if (texture) { texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; }
      // Ombrage « à bandes » : cohérent avec le style du jeu
      const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
      ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
      ramp.needsUpdate = true;
      // DoubleSide : sous les bras, la peau se plie et certains triangles se retournent
      const material = new THREE.MeshToonMaterial({ map: texture, gradientMap: ramp, side: THREE.DoubleSide });
      const clips = {};
      for (const c of gltf.animations) clips[c.name.toLowerCase()] = c;
      return { source: gltf.scene, clips, material };
    })();
    sharedAssets.catch(() => { sharedAssets = null; }); // en cas d'échec, un nouvel essai sera possible
  }
  return sharedAssets;
}

// Renvoie { root, animator : { update(dt, { speed, airborne, crouch, climb }), isAnimating(), attack(), play(nom) } }.
// root regarde vers +Z et a ses pieds à y = 0 ; hauteur environ 1,84 m.
// Animations (dans heros.glb) : Idle (repos), IdleLook (repos : regarde à gauche puis à droite), Walk, Jog (course), Run (course rapide),
// Jump (saut), Climb (grimper), Melee et SideKick (coups). Elles viennent de l'ancien personnage, recalées sur le squelette du nouveau.
export async function loadMioraCharacter() {
  const { source, clips, material } = await loadAssets();
  const model = cloneSkinned(source);

  const bones = {};
  const postureNames = POSTURE_BONES.map(([name]) => name);
  model.traverse((o) => {
    if (o.isBone) bones[nettoyer(o.name)] = o;
    if (o.isSkinnedMesh) {
      o.material = material;
      o.frustumCulled = false; // la boîte englobante est celle de la pose de départ : on ne la fait pas confiance
    }
  });
  for (const name of ['Hips', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', ...postureNames]) {
    if (!bones[name]) throw new Error('os manquant dans heros.glb : ' + name);
  }

  model.scale.setScalar(SCALE);
  const root = new THREE.Group();
  root.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const clip = (n) => clips[n.toLowerCase()];
  const actions = {};
  for (const [etat, nomClip] of [['idle', 'Idle'], ['look', 'IdleLook'], ['walk', 'Walk'], ['run', 'Jog'], ['sprint', 'Run'], ['jump', 'Jump'], ['climb', 'Climb'], ['melee', 'Melee'], ['kick', 'SideKick']]) {
    if (clip(nomClip)) actions[etat] = mixer.clipAction(clip(nomClip));
  }
  for (const e of ['look', 'jump', 'melee', 'kick']) if (actions[e]) { actions[e].setLoop(THREE.LoopOnce, 1); actions[e].clampWhenFinished = true; }
  if (actions.jump) actions.jump.timeScale = JUMP_SPEED;

  // Pose de départ : repos, pieds posés au sol (le bas du modèle à la hauteur 0)
  actions.idle.play();
  mixer.update(0);
  root.updateMatrixWorld(true);

  // Sens du personnage : les pointes de pied doivent être devant les chevilles (vers +Z).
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

  // --- Doigts : ils se referment sur l'arme (selon son épaisseur à l'endroit de la main), sinon main détendue ---
  // Le squelette a 15 os par main (pouce, index, majeur, annulaire, auriculaire : 3 phalanges). On plie chaque phalange autour de l'axe « vers la paume »,
  // calculé une fois sur la pose de repos (donc indépendant de l'orientation des os dans le fichier).
  const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];
  const CURL = { Index: [70, 85, 60], Middle: [75, 90, 65], Ring: [78, 92, 65], Pinky: [80, 92, 62], Thumb: [18, 28, 35] };   // degrés à fermeture complète
  const grips = [];
  {
    const wq = new THREE.Quaternion(), wp = new THREE.Vector3(), wp2 = new THREE.Vector3();
    root.updateMatrixWorld(true);
    for (const side of ['Left', 'Right']) {
      const hand = bones[side + 'Hand'], mid1 = bones[side + 'HandMiddle1'], idx1 = bones[side + 'HandIndex1'], pin1 = bones[side + 'HandPinky1'];
      if (!hand || !mid1 || !idx1 || !pin1) continue;
      const P = (b) => b.getWorldPosition(new THREE.Vector3());
      const along = P(mid1).sub(P(hand)).normalize();                 // vers le bout des doigts
      const across = P(idx1).sub(P(pin1)).normalize();                // de l'auriculaire vers l'index
      const normal = new THREE.Vector3().crossVectors(along, across).normalize();
      const hp = P(hand);
      if (normal.dot(new THREE.Vector3(-Math.sign(hp.x || 1), 0, 0)) < 0) normal.negate();   // la paume regarde vers le corps (bras le long du corps)
      const doigts = [];
      for (const f of FINGERS) for (let k = 1; k <= 3; k++) {
        const b = bones[side + 'Hand' + f + k];
        if (!b) continue;
        const child = bones[side + 'Hand' + f + (k + 1)] ?? null;
        const pos = P(b);
        const dir = child ? P(child).sub(pos).normalize() : along.clone();
        // axe de flexion = direction du doigt x normale de la paume (le doigt tourne vers la paume) ; pour le pouce la paume est tournée vers l'index
        const target = f === 'Thumb' ? across.clone().multiplyScalar(1).add(normal).normalize() : normal;
        const axisWorld = new THREE.Vector3().crossVectors(dir, target).normalize();
        b.parent.getWorldQuaternion(wq);
        const axisLocal = axisWorld.applyQuaternion(wq.invert());
        doigts.push({ bone: b, axis: axisLocal, rest: b.quaternion.clone(), max: THREE.MathUtils.degToRad(CURL[f][k - 1]) });
      }
      grips.push({ side, hand, mid1, doigts, curl: 0.22 });
    }
  }
  const qCurl = new THREE.Quaternion();
  function setCurl(g, c) {
    g.curl = c;
    for (const d of g.doigts) { qCurl.setFromAxisAngle(d.axis, d.max * c); d.bone.quaternion.copy(d.rest).premultiply(qCurl); }
  }
  for (const g of grips) setCurl(g, g.curl);   // main détendue par défaut

  // Épaisseur de l'arme à l'endroit de la main : plus elle est épaisse, moins les doigts se referment. On cherche l'arme (frère de root, dans le même groupe).
  const epaisseurArme = (g) => {
    const arme = root.parent?.children.find((o) => o !== root && !o.isLight && (() => { let m = false; o.traverse((x) => { if (x.isMesh) m = true; }); return m; })());
    if (!arme) return null;
    arme.updateWorldMatrix(true, true);
    const centre = g.mid1.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3(), box = new THREE.Box3();
    let n = 0;
    arme.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.distanceToSquared(centre) < 0.07 * 0.07) { box.expandByPoint(v); n++; } }
    });
    if (n < 6) return null;
    const size = box.getSize(new THREE.Vector3());
    return Math.max(0.015, Math.min(0.1, Math.min(size.x, size.y, size.z)));
  };
  const curlPourEpaisseur = (e) => (e == null ? 0.22 : e <= 0.025 ? 1 : e >= 0.09 ? 0.3 : 1 - (e - 0.025) / (0.09 - 0.025) * 0.7);
  let frames = 0;

  // --- Machine à états : repos / regard / marche / course / course rapide / saut / grimper / coups ---
  let state = 'idle';
  let groundShift = 0;   // correction de hauteur (m) pour que le pied le plus bas touche le sol
  let idleTime = 0;      // secondes d'immobilité (au bout de LOOK_AFTER : il regarde à gauche puis à droite)
  let busy = null;       // 'melee' / 'kick' : coup en cours (on ne l'interrompt pas)

  function enter(next) {
    if (next === state || !actions[next]) return;
    const from = actions[state];
    const to = actions[next];
    to.reset();
    to.enabled = true;
    to.setEffectiveWeight(1);
    to.fadeIn(FADE).play();
    from.fadeOut(FADE);
    state = next;
  }
  mixer.addEventListener('finished', (e) => {
    if (e.action === actions.look || e.action === actions.melee || e.action === actions.kick) { busy = null; idleTime = 0; enter('idle'); }
  });

  // --- Posture (accroupi) : on plie des os par-dessus la pose de l'animation ---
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
  function applyPosture(amount) {
    if (amount === 0 && lastCrouch === 0 && !postureBones.some((c) => c.fixedAngle !== 0)) return;
    const eased = amount * amount * (3 - 2 * amount);
    root.getWorldQuaternion(qRoot);
    sideAxis.set(1, 0, 0).applyQuaternion(qRoot);
    for (const c of postureBones) {
      c.saved.copy(c.bone.quaternion);
      c.bone.parent.updateWorldMatrix(true, false);
      c.bone.parent.getWorldQuaternion(qParent);
      qParentInverse.copy(qParent).invert();
      qTurn.setFromAxisAngle(sideAxis, c.fixedAngle + c.crouchAngle * eased);
      c.bone.quaternion.premultiply(qParent).premultiply(qTurn).premultiply(qParentInverse);
    }
    postureApplied = true;
    lastCrouch = amount;
  }

  function update(dt, { speed = 0, airborne = false, crouch = 0, climb = false } = {}) {
    let wanted = 'idle';
    if (climb) wanted = 'climb';
    else if (airborne) wanted = 'jump';
    else if (speed > SPRINT_THRESHOLD && actions.sprint) wanted = 'sprint';
    else if (speed > RUN_THRESHOLD) wanted = 'run';
    else if (speed > MOVING) wanted = 'walk';

    if (postureApplied) restoreBones(); // l'animation repart de sa vraie pose

    if (busy && wanted !== 'jump' && wanted !== 'climb') { /* un coup est en cours : on le laisse finir */ }
    else {
      busy = null;
      if (wanted === 'idle') {
        idleTime += dt;
        if (state === 'look') { /* il regarde autour de lui : on le laisse finir */ }
        else if (idleTime > LOOK_AFTER && actions.look) enter('look');
        else if (state !== 'idle' || idleTime <= LOOK_AFTER) enter('idle');
      } else { idleTime = 0; enter(wanted); }
    }

    // Le rythme des pas suit la vitesse réelle : pas de glissement
    if (actions.walk) actions.walk.timeScale = clamp(speed / WALK_NATURAL, 0.5, 2.2);
    if (actions.run) actions.run.timeScale = clamp(speed / RUN_NATURAL, 0.6, 2.0);
    if (actions.sprint) actions.sprint.timeScale = clamp(speed / SPRINT_NATURAL, 0.6, 1.6);

    mixer.update(dt);
    applyPosture(crouch);
    frames++;
    if (frames === 8 || frames === 40 || frames === 150) for (const g of grips) setCurl(g, curlPourEpaisseur(epaisseurArme(g)));   // la pose de l'arme se met en place dans les premières images

    // Au sol : on descend ou on remonte le modèle pour que le pied le plus bas touche exactement le sol.
    const target = airborne || climb ? 0 : referenceAnkle - ankleHeight();
    groundShift += (target - groundShift) * (1 - Math.exp(-25 * dt));
    model.position.y = baseY + groundShift;
  }

  // Un coup de poing (« melee ») ou de pied (« kick ») : joué une fois, puis retour au repos.
  function attack(type = 'melee') {
    if (!actions[type]) return;
    busy = type; idleTime = 0;
    if (state === type) actions[type].reset();
    enter(type);
  }
  const play = (nom) => attack(nom);
  const isAnimating = () => true;   // le repos lui-même est animé (respiration, regard)

  return { root, animator: { update, isAnimating, attack, play } };
}
