// LA grande carte unique (Claude B) : île d'environ 1 km, terrain VIERGE : collines, forêt naturelle, plages. Rien d'autre pour l'instant :
// les secteurs (conteneurs, village, villes...) seront ajoutés un par un. La zone industrielle déjà faite est gardée à part (monde-conteneurs-sauvegarde.js, livrée dans le ZIP).
//  - Battle Royale : toute la carte.   - Classique : UN secteur (carte.secteurs) ; pour l'instant une clairière plate au centre.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { construireVillage, VILLAGE } from './secteur-village.js';
import { construirePort, PORT } from './secteur-port.js';
import { construireVille, VILLE1 } from './ville.js';
import { construireAeroport, AEROPORT } from './aeroport.js';
import { construireBase, BASE } from './secteur-base.js';
import { construireFerme, FERME, couleurSol } from './secteur-ferme.js';
import { construireDecor, construirePortEst, construirePlace } from './secteur-decor.js';
import { ILE_DONNEES as D } from './ile-donnees.js';
import { ROUTES_IMAGE } from './routes-donnees.js';
import { creerAmbiance, aleatoire, lisse, chargerTexture, solide } from './outils.js';

// ---- secteurs « plateaux » qui n'ont pas (encore) leur propre fichier ----
const CAMP = { id: 'camp', nom: 'Forêt & camp', cx: 0, cz: -250, demiX: 70, demiZ: 70, niveau: 0.5 };      // clairière du camp, au pied des montagnes du nord
const SITES = [VILLAGE, PORT, VILLE1, AEROPORT, CAMP, BASE, FERME];          // plateaux plats

const H = 500;                     // demi-taille jouable (carte de 1 km)
export const info = { id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'] };

function bruit(x, z) { return Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) * 0.5 + Math.sin((x + z) * 0.047) * 0.5 + Math.sin(x * 0.31) * Math.sin(z * 0.27) * 0.25; }

// ---- forme de l'île relevée sur l'image de référence (grilles de 5 px ; 1 px image = 0,95 m ; centre de l'image = (0, 0)) ----
const PXM = 0.95, CX0 = 550, CZ0 = 436;
const decode = (b64, signe) => { const bin = atob(b64), a = signe ? new Int8Array(bin.length) : new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = signe ? (bin.charCodeAt(i) << 24) >> 24 : bin.charCodeAt(i); return a; };
const G = { ile: decode(D.sdIle, true), lac: decode(D.sdLac, true), foret: decode(D.foret), roche: decode(D.roche), champs: decode(D.champs) };
function echant(g, x, z) {                                                         // interpolation bilinéaire d'une grille, (x, z) en mètres
  const u = Math.max(0, Math.min(D.nx - 1.001, (x / PXM + CX0) / D.cel)), v = Math.max(0, Math.min(D.ny - 1.001, (z / PXM + CZ0) / D.cel));
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, n = D.nx;
  return (g[j * n + i] * (1 - fu) + g[j * n + i + 1] * fu) * (1 - fv) + (g[(j + 1) * n + i] * (1 - fu) + g[(j + 1) * n + i + 1] * fu) * fv;
}
const sdIle = (x, z) => echant(G.ile, x, z) / 127 * D.clip * PXM;                  // mètres : > 0 dans l'île, < 0 en mer
const sdLac = (x, z) => echant(G.lac, x, z) / 127 * D.clip * PXM;                  // mètres : > 0 dans le lac
const dForet = (x, z) => echant(G.foret, x, z) / 255, dRoche = (x, z) => Math.min(1, echant(G.roche, x, z) / 255), dChamps = (x, z) => echant(G.champs, x, z) / 255;
// montagnes du nord : [x, z, rayon, hauteur] (pics de l'image)
const PICS = [[-19, -340, 48, 52], [54, -350, 52, 66], [-60, -300, 34, 42], [-80, -350, 40, 36], [104, -318, 40, 34], [-40, -385, 40, 30]];

