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
  // ombres : ?ombres=1 les force, ?ombres=0 les coupe ; sans rien, elles sont ACTIVES sur les petites cartes (ctx.ombresParDefaut) et coupées sur les grandes (PC faible)
  const option = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ombres') : null;
  const ombres = option === '1' || (option !== '0' && !!ctx.ombresParDefaut);
  const r = jeuCarte.renderer;
  if (r) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; if (r.shadowMap) r.shadowMap.enabled = ombres; }
  if (ombres) { soleil.castShadow = true; soleil.shadow.mapSize.set(1024, 1024); soleil.shadow.bias = -0.002; soleil.shadow.normalBias = 0.12; const c = soleil.shadow.camera; c.left = c.bottom = -60; c.right = c.top = 60; c.far = 300; }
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
// ---------- fenêtres traversables (étape 66, Claude A ; fichier de B, à relire quand il reviendra) ----------
// Une fenêtre est une vraie ouverture dans le mur : un appui (boîte basse, 0,9 m) et un linteau, rien entre les deux.
// - Le joueur l'enjambe avec Espace (src/player/enjambee.js) : il lit world.fenetres.
// - Les bots la traversent en marchant : l'appui est marqué « appui » (boîte ignorée par les bots) et son dessus est un plancher.
export const FENETRE = { l: 1.4, appui: 0.9, haut: 2.1 };
// Découpe un mur (de a à b, le long de son axe) autour d'ouvertures de largeur l centrées en "centres".
// Renvoie { pleins: [[a, b], ...], trous: [[a, b], ...] }.
export function decouperMur(a, b, centres, l = FENETRE.l) {
  const trous = [...centres].sort((u, v) => u - v).map((c) => [c - l / 2, c + l / 2]);
  const pleins = [];
  let debut = a;
  for (const [t0, t1] of trous) { if (t0 > debut + 1e-6) pleins.push([debut, t0]); debut = t1; }
  if (b > debut + 1e-6) pleins.push([debut, b]);
  return { pleins, trous };
}
// Marque la dernière boîte ajoutée comme appui de fenêtre et pose un plancher dessus (x0..x1, z0..z1 : son emprise, y : son dessus).
export function marquerAppui(ctx, x0, z0, x1, z1, y) {
  const b = ctx.colliders[ctx.colliders.length - 1];
  if (b) b.appui = true;
  plancher(ctx, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y);
}
// Linteau de fenêtre : une boîte pour les balles et la vue seulement (pas dans la grille de collision de B : un bot debout sur l'appui
// aurait la tête dans le linteau et serait repoussé hors de la fenêtre). Marquée « appui » : les bots l'ignorent.
export function solideLinteau(ctx, x0, z0, x1, z1, yMin, yMax) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
  const boite = new THREE.Box3(new THREE.Vector3(a, yMin, c), new THREE.Vector3(b, yMax, d));
  boite.appui = true;
  ctx.colliders.push(boite);
}
// Inscrit la fenêtre dans le registre du monde : (x, z) = milieu du mur, (nx, nz) = normale (unitaire, d'un côté ou de l'autre), e = épaisseur du mur.
export function enregistrerFenetre(ctx, x, z, nx, nz, e, yBase = 0) {
  if (!ctx.fenetres) return;
  ctx.fenetres.push({ x, z, nx, nz, e, l: FENETRE.l, appui: yBase + FENETRE.appui, haut: yBase + FENETRE.haut });
}
// Inscrit une porte dans le registre (les bots l'empruntent, voir enemies/navigation.js) : (x, z) = milieu de la porte, (nx, nz) = normale unitaire.
export function enregistrerPorte(ctx, x, z, nx, nz) {
  ctx.portes?.push({ x, z, nx, nz });
}
// Cadre clair autour d'une ouverture, du côté extérieur : parent (groupe local), centre (cx, cz) sur la face extérieure, axe 'x' si le mur est
// perpendiculaire à x (fenêtre dans un mur latéral), 'z' sinon ; sens = +1 / -1 (côté extérieur).
const matCadre = matCouleur(0xe6e0d2);
export function cadreFenetre(parent, cx, cz, axe, sens, yBase = 0) {
  const { l, appui, haut } = FENETRE, ep = 0.08, pr = 0.12, hc = haut - appui;
  const barre = (w, h, dy, dl) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(axe === 'x' ? pr : w, h, axe === 'x' ? w : pr), matCadre);
    m.position.set(axe === 'x' ? cx + sens * pr / 2 : cx + dl, yBase + dy, axe === 'x' ? cz + dl : cz + sens * pr / 2);
    parent.add(m);
  };
  barre(l + 2 * ep, ep, appui - ep / 2, 0);          // en bas
  barre(l + 2 * ep, ep, haut + ep / 2, 0);           // en haut
  barre(ep, hc, appui + hc / 2, -l / 2 - ep / 2);    // côté
  barre(ep, hc, appui + hc / 2, l / 2 + ep / 2);     // côté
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
  if (o.plein) { // bâtiment fermé : une seule boîte pleine (un seul obstacle), pas d'intérieur : économise les collisions
    const matP = mur.texture ? materiauTexture(mur.texture, mur.couleur ?? 0xffffff, Math.max(W, D), H, mur.metres ?? 3) : matCouleur(mur.couleur ?? 0xb9ad98);
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), matP); m.position.set(0, H / 2, 0); g.add(m);
    const [x0, z0] = monde(-W / 2, -D / 2), [x1, z1] = monde(W / 2, D / 2);
    solide(ctx, x0, z0, x1, z1, y, y + H);
    if (o.porte !== null) { const p = new THREE.Mesh(new THREE.PlaneGeometry((o.porte?.l ?? 1.1), (o.porte?.h ?? 2.2)), matCouleur(0x4a3a2a)); p.position.set(o.porte?.dec ?? 0, (o.porte?.h ?? 2.2) / 2, D / 2 + 0.03); g.add(p); } // porte dessinée, fermée
    const t0 = o.toit ?? { type: 'pignon' };
    if (t0.type === 'pignon') {
      const th = t0.h ?? 2, rm = t0.texture ? materiauTexture(t0.texture, t0.couleur ?? 0xffffff, 6, 6, 4, { side: THREE.DoubleSide }) : matCouleur(t0.couleur ?? 0x8a4a3a, { side: THREE.DoubleSide });
      const toit0 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), [rm, matCouleur(mur.couleur ?? 0xb9ad98), matCouleur(mur.couleur ?? 0xb9ad98)]);
      toit0.rotation.x = -Math.PI / 2; toit0.scale.set((W + 0.8) / Math.sqrt(3), D + 0.8, th / 1.5); toit0.position.y = H + th / 3; g.add(toit0);
    }
    g.position.set(x, y, z); g.rotation.y = a; ctx.scene.add(g);
    return { groupe: g, interieur: monde(0, 0), porteMonde: null };
  }
  const matMur = (w, h) => (mur.texture ? materiauTexture(mur.texture, mur.couleur ?? 0xffffff, w, h, mur.metres ?? 3, { side: THREE.DoubleSide }) : matCouleur(mur.couleur ?? 0xb9ad98, { side: THREE.DoubleSide }));
  const pan = (lx0, lz0, lx1, lz1, yMin, yMax, appui = false) => {
    const w = Math.abs(lx1 - lx0), d = Math.abs(lz1 - lz0), h = yMax - yMin;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matMur(Math.max(w, d), h));
    m.position.set((lx0 + lx1) / 2, yMin + h / 2, (lz0 + lz1) / 2); g.add(m);
    const [wx0, wz0] = monde(lx0, lz0), [wx1, wz1] = monde(lx1, lz1);
    if (appui === 'linteau') solideLinteau(ctx, wx0, wz0, wx1, wz1, y + yMin, y + yMax);
    else {
      solide(ctx, wx0, wz0, wx1, wz1, y + yMin, y + yMax);
      if (appui) marquerAppui(ctx, wx0, wz0, wx1, wz1, y + yMax); // appui de fenêtre : les bots le franchissent
    }
  };
  pan(-W / 2, -D / 2, W / 2, -D / 2 + E, 0, H);                  // fond
  // Côtés : avec de vraies fenêtres (étape 66) quand le bâtiment en a (voir plus bas), sinon pleins.
  const avecFen = o.fenetres !== false && H >= 2.6 && D >= 4.5;
  const centresFen = avecFen ? [-D / 4, D / 4].filter((c) => Math.abs(c) >= 1) : [];
  for (const sg of [-1, 1]) {
    const x0 = sg < 0 ? -W / 2 : W / 2 - E, x1 = sg < 0 ? -W / 2 + E : W / 2;
    const { pleins, trous } = decouperMur(-D / 2, D / 2, centresFen);
    for (const [a0, a1] of pleins) pan(x0, a0, x1, a1, 0, H);
    for (const [a0, a1] of trous) {
      pan(x0, a0, x1, a1, 0, FENETRE.appui, true);                // appui
      pan(x0, a0, x1, a1, FENETRE.haut, H, 'linteau');             // linteau
      const [mx, mz] = monde(sg * (W / 2 - E / 2), (a0 + a1) / 2);
      enregistrerFenetre(ctx, mx, mz, sg * ca, -sg * sa, E, y);
      cadreFenetre(g, sg * (W / 2), (a0 + a1) / 2, 'x', sg);
    }
  }
  if (porte) {
    const dec = porte.dec ?? 0, a0 = dec - porte.l / 2, a1 = dec + porte.l / 2;
    { const [px, pz] = monde(dec, D / 2 - E / 2); enregistrerPorte(ctx, px, pz, sa, ca); }   // (étape 66) pour les chemins des bots
    pan(-W / 2, D / 2 - E, a0, D / 2, 0, H);                      // façade, à gauche de la porte
    pan(a1, D / 2 - E, W / 2, D / 2, 0, H);                       // façade, à droite
    if (porte.h < H) pan(a0, D / 2 - E, a1, D / 2, porte.h, H);   // linteau
  } else pan(-W / 2, D / 2 - E, W / 2, D / 2, 0, H);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * E, D - 2 * E), matCouleur(o.sol ?? 0x7a6a55));
  sol.rotation.x = -Math.PI / 2; sol.position.y = 0.03; g.add(sol);
  if (o.fenetres !== false && !avecFen) { // petit bâtiment : fenêtres dessinées seulement (rectangles sombres collés sur les murs)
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

// ---------- maillage de boîtes (pour les cartes en blocs) ----------
// Toutes les boîtes d'un même matériau sont fusionnées en UN seul objet : une carte entière en quelques appels de dessin
// (important pour la petite carte graphique). Chaque boîte a sa couleur (teinte l'image), l'image est répétée tous les « echelle » mètres.
export class MaillageBoites {
  constructor(echelle = 4) { this.echelle = echelle; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.col = new THREE.Color(); this.nbTriangles = 0; }
  ajouter(x0, y0, z0, x1, y1, z1, couleur = 0xffffff, dessous = y0 > 0.05) {
    this.col.set(couleur); const r = this.col.r ?? 1, g = this.col.g ?? 1, b = this.col.b ?? 1;
    const e = this.echelle;
    const faces = [
      [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], 0, 2],
      [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], 2, 1],
      [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], 2, 1],
      [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 0, 1],
      [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 0, 1],
    ];
    if (dessous) faces.push([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], 0, 2]);
    for (const [a, bq, c, d, nrm, ua, va] of faces) {
      const base = this.p.length / 3, sens = ((bq[0] - a[0]) * 0 + 0);
      // on vérifie le sens des triangles : la face doit regarder vers l'extérieur (même sens que la normale)
      const ux = bq[0] - a[0], uy = bq[1] - a[1], uz = bq[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const bon = cx * nrm[0] + cy * nrm[1] + cz * nrm[2] > 0;
      const quad = bon ? [a, bq, c, d] : [a, d, c, bq];
      for (const q of quad) { this.p.push(q[0], q[1], q[2]); this.n.push(nrm[0], nrm[1], nrm[2]); this.u.push(q[ua] / e, q[va] / e); this.c.push(r, g, b); }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); this.nbTriangles += 2;
      void sens;
    }
  }
  construire(materiau) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, materiau); m.frustumCulled = false; return m;
  }
}


