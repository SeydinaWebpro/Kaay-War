// Ciel de la ville (Claude B) : dégradé bleu, soleil visible en haut du ciel, nuages qui dérivent lentement, brume légère au loin.
// Le ciel suit la caméra : on ne peut jamais l'atteindre. Rien ici n'a de collision.
import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(0.43, 0.8, 0.27).normalize(); // d'où vient la lumière (utilisée aussi par la lampe du soleil)
const HORIZON = 0xb8cfe6;   // couleur de l'horizon (aussi celle de la brume)
const ZENITH = 0x2f6fbf;    // bleu du haut du ciel
const DOME_RADIUS = 450;    // la caméra du jeu voit jusqu'à 500 m
const CLOUDS = 26;

// Dessine une petite image sur un canvas (soleil, nuage) : aucun fichier à charger.
function makeTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function glow(ctx, x, y, radius, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function createSky(game) {
  const { scene, camera } = game;
  scene.fog = new THREE.Fog(HORIZON, 150, 480);

  // Dôme : dégradé de l'horizon (clair) vers le haut (bleu)
  const geometry = new THREE.SphereGeometry(DOME_RADIUS, 32, 18);
  const position = geometry.attributes.position;
  const horizon = new THREE.Color(HORIZON), zenith = new THREE.Color(ZENITH), c = new THREE.Color();
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const t = Math.pow(Math.max(0, position.getY(i) / DOME_RADIUS), 0.55);
    c.copy(horizon).lerp(zenith, t);
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  scene.add(dome);

  // Soleil : disque lumineux avec un halo
  const sunTexture = makeTexture(256, 256, (ctx) => {
    glow(ctx, 128, 128, 128, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,250,225,1)'], [0.2, 'rgba(255,236,170,0.55)'], [0.5, 'rgba(255,225,150,0.14)'], [1, 'rgba(255,225,150,0)']]);
  });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTexture, fog: false, depthWrite: false, transparent: true }));
  sun.scale.set(150, 150, 1);
  sun.frustumCulled = false;
  scene.add(sun);

  // Nuages : 3 formes différentes, posées à 130-180 m de haut, qui avancent doucement
  const shapes = [11, 23, 37].map((seed) => makeTexture(256, 128, (ctx, w, h) => {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9; i++) {
      const r = 22 + rnd() * 26;
      glow(ctx, 50 + rnd() * (w - 100), h * 0.55 + (rnd() - 0.5) * 22, r, [[0, 'rgba(255,255,255,0.95)'], [0.55, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
    }
  }));
  let seed = 5;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const clouds = [];
  for (let i = 0; i < CLOUDS; i++) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: shapes[i % 3], fog: false, depthWrite: false, transparent: true, opacity: 0.85 }));
    const w = 90 + rand() * 90;
    cloud.scale.set(w, w * 0.4, 1);
    cloud.position.set((rand() - 0.5) * 600, 130 + rand() * 50, (rand() - 0.5) * 600);
    cloud.frustumCulled = false;
    cloud.userData.speed = 1.5 + rand() * 2.5; // m/s
    scene.add(cloud);
    clouds.push(cloud);
  }

  return {
    update(dt) {
      if (camera) {
        // (Claude A) Le dôme doit TOUJOURS tenir dans la distance de vue de la caméra (camera.far, réglée par chaque carte : ~300 m) ; sinon il est coupé en
        // cercle autour du centre de l'écran et on voit une énorme « bulle » bleue. On le rapetisse donc si besoin (invisible : il est à l'infini visuellement).
        const rayon = Math.min(DOME_RADIUS, Number.isFinite(camera.far) ? camera.far * 0.95 : DOME_RADIUS);
        dome.scale.setScalar(rayon / DOME_RADIUS);
        dome.position.copy(camera.position);
        const distSoleil = rayon * 0.9;
        sun.scale.set(150 * distSoleil / 400, 150 * distSoleil / 400, 1);   // même taille apparente à toute distance
        sun.position.copy(camera.position).addScaledVector(SUN_DIRECTION, distSoleil);
      }
      for (const cloud of clouds) {
        cloud.position.x += cloud.userData.speed * dt;
        if (cloud.position.x > 300) cloud.position.x = -300;
      }
    },
  };
}
