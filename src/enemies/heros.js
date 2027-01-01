// Le personnage principal (étape 69, Claude A, dans le dossier de C) : l'homme musclé, chauve, torse nu, créé avec Meshy (perso.glb).
// Il remplace Neo pour les bots et l'écran d'accueil. Même contrat que apparence.js : une promesse de { root, animator },
// root regarde vers +Z, pieds à y = 0 (hauteur 1,9 m). Le fichier est dans public/models/private/ (PAS sur GitHub) :
// s'il manque, la promesse échoue et apparence.js passe au personnage suivant.
// Animations du fichier : idle, walk, run, jump, death, climb, vault. Squelette de 52 os (doigts compris), noms sans préfixe (RightHand...).
// animator.update(dt, { speed, airborne })  : repos / marche / course / saut selon la vitesse réelle
// animator.mourir()                         : lance la chute (1,5 s), le bot reste ensuite allongé
// animator.dureeMort                        : durée de la chute, en secondes
import * as THREE from 'three';

const FICHIER = './models/private/characters/perso.glb'; // chemin relatif : marche aussi sur GitHub Pages
const FONDU = 0.2;          // secondes de fondu entre deux animations
const WALK_NATURAL = 1.7;   // m/s : vitesse que l'animation « walk » fait parcourir (mesurée sur le fichier : 1,73)
const RUN_NATURAL = 6.0;    // m/s : idem pour « run » (6,0)
const ARRET = 0.3;          // en dessous (m/s) : à l'arrêt
const COURSE = 3.6;         // au-dessus (m/s) : il court (les bots avancent à 3 m/s : ils marchent vite)

// Couleurs (sRGB). Le fichier n'a pas de couleur, seulement du relief (carte de normales) : la peau et le short sont colorés ici.
// Pour changer le teint ou le short de TOUS les bots, modifier la première ligne de VARIANTES.
const VARIANTES = [
  { peau: 0x8c593d, short: 0x1f2433 },   // teint et short d'origine (celui de l'accueil)
  { short: 0x6b7f4f },                    // kaki
  { short: 0x8a3b32 },                    // rouge sombre
  { peau: 0x6b4130, short: 0x3d5f8f },    // teint plus foncé, short bleu
  { peau: 0xb98a63, short: 0xc9b27a },    // teint plus clair, short sable
  { peau: 0x4a2e22, short: 0x6a4a7f },    // teint très foncé, short violet
];
let prochaineVariante = 0;

// Les bots tiennent une arme à deux mains. Rotations des bras par-dessus l'animation : [axe, degrés], appliquées dans l'ordre, dans les axes du
// MONDE du personnage au repos (x = gauche du personnage, y = haut, z = devant). Valeurs trouvées par calcul sur le squelette (mains près de la poitrine, coudes bas).
const POSE_ARME = {
  RightArm: [['x', -6.7], ['y', 59.2], ['z', 25.8]],
  RightForeArm: [['x', -74.7]],
  LeftArm: [['x', -37.6], ['y', -53.2], ['z', -5.6]],
  LeftForeArm: [['x', -59.9]],
};
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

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

// options.arme : false = sans arme ni bras pliés ni variante de couleur (l'accueil, lobby3d.js, pose lui-même le personnage et son arme).
export async function chargerHeros({ arme: avecArme = true } = {}) {
  const { scene, clips } = await charger();
  const { clone } = await import('three/addons/utils/SkeletonUtils.js');
  const root = clone(scene);
  root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); // le maillage animé sort de sa boîte d'origine

  // Couleurs : chaque personnage a ses propres copies des matériaux.
  const variante = avecArme ? VARIANTES[prochaineVariante++ % VARIANTES.length] : VARIANTES[0];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const liste = Array.isArray(o.material) ? o.material : [o.material];
    const copies = liste.map((m) => {
      const c = m.clone();
      const teinte = variante[c.name];
      if (teinte !== undefined) c.color.setHex(teinte);
      else if (c.name === 'peau' && VARIANTES[0].peau !== undefined) c.color.setHex(VARIANTES[0].peau);
      else if (c.name === 'short') c.color.setHex(VARIANTES[0].short);
      return c;
    });
    o.material = Array.isArray(o.material) ? copies : copies[0];
  });

  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const clip of clips) actions[clip.name] = mixer.clipAction(clip);
  for (const nom of ['idle', 'walk', 'run']) {
    if (!actions[nom]) throw new Error(`perso.glb : animation « ${nom} » absente`);
  }
  if (actions.death) {
    actions.death.setLoop(THREE.LoopOnce, 1);
    actions.death.clampWhenFinished = true;
  }

  const os = {};
  root.traverse((o) => { if (o.isBone) os[o.name] = o; });

  // Pose de tir : pour chaque os, q = Wp⁻¹ · D · Wp · Lr  (Wp : rotation du parent au repos, Lr : rotation locale au repos, D : la rotation voulue en axes du monde).
  const poseBras = [];
  if (avecArme) {
    root.updateMatrixWorld(true);
    for (const [nom, rotations] of Object.entries(POSE_ARME)) {
      const bone = os[nom];
      if (!bone?.parent) continue;
      const wp = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const d = new THREE.Quaternion();
      for (const [axe, deg] of rotations) d.premultiply(new THREE.Quaternion().setFromAxisAngle(AXES[axe], THREE.MathUtils.degToRad(deg)));
      const q = wp.clone().invert().multiply(d).multiply(wp).multiply(bone.quaternion);
      poseBras.push([bone, q.normalize()]);
    }
  }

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
  mixer.update(0); // la pose de repos est appliquée tout de suite (sans ça, le personnage resterait en pose A tant qu'on ne l'anime pas)

  const animator = {
    dureeMort: actions.death ? actions.death.getClip().duration : 0,
    get mort() { return mort; },
    update(dt, { speed = 0, airborne = false } = {}) {
      if (!mort) {
        if (airborne && actions.jump) jouer('jump');
        else if (speed < ARRET) jouer('idle');
        else if (speed < COURSE) jouer('walk', THREE.MathUtils.clamp(speed / WALK_NATURAL, 0.6, 2));
        else jouer('run', THREE.MathUtils.clamp(speed / RUN_NATURAL, 0.6, 1.4));
      }
      mixer.update(dt);
      if (!mort) for (const [bone, q] of poseBras) bone.quaternion.copy(q); // bras en position de tir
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
