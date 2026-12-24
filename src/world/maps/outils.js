// Outils communs aux cartes (Claude B). Chaque carte construit TOUT dans un groupe : on peut donc la retirer entièrement
// (retirerCarte) et en charger une autre sans recharger la page.
import * as THREE from 'three';
import { createSky } from '../sky.js';

// La scène « de la carte » : un THREE.Group qui se comporte comme la scène (scene.add...), sauf que la brume (fog) va sur la vraie scène.
export function creerContexte(game) {
  const groupe = new THREE.Group();
  groupe.name = 'carte';
  game.scene.add(groupe);
  const scene = new Proxy(groupe, {
    set(cible, cle, valeur) { if (cle === 'fog') { game.scene.fog = valeur; return true; } cible[cle] = valeur; return true; },
    get(cible, cle) { if (cle === 'fog') return game.scene.fog; const v = cible[cle]; return typeof v === 'function' ? v.bind(cible) : v; },
  });
  const jeuCarte = Object.create(game);       // même jeu, mais game.scene = la scène de la carte
  jeuCarte.scene = scene;
  return { groupe, scene, jeuCarte };
}

// Enlève le groupe de la scène et libère la mémoire (géométries, matériaux, images).
export function retirerGroupe(game, groupe) {
  game.scene.remove(groupe);
  groupe.traverse((o) => {
    if (o.geometry && o.geometry.dispose) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const k of ['map', 'normalMap', 'alphaMap', 'emissiveMap']) if (m[k] && m[k].dispose) m[k].dispose();
      if (m.dispose) m.dispose();
    }
  });
}

// Ciel, soleil et lumière douce : léger (une seule lampe, ombres coupées sauf ?ombres=1).
export function creerAmbiance(ctx, { brumeDebut = 90, brumeFin = 260, force = 1 } = {}) {
  const { scene, jeuCarte } = ctx;
  const ciel = createSky(jeuCarte);                 // pose aussi la brume sur la vraie scène
  if (jeuCarte.scene.fog) { jeuCarte.scene.fog.near = brumeDebut; jeuCarte.scene.fog.far = brumeFin; }
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x666a58, 1.05 * force));
  const soleil = new THREE.DirectionalLight(0xfff2dd, 1.7 * force);
  soleil.position.set(80, 140, 50);
  const ombres = typeof location !== 'undefined' && new URLSearchParams(location.search).get('ombres') === '1';
  const r = jeuCarte.renderer;
  if (r) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; if (r.shadowMap) r.shadowMap.enabled = ombres; }
  if (ombres) { soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024); const c = soleil.shadow.camera; c.left = c.bottom = -60; c.right = c.top = 60; c.far = 300; }
  scene.add(soleil); scene.add(soleil.target);
  if (jeuCarte.camera) { jeuCarte.camera.far = Math.max(brumeFin + 40, 150); jeuCarte.camera.updateProjectionMatrix?.(); } // on ne dessine pas plus loin que la brume : moins de travail pour la carte graphique
  return {
    soleil, ciel,
    update(dt) {
      ciel.update(dt);
      const cam = jeuCarte.camera;                  // la lampe (et ses ombres) suit le joueur
      if (cam) { soleil.position.set(cam.position.x + 80, 140, cam.position.z + 50); soleil.target.position.set(cam.position.x, 0, cam.position.z); }
    },
  };
}

// Générateur de nombres au hasard avec « graine » : la carte est la même à chaque lancement.
export function aleatoire(graine = 1) {
  let s = graine >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export const lisse = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- textures (dossier privé public/models/private/textures/, livré seulement dans les ZIP) ----------
const _textures = new Map();
const _chargeur = () => new THREE.TextureLoader();
// Renvoie tout de suite une texture (qui se remplit quand l'image arrive). Si l'image manque : rien ne casse, la couleur du matériau reste.
export function chargerTexture(nom, { miroir = true } = {}) {
  if (_textures.has(nom)) return _textures.get(nom);
  const t = _chargeur().load('./models/private/textures/' + nom, undefined, undefined, () => {});
  t.wrapS = t.wrapT = miroir ? (THREE.MirroredRepeatWrapping ?? 1002) : (THREE.RepeatWrapping ?? 1000);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  _textures.set(nom, t);
  return t;
}
// Matériau avec une image répétée : « metres » = taille d'une répétition en mètres, (largeur, hauteur) = taille de la surface.
export function materiauTexture(nom, couleur, largeur, hauteur, metres = 4, opts = {}) {
  const base = chargerTexture(nom);
  const t = base.clone ? base.clone() : base;
  if (t !== base) { t.wrapS = base.wrapS; t.wrapT = base.wrapT; t.needsUpdate = true; if (base.image) t.image = base.image; }
  if (t.repeat && t.repeat.set) t.repeat.set(Math.max(0.1, largeur / metres), Math.max(0.1, hauteur / metres));
  return new THREE.MeshLambertMaterial({ color: couleur, map: t, ...opts });
}
export const matCouleur = (couleur, opts = {}) => new THREE.MeshLambertMaterial({ color: couleur, ...opts });

// ---------- obstacles ----------
// Ajoute un obstacle (boîte) : pour les balles, les bots et le joueur. yMin > 0 : par exemple un linteau au-dessus d'une porte.
export function solide(ctx, x0, z0, x1, z1, yMin, yMax) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
  ctx.colliders.push(new THREE.Box3(new THREE.Vector3(a, yMin, c), new THREE.Vector3(b, yMax, d)));
  ctx.collision.addBox(a, c, b, d, yMin, yMax);
}
// Sol plat sur lequel on marche (toit, plateforme, marche) à la hauteur y.
export function plancher(ctx, x0, z0, x1, z1, y) {
  ctx.collision.addFloor(x0, z0, x1, z0, x1, z1, y); ctx.collision.addFloor(x0, z0, x1, z1, x0, z1, y);
}
// Escalier droit : n marches de profondeur p, hauteur h, largeur l ; part de (x, z) vers (dx, dz) ; y0 = hauteur du bas.
export function escalier(ctx, x, z, dx, dz, n, h, p, l, y0 = 0, couleur = 0x8a7f70) {
  const mat = matCouleur(couleur);
  for (let k = 0; k < n; k++) {
    const cx = x + dx * (k + 0.5) * p, cz = z + dz * (k + 0.5) * p, w = dx ? p : l, d = dz ? p : l, haut = (k + 1) * h;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, haut, d), mat); m.position.set(cx, y0 + haut / 2, cz); ctx.scene.add(m);
    solide(ctx, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0, y0 + haut);
    plancher(ctx, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0 + haut);
  }
}