// ---------- arbres (feuillage en images croisées + un tronc épais), un modèle répété ----------
const NOMS_ARBRES = ['couronne_1', 'couronne_2', 'couronne_a_clair', 'couronne_a_sombre', 'couronne_b_clair', 'couronne_b_sombre', 'couronne_a_automne', 'couronne_rose'];
function fusionDeux(a, b) {
  const g = new THREE.BufferGeometry();
  const pa = a.attributes.position.array, pb = b.attributes.position.array, ua = a.attributes.uv.array, ub = b.attributes.uv.array;
  const pos = new Float32Array(pa.length + pb.length); pos.set(pa); pos.set(pb, pa.length);
  const uv = new Float32Array(ua.length + ub.length); uv.set(ua); uv.set(ub, ua.length);
  const n = a.attributes.position.count, idx = [];
  for (const i of a.index.array) idx.push(i); for (const i of b.index.array) idx.push(i + n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// positions : [[x, z], ...] ; options : { rand, sol(x, z) = hauteur du terrain, hauteurMin = 5, hauteurMax = 9.5, collision = true }
export function semerArbres(ctx, positions, { rand = Math.random, sol = () => 0, hauteurMin = 5, hauteurMax = 9.5, collision = true } = {}) {
  const o = new THREE.Object3D(), troncs = [];
  NOMS_ARBRES.forEach((nom, v) => {
    const liste = positions.filter((_, i) => i % NOMS_ARBRES.length === v); if (!liste.length) return;
    const plan = new THREE.PlaneGeometry(1, 1); plan.translate(0, 0.5, 0); const croix = plan.clone(); croix.rotateY(Math.PI / 2);
    const mesh = new THREE.InstancedMesh(fusionDeux(plan, croix), new THREE.MeshLambertMaterial({ map: chargerTexture(nom + '.png', { miroir: false }), alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
    liste.forEach(([x, z], i) => {
      const haut = hauteurMin + rand() * (hauteurMax - hauteurMin), couronne = haut * 0.78, base = haut - couronne, h = sol(x, z), larg = couronne * (0.75 + rand() * 0.25);
      o.position.set(x, h + base, z); o.rotation.set(0, rand() * 3.14, 0); o.scale.set(larg, couronne, larg); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      troncs.push([x, z, h, base + couronne * 0.35, 0.16 + haut * 0.018]);
      if (collision) solide(ctx, x - 0.3, z - 0.3, x + 0.3, z + 0.3, h, h + haut * 0.8);
    });
    mesh.frustumCulled = false; ctx.scene.add(mesh);
  });
  const tronc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1, 1, 7), matCouleur(0x5b4129), troncs.length);
  troncs.forEach(([x, z, h, hh, r], i) => { o.position.set(x, h + hh / 2, z); o.rotation.set(0, 0, 0); o.scale.set(r, hh, r); o.updateMatrix(); tronc.setMatrixAt(i, o.matrix); });
  tronc.frustumCulled = false; ctx.scene.add(tronc);
}
