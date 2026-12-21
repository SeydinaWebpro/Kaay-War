// Visite de la Grande Île (Claude B) : une page à part, sans joueur ni ennemis, pour regarder la carte de haut.
// Ouvrir : http://localhost:5173/visite.html (le jeu normal reste sur index.html). Rien ici ne touche au code du jeu.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld } from './world/index.js';
import { SUN_DIRECTION } from './world/sky.js';

const canvas = document.getElementById('vue');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a7c4);
const vue = new THREE.PerspectiveCamera(60, 1, 0.5, 3500);
vue.position.set(0, 330, 380);

const controls = new OrbitControls(vue, canvas);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.02; // on ne passe pas sous le sol
controls.minDistance = 4;
controls.maxDistance = 900;
controls.listenToKeyEvents(window);
controls.keyPanSpeed = 25;

// Le monde croit parler au jeu : la « caméra » du jeu est le point regardé, pour que ciel, ombres et objets suivent.
const game = { scene, camera: { position: controls.target }, renderer, vueLibre: true, THREE };
const world = createWorld(game);
scene.fog = new THREE.Fog(0xb8cfe6, 700, 2600); // brume très lointaine : de haut, on voit toute l'île

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  vue.aspect = window.innerWidth / window.innerHeight;
  vue.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Boutons : [nom, point regardé, décalage de la caméra]
const LIEUX = [
  ["Vue d'ensemble", [0, 0, 0], [0, 330, 380]],
  ['Ville', [0, 0, 0], [0, 80, 120]],
  ['Forêt (nord)', [0, 0, -130], [0, 70, 110]],
  ['Port (est)', [150, 0, 0], [-90, 70, 60]],
  ['Base militaire (sud)', [0, 0, 158], [0, 60, -90]],
  ['Ferme (ouest)', [-130, 0, 10], [90, 60, 60]],
  ['Lac', [-130, 0, 140], [60, 40, 60]],
  ['Rochers', [140, 0, -145], [-60, 40, 60]],
];
const boutons = document.getElementById('boutons');
for (const [nom, cible, decalage] of LIEUX) {
  const b = document.createElement('button');
  b.textContent = nom;
  b.onclick = () => {
    controls.target.set(...cible);
    vue.position.set(cible[0] + decalage[0], decalage[1], cible[2] + decalage[2]);
  };
  boutons.appendChild(b);
}

// Soleil : la hauteur et la direction changent le ciel ET la lumière du monde (SUN_DIRECTION est lu à chaque image)
const hauteur = document.getElementById('hauteur');
const direction = document.getElementById('direction');
function soleil() {
  const h = (hauteur.value * Math.PI) / 180, a = (direction.value * Math.PI) / 180;
  SUN_DIRECTION.set(Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a)).normalize();
}
hauteur.oninput = direction.oninput = soleil;
{ // les curseurs partent de la position actuelle du soleil
  const h = Math.asin(SUN_DIRECTION.y), a = Math.atan2(SUN_DIRECTION.x, SUN_DIRECTION.z);
  hauteur.value = Math.round((h * 180) / Math.PI);
  direction.value = Math.round(((a * 180) / Math.PI + 360) % 360);
}

const horloge = new THREE.Clock();
function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.1);
  controls.update();
  world.update(dt);
  renderer.render(scene, vue);
  requestAnimationFrame(boucle);
}
boucle();
setTimeout(() => { document.getElementById('chargement').style.opacity = 0; }, 2500);
