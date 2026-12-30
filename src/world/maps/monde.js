// LA grande carte unique (Claude B) : île d'environ 1 km, terrain VIERGE : collines, forêt naturelle, plages. Rien d'autre pour l'instant :
// les secteurs (conteneurs, village, villes...) seront ajoutés un par un. La zone industrielle déjà faite est gardée à part (monde-conteneurs-sauvegarde.js, livrée dans le ZIP).
//  - Battle Royale : toute la carte.   - Classique : UN secteur (carte.secteurs) ; pour l'instant une clairière plate au centre.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { construireVillage, VILLAGE } from './secteur-village.js';
import { construirePort, PORT } from './secteur-port.js';
import { construireVille, VILLE1, VILLE2 } from './ville.js';
import { construireAeroport, AEROPORT } from './aeroport.js';
import { planifierRoutes } from './routes.js';
const INDUS = PORT;
const SITES = [VILLAGE, INDUS, VILLE1, VILLE2, AEROPORT];          // plateaux plats : village, port, villes
import { creerAmbiance, aleatoire, lisse, chargerTexture, solide } from './outils.js';

const H = 500;                     // demi-taille jouable (carte de 1 km)
export const info = { id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'] };

function bruit(x, z) { return Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) * 0.5 + Math.sin((x + z) * 0.047) * 0.5 + Math.sin(x * 0.31) * Math.sin(z * 0.27) * 0.25; }
const dist = (x, z) => Math.sqrt(Math.sqrt(x ** 4 + z ** 4));    // forme arrondie de l'île