// ---------- bâtiment avec porte à taille humaine (on peut entrer) ----------
// o : { x, z, y=0, W, D, H=3, rot=0 (0, 90, 180, 270 : la porte est sur la face « avant », qui regarde +z avant rotation),
//       porte: { l=1.1, h=2.2, dec=0 } ou null (bâtiment plein), mur: { texture, couleur, metres }, toit: { type: 'pignon'|'plat'|null, h=2, couleur, texture },
//       sol: couleur, fenetres: true }
export function batiment(ctx, o) {
  const { x, z, y = 0, W, D, H = 3, rot = 0 } = o;
  const E = 0.3, a = (rot * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const porte = o.porte === undefined ? { l: 1.1, h: 2.2, dec: 0 } : o.porte;
  const mur = o.mur ?? {};
  const monde = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
  const g = new THREE.Group();
  const matMur = (w, h) => (mur.texture ? materiauTexture(mur.texture, mur.couleur ?? 0xffffff, w, h, mur.metres ?? 3, { side: THREE.DoubleSide }) : matCouleur(mur.couleur ?? 0xb9ad98, { side: THREE.DoubleSide }));
  const pan = (lx0, lz0, lx1, lz1, yMin, yMax, plein = true) => {
    const w = Math.abs(lx1 - lx0), d = Math.abs(lz1 - lz0), h = yMax - yMin;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matMur(Math.max(w, d), h));
    m.position.set((lx0 + lx1) / 2, yMin + h / 2, (lz0 + lz1) / 2); g.add(m);
    const [wx0, wz0] = monde(lx0, lz0), [wx1, wz1] = monde(lx1, lz1);
    solide(ctx, wx0, wz0, wx1, wz1, y + yMin, y + yMax);
  };
  pan(-W / 2, -D / 2, W / 2, -D / 2 + E, 0, H);                  // fond
  pan(-W / 2, -D / 2, -W / 2 + E, D / 2, 0, H);                  // côté gauche
  pan(W / 2 - E, -D / 2, W / 2, D / 2, 0, H);                    // côté droit
  if (porte) {
    const dec = porte.dec ?? 0, a0 = dec - porte.l / 2, a1 = dec + porte.l / 2;
    pan(-W / 2, D / 2 - E, a0, D / 2, 0, H);                      // façade, à gauche de la porte
    pan(a1, D / 2 - E, W / 2, D / 2, 0, H);                       // façade, à droite
    if (porte.h < H) pan(a0, D / 2 - E, a1, D / 2, porte.h, H);   // linteau
  } else pan(-W / 2, D / 2 - E, W / 2, D / 2, 0, H);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * E, D - 2 * E), matCouleur(o.sol ?? 0x7a6a55));
  sol.rotation.x = -Math.PI / 2; sol.position.y = 0.03; g.add(sol);
  if (o.fenetres !== false) { // fenêtres : rectangles sombres collés sur les murs (décor)
    const vitre = matCouleur(0x2c3a46);
    for (const sg of [-1, 1]) for (const lz of [-D / 4, D / 4]) {
      if (Math.abs(lz) < 1) continue;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), vitre); f.position.set(sg * (W / 2 + 0.02), 1.6, lz); f.rotation.y = sg * Math.PI / 2; g.add(f);
    }
  }
  const t = o.toit ?? { type: 'pignon' };
  if (t.type === 'plat') {
    const p = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, D + 0.6), matCouleur(t.couleur ?? 0x6a6a66)); p.position.set(0, H + 0.15, 0); g.add(p);
    const [x0, z0] = monde(-W / 2, -D / 2), [x1, z1] = monde(W / 2, D / 2);
    plancher(ctx, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y + H + 0.3);
  } else if (t.type === 'pignon') {
    const th = t.h ?? 2;
    const toitMat = t.texture ? materiauTexture(t.texture, t.couleur ?? 0xffffff, 6, 6, 4, { side: THREE.DoubleSide }) : matCouleur(t.couleur ?? 0x8a4a3a, { side: THREE.DoubleSide });
    const pignon = matMur(W, th);
    const toit = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), [toitMat, pignon, pignon]);
    toit.rotation.x = -Math.PI / 2; toit.scale.set((W + 0.8) / Math.sqrt(3), D + 0.8, th / 1.5); toit.position.y = H + th / 3; g.add(toit);
  }
  g.position.set(x, y, z); g.rotation.y = a;
  ctx.scene.add(g);
  return { groupe: g, interieur: monde(0, 0), porteMonde: porte ? monde(porte.dec ?? 0, D / 2 + 1.5) : null };
}
