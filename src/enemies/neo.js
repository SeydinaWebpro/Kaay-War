// Neo (le personnage du film Matrix) comme apparence des bots (étape 65, Claude A, dans le dossier de C).
// Même contrat que apparence.js : une promesse de { root, animator }, root regarde vers +Z, pieds à y = 0.
// Le fichier neo.glb est dans public/models/private/ (dossier qui n'est PAS sur GitHub) : s'il manque,
// la promesse échoue et apparence.js passe au personnage suivant.
// Animations dans le fichier : idle, walk, run, jump, climb, death.
// animator.update(dt, { speed })  : repos / marche / course selon la vitesse réelle
// animator.mourir()               : lance la chute (1,5 s), le bot reste ensuite allongé
// animator.dureeMort              : durée de la chute, en secondes
import * as THREE from 'three';

const FICHIER = './models/private/characters/neo.glb'; // chemin relatif : marche aussi sur GitHub Pages
const FONDU = 0.2;          // secondes de fondu entre deux animations
const WALK_NATURAL = 1.0;   // m/s : vitesse que l'animation « walk » fait parcourir (mesurée sur le fichier)
const RUN_NATURAL = 2.8;    // m/s : idem pour « run »
const ARRET = 0.3;          // en dessous (m/s) : à l'arrêt
const COURSE = 2.0;         // au-dessus (m/s) : il court

// Les bots tiennent une arme à deux mains : on plie les bras par-dessus l'animation (rotation autour de l'axe
// gauche-droite, négatif = bras vers l'avant, comme dans les animations du fichier).
const POSE_ARME = [
  ['RightArm', -75], ['RightForeArm', -40],
  ['LeftArm', -80], ['LeftForeArm', -55],
];

// Variantes de vêtements pour les bots (étape 68) : on remplace la texture de la chemise et du pantalon par une couleur unie, pour distinguer les bots.
// La première variante (null) garde les vêtements d'origine de Neo ; l'accueil (arme: false) la prend toujours.
const VARIANTES = [
  null,
  { shirt: 0x6b7f4f, pants: 0x3a4030 },   // kaki
  { shirt: 0x8a3b32, pants: 0x2a2a2e },   // rouge sombre
  { shirt: 0x3d5f8f, pants: 0x30343c },   // bleu
  { shirt: 0xc9b27a, pants: 0x5a4a38 },   // sable
  { shirt: 0x6a4a7f, pants: 0x2d2a33 },   // violet
];
let prochaineVariante = 0;

let partage = null; // { scene, clips } chargés une seule fois pour tous les bots
function charger() {
  if (!partage) {
    partage = (async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(FICHIER);
      return { scene: gltf.scene, clips: gltf.animations };
    })();
    partage.catch(() => { partage = null; }); // un échec ne bloque pas un nouvel essai
  }
  return partage;
}

// options.arme : false = sans arme ni bras pliés (l'accueil, lobby3d.js, pose lui-même le personnage et son arme).
export async function chargerNeo({ arme: avecArme = true } = {}) {
  const { scene, clips } = await charger();
  const { clone } = await import('three/addons/utils/SkeletonUtils.js');
  const root = clone(scene);
  root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); // le maillage animé sort de sa boîte d'origine
  const variante = avecArme ? VARIANTES[prochaineVariante++ % VARIANTES.length] : null;
  if (variante) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const teinte = variante[o.material?.name];
      if (teinte === undefined) return;
      o.material = o.material.clone(); // copie à nous : les autres Neo gardent leur couleur
      o.material.map = null; // les textures d'origine sont presque noires (≈ 11 % de luminosité) : une teinte multipliée ne se verrait pas
      o.material.color.setHex(teinte);
      o.material.needsUpdate = true;
    });
  }

  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const clip of clips) actions[clip.name] = mixer.clipAction(clip);
  for (const nom of ['idle', 'walk', 'run']) {
    if (!actions[nom]) throw new Error(`neo.glb : animation « ${nom} » absente`);
  }
  if (actions.death) {
    actions.death.setLoop(THREE.LoopOnce, 1);
    actions.death.clampWhenFinished = true;
  }

  const os = {};
  root.traverse((o) => { if (o.isBone) os[o.name] = o; });
  const rotations = !avecArme ? [] : POSE_ARME.filter(([nom]) => os[nom]).map(([nom, deg]) => [os[nom], new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(deg))]);

  // L'arme : une forme simple dans la main droite. Sa direction est recalculée à chaque image pour pointer droit
  // devant le bot, quelle que soit la pose du bras.
  const arme = new THREE.Group();
  const matArme = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6, metalness: 0.4 });
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.5), matArme);
  corps.position.set(0, 0, 0.12);
  const canon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.3), matArme);
  canon.position.set(0, 0.03, 0.5);
  arme.add(corps, canon);
  const main = avecArme ? (os.RightHand ?? null) : null;
  if (main) main.add(arme);

  let actuelle = null;
  let mort = false;
  const qMain = new THREE.Quaternion();
  const qRoot = new THREE.Quaternion();

  function jouer(nom, vitesseAnim = 1) {
    const action = actions[nom];
    action.timeScale = vitesseAnim;
    if (actuelle === action) return;
    action.reset().play();
    if (actuelle) actuelle.crossFadeTo(action, FONDU, false);
    actuelle = action;
  }

  jouer('idle');
  mixer.update(0); // la pose de repos est appliquée tout de suite (sans ça, Neo resterait en T tant qu'on ne l'anime pas)

  const animator = {
    dureeMort: actions.death ? actions.death.getClip().duration : 0,
    get mort() { return mort; },
    update(dt, { speed = 0, airborne = false } = {}) {
      if (!mort) {
        if (airborne && actions.jump) jouer('jump');
        else if (speed < ARRET) jouer('idle');
        else if (speed < COURSE) jouer('walk', THREE.MathUtils.clamp(speed / WALK_NATURAL, 0.6, 1.6));
        else jouer('run', THREE.MathUtils.clamp(speed / RUN_NATURAL, 0.7, 1.4));
      }
      mixer.update(dt);
      if (!mort) for (const [os1, q] of rotations) os1.quaternion.premultiply(q); // bras en position de tir
      if (main) { // l'arme pointe vers l'avant du bot
        main.getWorldQuaternion(qMain);
        root.getWorldQuaternion(qRoot);
        arme.quaternion.copy(qMain).invert().multiply(qRoot);
        if (mort) arme.visible = false; // elle « tombe » : on la cache plutôt que de la voir flotter
      }
    },
    mourir() {
      if (mort || !actions.death) return false;
      mort = true;
      actions.death.reset().play();
      if (actuelle) actuelle.crossFadeTo(actions.death, 0.1, false);
      actuelle = actions.death;
      return true;
    },
  };
  return { root, animator };
}