// collines : [x, z, rayon, hauteur] — tirées une fois pour toutes (graine fixe), à l'écart de la clairière centrale
const COLLINES = (() => {
  const r = aleatoire(31415), l = [];
  while (l.length < 22) {
    const x = (r() * 2 - 1) * 400, z = (r() * 2 - 1) * 400;
    if (Math.hypot(x, z) < 110 || dist(x, z) > 400) continue;
    l.push([x, z, 80 + r() * 80, 6 + r() * 9]);
  }
  return l.filter(([x, z]) => !SITES.some((P) => P !== VILLAGE && P !== PORT && Math.hypot(x - P.cx, z - P.cz) < (P.rc ?? 260)));   // pas de colline sur les villes

})();
// ---- le cours d'eau : une rivière qui serpente d'ouest en est (de la mer à la mer), peu profonde (0,75 m au plus) : on la traverse à pied ----
const RIVIERE = (() => {
  const pts = [];
  for (let x = -H - 60; x <= H + 60; x += 8) pts.push([x, 175 * Math.sin(x / 290 + 0.5) + 45 * Math.sin(x / 95 + 2) + 40]);
  return pts;
})();
const LARG_EAU = 7.5, PROFONDEUR = 0.75;
// ---- le réseau routier (bitume « route_z.jpg ») : relie les secteurs entre eux et fait le tour de l'île ; traverse la rivière à gué ----
// (les tracés sont calculés par routes.js plus bas, une fois le relief connu)
const LARG_ROUTE = 7;
let ROUTES = [], NIV_ROUTES = [];
const CELL_R = 40, GRILLE_R = new Map();                                                         // segments rangés par cases de 40 m : recherche rapide
function versRoute(x, z) {
  let dm = 1e9, rm = 0, im = 0, tm = 0;
  const cx = Math.floor(x / CELL_R), cz = Math.floor(z / CELL_R);
  for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
    const l = GRILLE_R.get(a * 4001 + b); if (!l) continue;
    for (const [r, i, ax, az, bx, bz] of l) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - t * dx, z - az - t * dz);
      if (d < dm) { dm = d; rm = r; im = i; tm = t; }
    }
  }
  return { d: dm, r: rm, i: im, t: tm };
}
// distance à la rivière + indice du point le plus proche (projection sur les segments)
function versRiviere(x, z) {
  let dm = 1e9, im = 0, tm = 0;
  for (let i = 0; i < RIVIERE.length - 1; i++) {
    const [ax, az] = RIVIERE[i], [bx, bz] = RIVIERE[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d < dm) { dm = d; im = i; tm = t; }
  }
  return { d: dm, i: im, t: tm };
}
function terrainNaturel(x, z, dr) {
  let h = 1.4 * bruit(x * 0.35, z * 0.35) + 0.45 * bruit(x * 1.7 + 40, z * 1.7 - 11);                 // ondulations douces
  const fondVallee = lisse(40, 170, dr);                                                              // les collines s'écartent de la rivière (vallée)
  for (const [cx, cz, r, ht] of COLLINES) { const s = r / 2.2, d2 = (x - cx) ** 2 + (z - cz) ** 2; h += ht * fondVallee * Math.exp(-d2 / (2 * s * s)); }
  const d = dist(x, z);
  h = h * lisse(50, 130, Math.hypot(x, z)) + 0.4 * (1 - lisse(50, 130, Math.hypot(x, z)));              // clairière centrale presque plate
  h = h * (1 - 0.8 * lisse(H - 130, H - 40, d)) + 0.5;                                                  // reliefs adoucis près de la côte
  h += -1.6 * lisse(H - 50, H - 8, d) - 6 * lisse(H - 8, H + 30, d);                                    // plage puis mer
  return h;
}
// niveau du lit à chaque point de la rivière : un peu sous le terrain naturel (jamais sous -1,35 : on ne se noie pas)
const LIT = RIVIERE.map(([x, z]) => Math.max(-1.35, terrainNaturel(x, z, 1e9) - 1.0));
const LIT_LISSE = LIT.map((_, i) => { let t = 0, n = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j >= 0 && j < LIT.length) { t += LIT[j]; n++; } } return t / n; });
const surfaceEau = (i) => Math.max(-0.55, LIT_LISSE[i] + PROFONDEUR);
// tracés : entre les « portes » des secteurs (bout d'une rue de ville, bord du tarmac, rue du village...) — anneau autour de l'île + rayons depuis la clairière
const PORTES = {
  clN: [0, -70], clE: [70, 0], clS: [0, 70], clO: [-70, 0],
  v1S: [VILLE1.cx, VILLE1.cz + VILLE1.demiZ - 1], v1E: [VILLE1.cx + VILLE1.demiX - 1, VILLE1.cz + 30], v1O: [VILLE1.cx - VILLE1.demiX + 1, VILLE1.cz - 25],
  v2S: [VILLE2.cx + 8, VILLE2.cz + VILLE2.demiZ - 1], v2E: [VILLE2.cx + VILLE2.demiX - 1, VILLE2.cz + 26],
  aeO: [AEROPORT.cx - AEROPORT.demiX + 1, AEROPORT.cz + 20], aeS: [AEROPORT.cx + 141, AEROPORT.cz + AEROPORT.demiZ - 1],
  vilE: [VILLAGE.cx + 62, VILLAGE.cz - 28], vilO: [VILLAGE.cx - 62, VILLAGE.cz - 28], poE: [INDUS.cx + INDUS.demiX - 1, INDUS.cz],
};
const LIAISONS = [['v2E', 'v1O'], ['v1E', 'aeO'], ['aeS', 'vilE'], ['vilO', 'poE'], ['v2S', 'poE'], ['clN', 'v1S'], ['clE', 'aeO'], ['clS', 'vilE'], ['clO', 'poE']];
ROUTES = planifierRoutes({ hauteur: (x, z) => hauteurSansRoute(x, z).h, distRiviere: (x, z) => versRiviere(x, z).d, rects: [...SITES, { cx: 0, cz: 0, demiX: 70, demiZ: 70 }], H, portes: PORTES, liaisons: LIAISONS, largEau: LARG_EAU });
NIV_ROUTES = ROUTES.map((R) => { const n = R.map(([x, z]) => hauteurSansRoute(x, z).h); return n.map((_, i) => { let t = 0, c = 0; for (let k = -5; k <= 5; k++) if (n[i + k] !== undefined) { t += n[i + k]; c++; } return Math.max(0.3, t / c + 0.15); }); });   // niveau = terrain naturel lissé le long du tracé
ROUTES.forEach((R, r) => { for (let i = 0; i < R.length - 1; i++) { const [ax, az] = R[i], [bx, bz] = R[i + 1]; for (let a = Math.floor((Math.min(ax, bx)) / CELL_R); a <= Math.floor(Math.max(ax, bx) / CELL_R); a++) for (let b = Math.floor(Math.min(az, bz) / CELL_R); b <= Math.floor(Math.max(az, bz) / CELL_R); b++) { const k = a * 4001 + b; if (!GRILLE_R.has(k)) GRILLE_R.set(k, []); GRILLE_R.get(k).push([r, i, ax, az, bx, bz]); } } });
function hauteurSansRoute(x, z) {
  const r = versRiviere(x, z), h = terrainNaturel(x, z, r.d);
  const lit = LIT_LISSE[r.i] * (1 - r.t) + LIT_LISSE[r.i + 1] * r.t;
  const cible = lit + 1.7 * lisse(0, 12, r.d), w = 1 - lisse(10, 42, r.d);                              // lit puis berges douces
  return { h: h > cible ? h * (1 - w) + cible * w : h, dr: r.d };
}
export const hauteurNaturelle = (x, z) => hauteurSansRoute(x, z).h;
const dansVillage = (x, z, m = 0) => SITES.some((P) => Math.abs(x - P.cx) < P.demiX + m && Math.abs(z - P.cz) < P.demiZ + m);
// plateau plat du village : rectangle de niveau constant + 30 m de raccord
function plateauVillage(x, z, h) {
  for (const P of SITES) {
    const dd = Math.hypot(Math.max(0, Math.abs(x - P.cx) - P.demiX), Math.max(0, Math.abs(z - P.cz) - P.demiZ)), w = 1 - lisse(0, 30, dd);
    if (w > 0) h = h * (1 - w) + P.niveau * w;
  }
  {   // bassin du port : l'eau profonde devant le quai (bord vertical à lx = -65, habillé par le mur de quai)
    const lx = x - PORT.cx, lz = z - PORT.cz;
    if (lx < -64 && Math.abs(lz) < PORT.demiZ + 14) { const w = lisse(0, 4, -64 - lx) * (1 - lisse(0, 14, Math.abs(lz) - PORT.demiZ)); h = h * (1 - w) - 4.5 * w; }
  }
  return h;
}
export function hauteur(x, z) {
  const { h, dr } = hauteurSansRoute(x, z);
  const q = versRoute(x, z);
  if (q.d > LARG_ROUTE / 2 + 12 || dr < LARG_EAU + 14) return plateauVillage(x, z, h);                                          // pas de terrassement près de la rivière : la route passe à gué
  const niv = NIV_ROUTES[q.r][q.i] * (1 - q.t) + NIV_ROUTES[q.r][q.i + 1] * q.t, w = (1 - lisse(LARG_ROUTE / 2 + 1, LARG_ROUTE / 2 + 12, q.d)) * lisse(LARG_EAU + 14, LARG_EAU + 24, dr);
  return plateauVillage(x, z, h * (1 - w) + niv * w);
}

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(777);
  ctx.definirTerrain(hauteur);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 90, brumeFin: 260 });
  let courant = null;

  // --- terrain : maillage de 6 m, couleurs par sommet (sable, herbe variée, roche sur les pentes) ---
  {
    const L = H + 60, N = Math.round(2 * L / 6), g = new THREE.PlaneGeometry(L * 2, L * 2, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hauteur(x, z); pos.setY(i, h); uv.setXY(i, x / 9, z / 9);
      const pente = Math.hypot(hauteur(x + 3, z) - h, hauteur(x, z + 3) - h) / 3;
      const n1 = bruit(x * 0.7 + 9, z * 0.7), n2 = bruit(x * 0.13, z * 0.13 + 50);
      let r = 0.38 + 0.08 * n1, gr = 0.58 + 0.08 * n1 + 0.05 * n2, b = 0.22 + 0.04 * n1;                   // herbe
      if (n2 > 0.3) { r += 0.18 * (n2 - 0.3); gr += 0.03 * (n2 - 0.3); }                                    // herbe sèche par plaques
      const haut = lisse(14, 26, h); r += (0.5 - r) * haut * 0.35; gr += (0.55 - gr) * haut * 0.3;          // sommets un peu plus pâles
      const sable = lisse(0.2, -0.3, h); r += (0.86 - r) * sable; gr += (0.78 - gr) * sable; b += (0.56 - b) * sable;
      const fond = lisse(-0.7, -1.6, h); r += (0.5 - r) * fond; gr += (0.48 - gr) * fond; b += (0.38 - b) * fond;
      const rv = versRiviere(x, z).d; const berge = 1 - lisse(7, 15, rv); r += (0.74 - r) * berge; gr += (0.68 - gr) * berge; b += (0.5 - b) * berge;   // sable et galets au bord de l'eau
      const roche = lisse(0.38, 0.6, pente); r += (0.52 - r) * roche; gr += (0.5 - gr) * roche; b += (0.45 - b) * roche;
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_herbe2.jpg', { miroir: false }) })); sol.receiveShadow = true; scene.add(sol);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = -0.6; scene.add(eau);
    // rivière : ruban d'eau transparent qui suit le lit, avec un léger courant (la texture glisse le long du ruban)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c2 = cv.getContext('2d');
    c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, 128, 128);
    const rr = aleatoire(5); for (let k = 0; k < 70; k++) { c2.fillStyle = `rgba(${150 + rr() * 60 | 0},${190 + rr() * 50 | 0},${210 + rr() * 40 | 0},${0.25 + rr() * 0.35})`; const x = rr() * 128, y = rr() * 128, w = 8 + rr() * 26; c2.fillRect(x, y, w, 2); c2.fillRect(x - 128, y, w, 2); c2.fillRect(x + 128, y, w, 2); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const P = [], U = [], V = [], I = [];
    RIVIERE.forEach(([x, z], i) => {
      const [px, pz] = RIVIERE[Math.max(0, i - 1)], [nx, nz] = RIVIERE[Math.min(RIVIERE.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1, tx = (nx - px) / l, tz = (nz - pz) / l;
      const lw = LARG_EAU + 1.2 * Math.sin(i * 0.4), y = surfaceEau(i);
      P.push(x - tz * lw, y, z + tx * lw, x + tz * lw, y, z - tx * lw); U.push(i * 8 / 10, i * 8 / 10); V.push(0, 1);
      if (i) { const a0 = (i - 1) * 2; I.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    });
    const gr = new THREE.BufferGeometry(); gr.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gr.setAttribute('uv', new THREE.Float32BufferAttribute(U.flatMap((u, k) => [u, V[k]]), 2)); gr.setIndex(I); gr.computeVertexNormals();
    const matEau = new THREE.MeshStandardMaterial({ color: 0x5fa0b4, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.6, map: tex, side: THREE.DoubleSide, depthWrite: false });
    const riviere = new THREE.Mesh(gr, matEau); riviere.renderOrder = 2; scene.add(riviere); courant = tex;
    const B = H + 50;
    for (const [x0, z0, x1, z1] of [[-B, -B, B, -B + 1], [-B, B - 1, B, B], [-B, -B, -B + 1, B], [B - 1, -B, B, B]]) solide(ctx, x0, z0, x1, z1, -12, 60);   // barrière invisible au large
  }

  // --- nature, avec tes images : arbres (arbre_*.png), buissons (herbe_*.png), rochers (roche_*.png), bottes de foin (foin.jpg), route (route_z.jpg) ---
  const pris = [];                                                                                         // [x, z, rayon] : pour ne rien superposer
  const libre = (x, z, r) => !pris.some(([px, pz, pr]) => (px - x) ** 2 + (pz - z) ** 2 < (pr + r) ** 2);
  const pente = (x, z) => Math.hypot(hauteur(x + 2, z) - hauteur(x, z), hauteur(x, z + 2) - hauteur(x, z)) / 2;
  const dens = (x, z) => 0.5 + 0.5 * bruit(x * 0.02 + 5, z * 0.02 - 8) + 0.25 * bruit(x * 0.06, z * 0.06);
  const o = new THREE.Object3D();
  // Plans croisés instanciés : une image à 2 plans en croix, posée sur le sol. liste = [x, z, hauteur]
  function plans(nom, liste, ratio, { collision = 0 } = {}) {
    if (!liste.length) return;
    const geo = new THREE.BufferGeometry();                                                                // deux quadrilatères en croix, base en y = 0
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0, 0, 0, -.5, 0, 0, .5, 0, 1, .5, 0, 1, -.5], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: chargerTexture(nom, { miroir: false }), alphaTest: 0.5, side: THREE.DoubleSide }), liste.length);
    liste.forEach(([x, z, h], i) => {
      o.position.set(x, hauteur(x, z) - 0.05, z); o.rotation.set(0, rand() * Math.PI, 0); o.scale.set(h * ratio, h, h * ratio); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      if (collision) { const c = collision * h; solide(ctx, x - c, z - c, x + c, z + c, hauteur(x, z) - 0.2, hauteur(x, z) + h * 0.8); }
    });
    mesh.frustumCulled = false; scene.add(mesh);
  }
  const terrestre = (x, z) => hauteur(x, z) > 0.7 && !dansVillage(x, z, 12) && versRiviere(x, z).d > LARG_EAU + 3 && versRoute(x, z).d > LARG_ROUTE / 2 + 4;

  // arbres : massifs et clairières, jamais sur la plage ni les pentes raides ; chaque arbre est une photo avec son tronc
  const ESPECES = [['arbre_1.png', 3], ['arbre_2.png', 3], ['arbre_a_clair.png', 3], ['arbre_a_sombre.png', 3], ['arbre_b_clair.png', 2], ['arbre_b_sombre.png', 2], ['arbre_a_automne.png', 1], ['arbre_b_automne.png', 1], ['arbre_rose.png', 0.3]];
  const total = ESPECES.reduce((t, e) => t + e[1], 0), parEspece = ESPECES.map(() => []);
  for (let essais = 0, n = 0; n < 800 && essais < 30000; essais++) {
    const x = (rand() * 2 - 1) * (H - 30), z = (rand() * 2 - 1) * (H - 30);
    if (Math.hypot(x, z) < 60 || !terrestre(x, z) || rand() > dens(x, z) ** 2 || pente(x, z) > 0.7 || !libre(x, z, 2.2)) continue;
    let k = rand() * total, e = 0; while (k > ESPECES[e][1]) { k -= ESPECES[e][1]; e++; }
    parEspece[e].push([x, z, 8 + rand() * 6]); pris.push([x, z, 2.2]); n++;
  }
  ESPECES.forEach(([nom], e) => plans(nom, parEspece[e], 714 / 881, { collision: 0.035 }));

  // buissons (haies d'herbe_*.png) : près de l'eau, en lisière et dans les massifs
  const buissons = [[], [], []];
  for (let essais = 0, n = 0; n < 1100 && essais < 20000; essais++) {
    const x = (rand() * 2 - 1) * (H - 30), z = (rand() * 2 - 1) * (H - 30), dr = versRiviere(x, z).d;
    if (!terrestre(x, z) || (rand() > dens(x, z) * 0.9 + (dr < 40 ? 0.6 : 0)) || pente(x, z) > 0.6 || !libre(x, z, 1.1)) continue;
    buissons[n % 3].push([x, z, 1.4 + rand() * 1.3]); pris.push([x, z, 1.1]); n++;
  }
  buissons.forEach((l, i) => plans('herbe_' + (i + 1) + '.png', l, 238 / 169));

  // rochers : sur les pentes, les sommets et au bord de la rivière ; les gros bloquent le passage
  const ROCHES = [['roche_photo.png', 512 / 538, 3.5], ['roche_styl0.png', 150 / 219, 2.8], ['roche_styl1.png', 228 / 148, 1.8], ['roche_dalle.png', 371 / 205, 1.6]];
  const rochers = ROCHES.map(() => []);
  for (let essais = 0, n = 0; n < 160 && essais < 20000; essais++) {
    const x = (rand() * 2 - 1) * (H - 40), z = (rand() * 2 - 1) * (H - 40), dr = versRiviere(x, z).d;
    if (!terrestre(x, z) || Math.hypot(x, z) < 50) continue;
    if (rand() > 0.15 + 3 * pente(x, z) + (dr < 30 ? 0.5 : 0) || !libre(x, z, 2)) continue;
    const e = n % ROCHES.length; rochers[e].push([x, z, ROCHES[e][2] * (0.6 + rand() * 0.8)]); pris.push([x, z, 2]); n++;
  }
  ROCHES.forEach(([nom, ratio], e) => plans(nom, rochers[e], ratio, { collision: 0.2 }));

  // bottes de foin couchées (foin.jpg) : 6 petits tas dans des prés dégagés
  {
    const geo = new THREE.CylinderGeometry(0.9, 0.9, 1.4, 14);               // bottes rondes debout
    const bottes = [];
    for (let essais = 0, tas = 0; tas < 6 && essais < 4000; essais++) {
      const cx = (rand() * 2 - 1) * (H - 80), cz = (rand() * 2 - 1) * (H - 80);
      if (!terrestre(cx, cz) || Math.hypot(cx, cz) < 90 || pente(cx, cz) > 0.12 || dens(cx, cz) > 0.45 || !libre(cx, cz, 8)) continue;
      pris.push([cx, cz, 8]); tas++;
      for (let k = 0; k < 3 + Math.floor(rand() * 4); k++) { const x = cx + (rand() - 0.5) * 9, z = cz + (rand() - 0.5) * 9; if (terrestre(x, z)) bottes.push([x, z, rand() * Math.PI]); }
    }
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: chargerTexture('foin.jpg', { miroir: false }) }), Math.max(1, bottes.length));
    bottes.forEach(([x, z, a], i) => { o.position.set(x, hauteur(x, z) + 0.7, z); o.rotation.set(0, a, 0); o.scale.set(1, 1, 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); solide(ctx, x - 1, z - 1, x + 1, z + 1, hauteur(x, z) - 0.1, hauteur(x, z) + 1.5); });
    mesh.count = bottes.length; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  }

  // routes : rubans de bitume qui épousent le terrain (à gué dans la rivière), tous fusionnés en un seul objet
  {
    const P = [], U = [], I = [], t = chargerTexture('route_z.jpg', { miroir: false });
    for (const R of ROUTES) {
      let d = 0; const base = P.length / 3;
      R.forEach(([x, z], i) => {
        const [px, pz] = R[Math.max(0, i - 1)], [nx, nz] = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(nx - px, nz - pz) || 1, tx = (nx - px) / l, tz = (nz - pz) / l;
        if (i) d += Math.hypot(x - R[i - 1][0], z - R[i - 1][1]);
        const ax = x - tz * LARG_ROUTE / 2, az = z + tx * LARG_ROUTE / 2, bx = x + tz * LARG_ROUTE / 2, bz = z - tx * LARG_ROUTE / 2;
        P.push(ax, hauteur(ax, az) + 0.07, az, bx, hauteur(bx, bz) + 0.07, bz); U.push(0, d / 4.46, 1, d / 4.46);
        if (i) { const a0 = base / 3 + (i - 1) * 2; I.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
      });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const route = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); route.receiveShadow = true; route.frustumCulled = false; scene.add(route);
  }

  // --- secteur 2 : le village du pack ---
  const village = construireVillage(ctx, rand);
  const indus = construirePort(ctx, rand);
  const ville1 = construireVille(ctx, rand, VILLE1);
  const ville2 = construireVille(ctx, rand, VILLE2);
  const aero = construireAeroport(ctx, rand);

  // --- apparitions (classique) : 8 par camp, face à face dans la clairière centrale, 70 m d'écart ---
  const spawnPoints = [], apparitions = [];
  for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const x = sx * (35 - i * 3.5), z = -7 + j * 4.6;
    spawnPoints.push(new THREE.Vector3(x, hauteur(x, z), z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 });
  }
  const pointsButin = [], zonesButin = [{ x: 0, z: 0, rayon: 20, nom: 'Clairière' }];
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2, x = Math.cos(a) * 12, z = Math.sin(a) * 12; pointsButin.push({ x: Math.round(x * 10) / 10, y: Math.round(hauteur(x, z) * 10) / 10, z: Math.round(z * 10) / 10, zone: 'Clairière' }); }

  zonesButin.push(...village.zonesButin, ...indus.zonesButin, ...ville1.zonesButin, ...ville2.zonesButin, ...aero.zonesButin); pointsButin.push(...village.pointsButin, ...indus.pointsButin, ...ville1.pointsButin, ...ville2.pointsButin, ...aero.pointsButin);
  const avion = createAvion(jeuCarte, H);
  const largages = createLargages(jeuCarte, avion, colliders, ctx.collision);
  const secteurs = [
    { id: 'clairiere', nom: 'Clairière', modes: ['classique'], limites: { minX: -70, maxX: 70, minZ: -70, maxZ: 70 }, apparitions },
    { id: 'village', nom: 'Village', modes: ['classique'], limites: { minX: VILLAGE.cx - VILLAGE.demiX, maxX: VILLAGE.cx + VILLAGE.demiX, minZ: VILLAGE.cz - VILLAGE.demiZ, maxZ: VILLAGE.cz + VILLAGE.demiZ }, apparitions: village.apparitions },
    { id: 'port', nom: 'Port', modes: ['classique'], limites: { minX: PORT.cx - 66, maxX: PORT.cx + 66, minZ: PORT.cz - 62, maxZ: PORT.cz + 62 }, apparitions: indus.apparitions },
    { id: 'ville1', nom: VILLE1.nom, modes: ['classique'], limites: { minX: VILLE1.cx - VILLE1.demiX - 1, maxX: VILLE1.cx + VILLE1.demiX + 1, minZ: VILLE1.cz - VILLE1.demiZ - 1, maxZ: VILLE1.cz + VILLE1.demiZ + 1 }, apparitions: ville1.apparitions },
    { id: 'ville2', nom: VILLE2.nom, modes: ['classique'], limites: { minX: VILLE2.cx - VILLE2.demiX - 1, maxX: VILLE2.cx + VILLE2.demiX + 1, minZ: VILLE2.cz - VILLE2.demiZ - 1, maxZ: VILLE2.cz + VILLE2.demiZ + 1 }, apparitions: ville2.apparitions },
    { id: 'aeroport', nom: 'Aéroport', modes: ['classique'], limites: { minX: AEROPORT.cx - AEROPORT.demiX - 1, maxX: AEROPORT.cx + AEROPORT.demiX + 1, minZ: AEROPORT.cz - AEROPORT.demiZ - 1, maxZ: AEROPORT.cz + AEROPORT.demiZ + 1 }, apparitions: aero.apparitions },
  ];
  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'],
      apparitions, secteurs, zonesButin, pointsButin, zonePrincipale: { x: 0, z: 0, rayon: 40 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: 0, z: 0, rayon: 0 }, riviere: RIVIERE.filter((_, i) => i % 10 === 0).map(([x, z]) => ({ x, z, largeur: LARG_EAU * 2 })),
    },
    update(dt) { if (courant) courant.offset.x -= dt * 0.12; ambiance.update(dt); avion.update(dt); largages.update(dt); },
  };
}
export { ROUTES as routes, PORTES as portes };