const LARG_ROUTE = 7;
let ROUTES = [], NIV_ROUTES = [];
const CELL_R = 40, GRILLE_R = new Map();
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
const PORT_ZONE = { x0: 207, x1: 445, z0: -80, z1: 145 };   // quais et jetées : ce que l'image montre comme terre est du béton plat (0,6 m), le reste de l'eau profonde
function terrainNaturel(x, z) {
  const hp = hauteurPort(x, z); if (hp !== null) return hp;
  return terrainNaturel0(x, z);
}
function hauteurPort(x, z) {
  const P = PORT_ZONE, dd = Math.hypot(Math.max(0, P.x0 - x, x - P.x1), Math.max(0, P.z0 - z, z - P.z1)), w = 1 - lisse(0, 14, dd);
  if (w <= 0) return null;
  const s = sdIle(x, z), quai = -4.5 + 5.1 * lisse(-1.6, 1.6, s);                                   // bord de quai presque vertical (3 m de pente)
  return quai * w + terrainNaturel0(x, z) * (1 - w);
}
function terrainNaturel0(x, z) {
  const s = sdIle(x, z), lc = sdLac(x, z), cote = lisse(2, 16, s);
  let h = 1.0 * bruit(x * 0.35, z * 0.35) + 0.35 * bruit(x * 1.7 + 40, z * 1.7 - 11) + 0.9;               // ondulations douces
  for (const [px, pz, r, ht] of PICS) { const s2 = r, d2 = (x - px) ** 2 + (z - pz) ** 2; h += ht * Math.exp(-d2 / (2 * s2 * s2)); }
  h += 1.8 * Math.max(0, bruit(x * 0.02 + 7, z * 0.02)) * lisse(-180, -60, z) * 0 + 0;
  h *= 0.35 + 0.65 * lisse(0, 55, -lc);                                                                  // terrain plat autour du lac
  h += 6 * dRoche(x, z) * lisse(3, 17, s) * (1 - lisse(40, 70, s));                                     // falaises rocheuses sur la côte
  const prof = -6 + 6.6 * lisse(-16, 6, s);                                                             // plage puis fond marin
  h = h * cote + prof * (1 - cote);
  const w = lisse(-3, 6, lc); h = h * (1 - w) + (-0.9 - 0.75 * lisse(0, 25, lc)) * w;                    // lac peu profond (1,6 m au plus) : on le traverse à gué
  return h;
}
// tracés relevés sur l'image (routes-donnees.js)
ROUTES = ROUTES_IMAGE.map((R) => R.map(([x, z]) => [x, z]));
// on densifie à ~12 m pour que les routes épousent le terrain
ROUTES = ROUTES.map((R) => { const o = [R[0]]; for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 12)); for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } return o; });
// on coupe les bouts qui tomberaient dans l'eau (jetées, anses) : une route ne traverse jamais la mer ni le lac
ROUTES = ROUTES.flatMap((R) => { const p = [[]]; for (const q of R) { if (plateauVillage(q[0], q[1], terrainNaturel(q[0], q[1])) < 0.1) p.push([]); else p[p.length - 1].push(q); } return p.filter((l) => l.length >= 3); });
NIV_ROUTES = ROUTES.map((R) => { const n = R.map(([x, z]) => hauteurSansRoute(x, z)); return n.map((_, i) => { let t = 0, c = 0; for (let k = -5; k <= 5; k++) if (n[i + k] !== undefined) { t += n[i + k]; c++; } return Math.max(0.3, t / c + 0.15); }); });
ROUTES.forEach((R, r) => { for (let i = 0; i < R.length - 1; i++) { const [ax, az] = R[i], [bx, bz] = R[i + 1]; for (let a = Math.floor((Math.min(ax, bx)) / CELL_R); a <= Math.floor(Math.max(ax, bx) / CELL_R); a++) for (let b = Math.floor(Math.min(az, bz) / CELL_R); b <= Math.floor(Math.max(az, bz) / CELL_R); b++) { const k = a * 4001 + b; if (!GRILLE_R.has(k)) GRILLE_R.set(k, []); GRILLE_R.get(k).push([r, i, ax, az, bx, bz]); } } });
function hauteurSansRoute(x, z) { return terrainNaturel(x, z); }
export const hauteurNaturelle = (x, z) => terrainNaturel(x, z);
const dansVillage = (x, z, m = 0) => SITES.some((P) => Math.abs(x - P.cx) < P.demiX + m && Math.abs(z - P.cz) < P.demiZ + m) || (x > PORT_ZONE.x0 - m && x < PORT_ZONE.x1 + m && z > PORT_ZONE.z0 - m && z < PORT_ZONE.z1 + m);
// plateau plat du secteur : rectangle de niveau constant + 30 m de raccord
function plateauVillage(x, z, h) {
  for (const P of SITES) {
    const dd = Math.hypot(Math.max(0, Math.abs(x - P.cx) - P.demiX), Math.max(0, Math.abs(z - P.cz) - P.demiZ)), w = 1 - lisse(0, 30, dd);
    if (w > 0) h = h * (1 - w) + P.niveau * w;
  }
  return h;
}
export function hauteur(x, z) {
  const h = terrainNaturel(x, z), q = versRoute(x, z);
  if (q.d > LARG_ROUTE / 2 + 12) return plateauVillage(x, z, h);
  const niv = NIV_ROUTES[q.r][q.i] * (1 - q.t) + NIV_ROUTES[q.r][q.i + 1] * q.t, w = 1 - lisse(LARG_ROUTE / 2 + 1, LARG_ROUTE / 2 + 12, q.d);
  return plateauVillage(x, z, h * (1 - w) + niv * w);
}
export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(777);
  ctx.definirTerrain(hauteur);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 90, brumeFin: 260 });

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
      const rv = Math.abs(sdLac(x, z)); const berge = 1 - lisse(3, 10, rv); r += (0.74 - r) * berge; gr += (0.68 - gr) * berge; b += (0.5 - b) * berge;   // sable et galets au bord de l'eau
      const roche = lisse(0.38, 0.6, pente); r += (0.52 - r) * roche; gr += (0.5 - gr) * roche; b += (0.45 - b) * roche;
      { const [fr, fg, fb, fw] = couleurSol(x, z); if (fw > 0) { r += (fr - r) * fw; gr += (fg - gr) * fw; b += (fb - b) * fw; } }   // champs de la ferme
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const sol = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_herbe2.jpg', { miroir: false }) })); sol.receiveShadow = true; scene.add(sol);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = -0.6; scene.add(eau);
    const B = H + 50;
    for (const [x0, z0, x1, z1] of [[-B, -B, B, -B + 1], [-B, B - 1, B, B], [-B, -B, -B + 1, B], [B - 1, -B, B, B]]) solide(ctx, x0, z0, x1, z1, -12, 60);   // barrière invisible au large
  }

  // --- nature, avec tes images : arbres (arbre_*.png), buissons (herbe_*.png), rochers (roche_*.png), bottes de foin (foin.jpg), route (route_z.jpg) ---
  const pris = [];                                                                                         // [x, z, rayon] : pour ne rien superposer
  const libre = (x, z, r) => !pris.some(([px, pz, pr]) => (px - x) ** 2 + (pz - z) ** 2 < (pr + r) ** 2);
  const pente = (x, z) => Math.hypot(hauteur(x + 2, z) - hauteur(x, z), hauteur(x, z + 2) - hauteur(x, z)) / 2;
  const dens = (x, z) => Math.min(1.2, 0.08 + 1.5 * dForet(x, z) + 0.25 * bruit(x * 0.06, z * 0.06) * dForet(x, z)) * (1 - 0.9 * Math.min(1, dChamps(x, z) * 1.5));   // forêt : relevée sur l'image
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
  const terrestre = (x, z) => hauteur(x, z) > 0.7 && !dansVillage(x, z, 12) && versRoute(x, z).d > LARG_ROUTE / 2 + 4;

  // arbres : massifs et clairières, jamais sur la plage ni les pentes raides ; chaque arbre est une photo avec son tronc
  const ESPECES = [['arbre_1.png', 3], ['arbre_2.png', 3], ['arbre_a_clair.png', 3], ['arbre_a_sombre.png', 3], ['arbre_b_clair.png', 2], ['arbre_b_sombre.png', 2], ['arbre_a_automne.png', 1], ['arbre_b_automne.png', 1], ['arbre_rose.png', 0.3]];
  const total = ESPECES.reduce((t, e) => t + e[1], 0), parEspece = ESPECES.map(() => []);
  for (let essais = 0, n = 0; n < 1900 && essais < 90000; essais++) {
    const x = (rand() * 2 - 1) * (H - 30), z = (rand() * 2 - 1) * (H - 30);
    if (!terrestre(x, z) || rand() > dens(x, z) ** 2 || pente(x, z) > 0.7 || !libre(x, z, 2.2)) continue;
    let k = rand() * total, e = 0; while (k > ESPECES[e][1]) { k -= ESPECES[e][1]; e++; }
    parEspece[e].push([x, z, 8 + rand() * 6]); pris.push([x, z, 2.2]); n++;
  }
  ESPECES.forEach(([nom], e) => plans(nom, parEspece[e], 714 / 881, { collision: 0.035 }));

  // buissons (haies d'herbe_*.png) : près de l'eau, en lisière et dans les massifs
  const buissons = [[], [], []];
  for (let essais = 0, n = 0; n < 1100 && essais < 20000; essais++) {
    const x = (rand() * 2 - 1) * (H - 30), z = (rand() * 2 - 1) * (H - 30), dr = Math.abs(sdLac(x, z));
    if (!terrestre(x, z) || (rand() > dens(x, z) * 0.9 + (dr < 40 ? 0.6 : 0)) || pente(x, z) > 0.6 || !libre(x, z, 1.1)) continue;
    buissons[n % 3].push([x, z, 1.4 + rand() * 1.3]); pris.push([x, z, 1.1]); n++;
  }
  buissons.forEach((l, i) => plans('herbe_' + (i + 1) + '.png', l, 238 / 169));

  // rochers : sur les pentes, les sommets et au bord de la rivière ; les gros bloquent le passage
  const ROCHES = [['roche_photo.png', 512 / 538, 3.5], ['roche_styl0.png', 150 / 219, 2.8], ['roche_styl1.png', 228 / 148, 1.8], ['roche_dalle.png', 371 / 205, 1.6]];
  const rochers = ROCHES.map(() => []);
  for (let essais = 0, n = 0; n < 160 && essais < 20000; essais++) {
    const x = (rand() * 2 - 1) * (H - 40), z = (rand() * 2 - 1) * (H - 40), dr = Math.abs(sdLac(x, z));
    if (!terrestre(x, z)) continue;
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
      if (!terrestre(cx, cz) || dChamps(cx, cz) < 0.3 || pente(cx, cz) > 0.12 || !libre(cx, cz, 8)) continue;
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
  const aero = construireAeroport(ctx, rand);
  const base = construireBase(ctx, rand);
  const ferme = construireFerme(ctx, rand);
  const decor = construireDecor(ctx, rand, { hauteur, camp: CAMP });
  const portEst = construirePortEst(ctx, rand, { hauteur });
  construirePlace(ctx, rand, { cx: VILLE1.cx, cz: VILLE1.cz, y: VILLE1.niveau });

  // --- apparitions (classique) : 8 par camp, face à face dans la clairière centrale, 70 m d'écart ---
  const spawnPoints = [], apparitions = [];
  for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const x = CAMP.cx + sx * (35 - i * 3.5), z = CAMP.cz - 7 + j * 4.6;
    spawnPoints.push(new THREE.Vector3(x, hauteur(x, z), z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 });
  }
  const pointsButin = [], zonesButin = [{ x: CAMP.cx, z: CAMP.cz, rayon: 20, nom: 'Camp' }];
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2, x = CAMP.cx + Math.cos(a) * 12, z = CAMP.cz + Math.sin(a) * 12; pointsButin.push({ x: Math.round(x * 10) / 10, y: Math.round(hauteur(x, z) * 10) / 10, z: Math.round(z * 10) / 10, zone: 'Camp' }); }

  zonesButin.push(...village.zonesButin, ...indus.zonesButin, ...ville1.zonesButin, ...aero.zonesButin, ...base.zonesButin, ...ferme.zonesButin, ...decor.zonesButin, ...portEst.zonesButin); pointsButin.push(...village.pointsButin, ...indus.pointsButin, ...ville1.pointsButin, ...aero.pointsButin, ...base.pointsButin, ...ferme.pointsButin, ...decor.pointsButin, ...portEst.pointsButin);
  const avion = createAvion(jeuCarte, H);
  const largages = createLargages(jeuCarte, avion, colliders, ctx.collision);
  const secteurs = [
    { id: 'camp', nom: 'Forêt & camp', modes: ['classique'], limites: { minX: CAMP.cx - 70, maxX: CAMP.cx + 70, minZ: CAMP.cz - 70, maxZ: CAMP.cz + 70 }, apparitions },
    { id: 'village', nom: 'Village', modes: ['classique'], limites: { minX: VILLAGE.cx - VILLAGE.demiX, maxX: VILLAGE.cx + VILLAGE.demiX, minZ: VILLAGE.cz - VILLAGE.demiZ, maxZ: VILLAGE.cz + VILLAGE.demiZ }, apparitions: village.apparitions },
    { id: 'port', nom: 'Port', modes: ['classique'], limites: { minX: PORT.cx - 66, maxX: PORT.cx + 66, minZ: PORT.cz - 62, maxZ: PORT.cz + 62 }, apparitions: indus.apparitions },
    { id: 'ville1', nom: VILLE1.nom, modes: ['classique'], limites: { minX: VILLE1.cx - VILLE1.demiX - 1, maxX: VILLE1.cx + VILLE1.demiX + 1, minZ: VILLE1.cz - VILLE1.demiZ - 1, maxZ: VILLE1.cz + VILLE1.demiZ + 1 }, apparitions: ville1.apparitions },
    { id: 'aeroport', nom: 'Aéroport', modes: ['classique'], limites: { minX: AEROPORT.cx - AEROPORT.demiX - 1, maxX: AEROPORT.cx + AEROPORT.demiX + 1, minZ: AEROPORT.cz - AEROPORT.demiZ - 1, maxZ: AEROPORT.cz + AEROPORT.demiZ + 1 }, apparitions: aero.apparitions },
    { id: 'base', nom: BASE.nom, modes: ['classique'], limites: { minX: BASE.cx - BASE.demiX - 1, maxX: BASE.cx + BASE.demiX + 1, minZ: BASE.cz - BASE.demiZ - 1, maxZ: BASE.cz + BASE.demiZ + 1 }, apparitions: base.apparitions },
    { id: 'ferme', nom: FERME.nom, modes: ['classique'], limites: { minX: FERME.cx - FERME.demiX - 1, maxX: FERME.cx + FERME.demiX + 1, minZ: FERME.cz - FERME.demiZ - 1, maxZ: FERME.cz + FERME.demiZ + 1 }, apparitions: ferme.apparitions },
  ];
  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'monde', nom: 'Grande Carte', demiTaille: H, modes: ['battle-royale', 'classique'],
      apparitions, secteurs, zonesButin, pointsButin, zonePrincipale: { x: CAMP.cx, z: CAMP.cz, rayon: 40 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: -230, z: 190, rayon: 130 }, riviere: [],
      minimap: { image: './models/private/images/carte-ile.jpg', largeurPx: 1080, hauteurPx: 864, centrePx: [550, 436], metresParPx: 0.95 },   // image de référence : x = (px - 550) * 0.95, z = (py - 436) * 0.95
    },
    update(dt) { ambiance.update(dt); avion.update(dt); largages.update(dt); decor.update?.(dt); },
  };
}
export { ROUTES as routes };
