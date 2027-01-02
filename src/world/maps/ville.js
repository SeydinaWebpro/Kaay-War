// Générateur de VILLE (Claude B) : rues en damier (bitume fissuré comme après une guerre), trottoirs en béton craquelé, bâtiments variés
// bâtis avec TES images de murs (mur_fissure1 / mur_fissure2 / sol_paves = brique). Règles demandées :
//  - étages BAS (3 m) et jamais plus de R+1 (rez-de-chaussée + 1 étage) ; beaucoup de bâtiments n'ont QUE le rez-de-chaussée ;
//  - portes larges (2,2 m, pas de battant : on passe librement) ; fenêtres = vraies ouvertures (on voit et on tire dehors : vue sniper) ;
//  - escalier DANS les bâtiments R+1 (trémie dans le plancher) ; escalier EXTÉRIEUR vers un toit-terrasse (parapet) sur certains rez-de-chaussée ;
//  - brèches dans les murs, ruines, gravats, épaves : la ville est abîmée.
// Pour l'instant : l'EXTÉRIEUR seulement (intérieurs nus, on les habillera ensuite avec les images de murs/carrelages).
// Tout le décor fixe est fusionné par image (MaillageBoites) : quelques appels de dessin pour toute la ville.
import * as THREE from 'three';
import { chargerTexture, materiauTexture, solide, plancher, MaillageBoites, matCouleur } from './outils.js';

// Grande ville (320 x 280 m, comme sur l'image de référence) : 5 rues nord-sud x 5 rues est-ouest = 36 blocs, place ronde au carrefour central (secteur-decor.js). « unie » : chaque bâtiment a UNE couleur unie (pas d'images sur les murs).
export const VILLE1 = { id: 'ville1', nom: 'Grande Ville', cx: 0, cz: -40, demiX: 160, demiZ: 140, niveau: 0.9, graine: 7, unie: true,
  // rues : [position locale, largeur] ; N-S = x, E-O = z
  rues: { x: [[-110, 8], [-55, 8], [0, 12], [55, 8], [110, 8]], z: [[-100, 10], [-50, 8], [0, 12], [50, 8], [100, 10]] }, bandes: [[0, -145], [1, 118]], largeurBande: 24 };
const COULEURS_UNIES = [0xd8c8a8, 0xb8b8b0, 0xc9a86a, 0xa9b8c4, 0xc08a70, 0xa4a888, 0xe6e0d0, 0x9aa0a8, 0xcdb7a0];

const HS = 3.0;          // hauteur d'un étage (réduite)
const E = 0.3;           // épaisseur des murs
const T = 2.5;           // largeur des trottoirs
const LP = 2.2;          // largeur des portes (> 2 m)
const TEINTES_BETON = [0xffffff, 0xece3d3, 0xdcdcd2, 0xd2c7b2, 0xe6d3c0, 0xc9c9c2];
const TEINTES_BRIQUE = [0xffffff, 0xe6c0b0, 0xcfa090, 0xf0d8cc];

// Deuxième ville (160 x 140 m) au nord-ouest, plus compacte : davantage de R+1, moins de ruines, couleurs pastel.
export const VILLE2 = { id: 'ville2', nom: 'Ville de l\'Ouest', cx: -285, cz: -245, demiX: 80, demiZ: 70, niveau: 0.9, graine: 13, unie: true, rc: 200,
  proba: [0.55, 0.8, 0.92], couleurs: [0xe3c9c0, 0xc9d6c2, 0xd9d2e3, 0xf0e2b8, 0xbfd0d8, 0xd6b8a8, 0xe6e0d0],
  rues: { x: [[-48, 8], [8, 12], [52, 8]], z: [[-28, 9], [26, 10]] }, bandes: [[0, -78], [1, 50]], largeurBande: 28,
  zones: [{ x: -285 - 50, z: -245, rayon: 35, nom: 'Ville de l\'Ouest : ouest' }, { x: -285, z: -245, rayon: 35, nom: 'Ville de l\'Ouest : centre' }, { x: -285 + 50, z: -245, rayon: 35, nom: 'Ville de l\'Ouest : est' }] };

export function construireVille(ctx, rand, V) {
  const { scene, colliders } = ctx;
  const N = V.niveau, cx = V.cx, cz = V.cz;
  const pick = (a) => a[Math.floor(rand() * a.length) % a.length];
  const entre = (a, b) => a + rand() * (b - a);
  const occ = [];                                               // emprises (monde) déjà prises : bâtiments, escaliers, épaves
  const pris = (x0, z0, x1, z1, m = 0) => occ.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  const loot = [];                                              // points de butin {x,y,z}
  const nb = { batiments: 0, r1: 0, r0: 0, ruines: 0, toitsAcces: 0, boites: 0 };

  // ---- maillages fusionnés : une image = un seul objet à dessiner ----
  const mats = {
    f1: new THREE.MeshLambertMaterial({ map: chargerTexture('mur_fissure1.jpg'), vertexColors: true }),
    f2: new THREE.MeshLambertMaterial({ map: chargerTexture('mur_fissure2.jpg'), vertexColors: true }),
    brique: new THREE.MeshLambertMaterial({ map: chargerTexture('sol_paves.jpg'), vertexColors: true }),
    beton: new THREE.MeshLambertMaterial({ map: chargerTexture('sol_trottoir.jpg'), vertexColors: true }),
    peint: new THREE.MeshLambertMaterial({ vertexColors: true }),
  };
  const mm = { f1: new MaillageBoites(6), f2: new MaillageBoites(6), brique: new MaillageBoites(3), beton: new MaillageBoites(4), peint: new MaillageBoites(4) };

  // une boîte en coordonnées MONDE (hauteurs relatives au niveau de la ville)
  const boiteMonde = (x0, y0, z0, x1, y1, z1, cle, col, collide = true) => {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(z0, z1), d = Math.max(z0, z1);
    mm[V.unie ? 'peint' : cle].ajouter(a, N + y0, c, b, N + y1, d, col, true); nb.boites++;
    if (collide) solide(ctx, a, c, b, d, N + y0, N + y1);
  };

  // ---- un bâtiment : repère local (x à droite, z vers l'avant = côté de la porte), rot = 0 | 180 ----
  function construireBatiment(o) {
    const { x, z, W, D, etages, rot } = o;
    const a = (rot * Math.PI) / 180, ca = Math.round(Math.cos(a)), sa = Math.round(Math.sin(a));
    const mw = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
    const B = (lx0, y0, lz0, lx1, y1, lz1, cle, col, collide = true) => {
      const [ax, az] = mw(lx0, lz0), [bx, bz] = mw(lx1, lz1);
      boiteMonde(ax, y0, az, bx, y1, bz, cle, col, collide);
    };
    const cle = o.cle, col = o.teinte;
    // paroi percée d'ouvertures : axe 'x' (mur de face/dos) ou 'z' (mur de côté) ; p0..p1 = épaisseur, a0..a1 = longueur
    const paroi = (axe, p0, p1, a0, a1, y0, h, ouv) => {
      const seg = (u0, u1, v0, v1) => { if (u1 - u0 < 0.02 || v1 - v0 < 0.02) return; if (axe === 'x') B(u0, y0 + v0, p0, u1, y0 + v1, p1, cle, col); else B(p0, y0 + v0, u0, p1, y0 + v1, u1, cle, col); };
      let cur = a0;
      for (const q of [...ouv].sort((m, n) => m.c - n.c)) {
        const l = Math.max(a0, q.c - q.l / 2), r = Math.min(a1, q.c + q.l / 2);
        if (r <= l) continue;
        seg(cur, l, 0, h); if (q.s > 0) seg(l, r, 0, q.s); if (q.t < h) seg(l, r, q.t, h); cur = r;
      }
      seg(cur, a1, 0, h);
    };
    const fenetres = (len, evite = [], s = 1.1, t = 2.4, l = 1.6) => {          // fenêtres régulièrement réparties
      const n = Math.max(0, Math.floor((len - 1) / 4.2)), out = [];
      for (let i = 0; i < n; i++) { const c = -len / 2 + (i + 0.5) * (len / n); if (evite.some((q) => Math.abs(c - q.c) < (q.l + l) / 2 + 0.7)) continue; if (rand() < 0.12) continue; out.push({ c, l, s, t }); }
      return out;
    };
    const H = etages * HS;
    const porte = { c: o.dec, l: LP, s: 0, t: 2.5 };
    const ouvFace = o.boutique ? [{ c: o.dec, l: Math.min(W - 4, 5.4), s: 0, t: 2.5 }] : [porte];
    const breche = (etage) => (o.breche && o.breche.etage === etage ? [{ c: o.breche.c, l: o.breche.l, s: o.breche.s, t: o.breche.t }] : []);
    for (let e = 0; e < etages; e++) {
      const y0 = e * HS, s = e === 0 ? 1.1 : 1.0, t = e === 0 ? 2.4 : 2.3;
      // face (côté rue)
      paroi('x', D / 2 - E, D / 2, -W / 2, W / 2, y0, HS, e === 0 ? [...ouvFace, ...fenetres(W, ouvFace, s, t)] : fenetres(W, [], s, t));
      // dos : fenêtres + éventuelle brèche
      const br = o.breche && o.breche.mur === 'dos' ? breche(e) : [];
      paroi('x', -D / 2, -D / 2 + E, -W / 2, W / 2, y0, HS, [...br, ...fenetres(W, br, s, t)]);
      // côtés
      for (const sg of [-1, 1]) {
        const br2 = o.breche && o.breche.mur === (sg < 0 ? 'gauche' : 'droite') ? breche(e) : [];
        const p0 = sg < 0 ? -W / 2 : W / 2 - E, p1 = sg < 0 ? -W / 2 + E : W / 2;
        paroi('z', p0, p1, -D / 2 + E, D / 2 - E, y0, HS, [...br2, ...fenetres(D - 2 * E, br2, s, t)]);
      }
    }
    // plancher de l'étage (trémie pour l'escalier) puis toit
    const ix0 = -W / 2 + E, ix1 = W / 2 - E, iz0 = -D / 2 + E, iz1 = D / 2 - E;
    const dalle = (lx0, lz0, lx1, lz1, yTop, ep, walk) => {
      if (lx1 - lx0 < 0.05 || lz1 - lz0 < 0.05) return;
      B(lx0, yTop - ep, lz0, lx1, yTop, lz1, 'beton', 0x8d8a84);
      if (walk) { const [ax, az] = mw(lx0, lz0), [bx, bz] = mw(lx1, lz1); plancher(ctx, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), N + yTop); }
    };
    const N_MARCHES = 15, PM = 0.3, HM = HS / N_MARCHES;
    const marches = (lx0, lx1, lzDepart, sens) => {                                           // marches qui montent vers -z (sens = -1 : vers l'arrière)
      for (let k = 0; k < N_MARCHES; k++) {
        const za = lzDepart + sens * k * PM, zb = lzDepart + sens * (k + 1) * PM, top = (k + 1) * HM;
        B(lx0, 0, Math.min(za, zb), lx1, top, Math.max(za, zb), 'beton', 0xa09c94, true);
        const [ax, az] = mw(lx0, Math.min(za, zb)), [bx, bz] = mw(lx1, Math.max(za, zb));
        plancher(ctx, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), N + top);
      }
    };
    let trem = null;
    if (etages === 2) {
      const hz1 = D / 2 - E - 1.5, hz0 = hz1 - N_MARCHES * PM, hx0 = ix0, hx1 = ix0 + 1.35;
      trem = [hx0, hz0, hx1, hz1];
      dalle(ix0, iz0, ix1, hz0, HS, 0.25, true);                    // derrière l'escalier
      dalle(hx1, hz0, ix1, hz1, HS, 0.25, true);                    // à droite de la trémie
      dalle(ix0, hz1, ix1, iz1, HS, 0.25, true);                    // devant la trémie
      marches(hx0, hx1 - 0.05, hz1, -1);
      dalle(-W / 2 - 0.1, -D / 2 - 0.1, W / 2 + 0.1, D / 2 + 0.1, H + 0.1, 0.35, false);   // toit
      B(-W / 2, H + 0.1, -D / 2, W / 2, H + 0.5, -D / 2 + 0.2, 'beton', 0x8a8780, false); B(-W / 2, H + 0.1, D / 2 - 0.2, W / 2, H + 0.5, D / 2, 'beton', 0x8a8780, false);
      B(-W / 2, H + 0.1, -D / 2, -W / 2 + 0.2, H + 0.5, D / 2, 'beton', 0x8a8780, false); B(W / 2 - 0.2, H + 0.1, -D / 2, W / 2, H + 0.5, D / 2, 'beton', 0x8a8780, false);
      nb.r1++;
    } else {
      dalle(-W / 2 - 0.1, -D / 2 - 0.1, W / 2 + 0.1, D / 2 + 0.1, H, 0.3, false);
      if (o.toitAcces) {
        // toit-terrasse : plancher praticable + parapet de 1 m, ouvert au sommet de l'escalier extérieur
        plancherToit(mw, ctx, N + H, -W / 2, -D / 2, W / 2, D / 2);
        const cote = o.cote, ex0 = cote < 0 ? -W / 2 - 1.3 : W / 2, ex1 = cote < 0 ? -W / 2 : W / 2 + 1.3;
        const hz1 = D / 2 - 1.0, hz0 = hz1 - N_MARCHES * PM;
        marches(ex0, ex1, hz1, -1);
        // rambarde pleine côté vide de l'escalier + parapet du toit (avec ouverture en haut de l'escalier)
        const pa = (lx0, lz0, lx1, lz1) => B(lx0, H, lz0, lx1, H + 1.0, lz1, 'beton', 0x8f8c85, true);
        pa(-W / 2, -D / 2, W / 2, -D / 2 + 0.25); pa(-W / 2, D / 2 - 0.25, W / 2, D / 2);
        if (cote < 0) { pa(W / 2 - 0.25, -D / 2, W / 2, D / 2); pa(-W / 2, -D / 2, -W / 2 + 0.25, hz0 - 0.1); pa(-W / 2, hz0 + 1.5, -W / 2 + 0.25, D / 2); }
        else { pa(-W / 2, -D / 2, -W / 2 + 0.25, D / 2); pa(W / 2 - 0.25, -D / 2, W / 2, hz0 - 0.1); pa(W / 2 - 0.25, hz0 + 1.5, W / 2, D / 2); }
        const gx0 = cote < 0 ? ex0 : ex1 - 0.15, gx1 = cote < 0 ? ex0 + 0.15 : ex1;
        B(gx0, 0, hz0, gx1, 1.0 + 0.0, hz1 + 0.01, 'beton', 0x8f8c85, false);        // joue extérieure de l'escalier (décor)
        nb.toitsAcces++;
      }
      nb.r0++;
    }
    // butin : un point par étage (côté droit, loin de l'escalier) + toit-terrasse
    const pt = (lx, lz, y) => { const [wx, wz] = mw(lx, lz); loot.push({ x: wx, y: N + y, z: wz }); };
    pt(W / 4, -D / 4, 0.05);
    if (etages === 2) pt(W / 4, -D / 4 + 1, HS + 0.05);
    if (o.toitAcces) pt(0, -D / 4, H + 0.05);
    const [x0, z0] = mw(-W / 2 - (o.toitAcces && o.cote < 0 ? 1.6 : 0), -D / 2), [x1, z1] = mw(W / 2 + (o.toitAcces && o.cote > 0 ? 1.6 : 0), D / 2);
    occ.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
    nb.batiments++;
  }
  function plancherToit(mw, c, yAbs, lx0, lz0, lx1, lz1) {
    const [ax, az] = mw(lx0, lz0), [bx, bz] = mw(lx1, lz1);
    plancher(c, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), yAbs);
  }

  // ---- ruine : pans de murs cassés + gravats ----
  function construireRuine(x0, z0, x1, z1) {
    const cles = ['f1', 'f2', 'brique'];
    const w = x1 - x0, d = z1 - z0;
    const mur = (a, b, c, e, h) => boiteMonde(a, 0, b, c, h, e, pick(cles), pick(TEINTES_BETON));
    if (rand() < 0.8) mur(x0, z0, x0 + w * entre(0.3, 0.8), z0 + E, entre(1.4, 2.8));
    if (rand() < 0.7) mur(x0, z0, x0 + E, z0 + d * entre(0.3, 0.7), entre(1.0, 2.6));
    if (rand() < 0.6) mur(x1 - E, z0 + d * 0.2, x1, z0 + d * entre(0.5, 0.9), entre(0.8, 2.2));
    for (let i = 0; i < 6; i++) {
      const gx = entre(x0 + 1, x1 - 1), gz = entre(z0 + 1, z1 - 1), s = entre(0.6, 2.0), h = entre(0.4, 1.4);
      boiteMonde(gx - s / 2, 0, gz - s / 2, gx + s / 2, h, gz + s / 2, pick(['beton', 'f2', 'brique']), pick([0xa8a39a, 0x8e8a82, 0xb8a898]));
    }
    occ.push([x0, z0, x1, z1]); nb.ruines++;
  }

  // ---- sol : rues, trottoirs, marquages ----
  const rx = V.rues.x, rz = V.rues.z;
  const bandes = (liste, demi, marge) => {                         // bornes des blocs entre les rues
    const e = [-demi + marge];
    for (const [c, w] of liste) { e.push(c - w / 2 - T); e.push(c + w / 2 + T); }
    e.push(demi - marge);
    const out = []; for (let i = 0; i < e.length; i += 2) out.push([e[i], e[i + 1]]);
    return out;
  };
  const blocsX = V.sansBlocs ? [] : bandes(rx, V.demiX, 3), blocsZ = V.sansBlocs ? [] : bandes(rz, V.demiZ, 3);
  const plan = (x0, z0, x1, z1, y, mat, off) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, N + y, (z0 + z1) / 2); m.receiveShadow = true;
    if (mat.polygonOffset === undefined) { mat.polygonOffset = true; mat.polygonOffsetFactor = off; mat.polygonOffsetUnits = off; }
    scene.add(m); return m;
  };
  const ax0 = cx - V.demiX, ax1 = cx + V.demiX, az0 = cz - V.demiZ, az1 = cz + V.demiZ;
  for (const [c, w] of rz) plan(ax0, cz + c - w / 2, ax1, cz + c + w / 2, 0.04, materiauTexture('sol_asphalte_fissures.jpg', 0xffffff, V.demiX * 2, w, 8, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -2);
  for (const [c, w] of rx) plan(cx + c - w / 2, az0, cx + c + w / 2, az1, 0.045, materiauTexture('sol_asphalte_fissures.jpg', 0xffffff, w, V.demiZ * 2, 8, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), -3);
  for (const [bx0, bx1] of blocsX) for (const [bz0, bz1] of blocsZ) {
    const X0 = cx + Math.max(-V.demiX, bx0 - T), X1 = cx + Math.min(V.demiX, bx1 + T), Z0 = cz + Math.max(-V.demiZ, bz0 - T), Z1 = cz + Math.min(V.demiZ, bz1 + T);
    plan(X0, Z0, X1, Z1, 0.06, materiauTexture('sol_trottoir.jpg', 0xcfcfc8, X1 - X0, Z1 - Z0, 6, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), -4);
  }
  {   // marquages : ligne jaune au milieu des rues (tirets), bandes blanches usées aux croisements évitées
    const P = [], Ix = [], jaune = [];
    const dansCarrefour = (u, v) => rx.some(([c, w]) => Math.abs(u - c) < w / 2 + 1.5) && rz.some(([c, w]) => Math.abs(v - c) < w / 2 + 1.5);
    const quad = (x0, z0, x1, z1, y) => { const b = P.length / 3; P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); Ix.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (const [c, w] of rz) for (let u = -V.demiX + 2; u < V.demiX - 4; u += 7) { if (rx.some(([c2, w2]) => Math.abs(u + 1.5 - c2) < w2 / 2 + 2)) continue; if (rand() < 0.15) continue; quad(cx + u, cz + c - 0.1, cx + u + 3, cz + c + 0.1, N + 0.07); }
    for (const [c, w] of rx) for (let v = -V.demiZ + 2; v < V.demiZ - 4; v += 7) { if (rz.some(([c2, w2]) => Math.abs(v + 1.5 - c2) < w2 / 2 + 2)) continue; if (rand() < 0.15) continue; quad(cx + c - 0.1, cz + v, cx + c + 0.1, cz + v + 3, N + 0.07); }
    void dansCarrefour; void jaune;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(Ix); g.computeVertexNormals?.();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xd9ad1f, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); scene.add(m);
  }

  // ---- les blocs : deux rangées de bâtiments qui regardent les rues, ruelle au milieu ----
  const PR = V.proba ?? [0.4, 0.72, 0.84];
  const typeAleatoire = () => { const r = rand(); return r < PR[0] ? 'r1' : r < PR[1] ? 'r0' : r < PR[2] ? 'boutique' : 'ruine'; };
  for (const [bx0, bx1] of blocsX) for (const [bz0, bz1] of blocsZ) {
    const X0 = cx + bx0, X1 = cx + bx1, Z0 = cz + bz0, Z1 = cz + bz1, dz = Z1 - Z0;
    const rangees = [];
    if (dz >= 31) { const dA = entre(10.5, Math.min(14, (dz - 4) / 2)), dB = entre(10.5, Math.min(14, dz - 4 - dA)); rangees.push({ z0: Z0 + 0.3, d: dA, rot: 180 }, { z0: Z1 - 0.3 - dB, d: dB, rot: 0 }); }
    else rangees.push(rand() < 0.5 ? { z0: Z0 + 0.3, d: Math.min(dz - 0.6, 13), rot: 180 } : { z0: Z1 - 0.3 - Math.min(dz - 0.6, 13), d: Math.min(dz - 0.6, 13), rot: 0 });
    for (const r of rangees) {
      let cur = X0 + 0.6;
      while (cur + 8.5 < X1) {
        let type = typeAleatoire();
        const reste = X1 - cur - 0.4;
        const W = Math.min(reste, entre(9, 15.5)), D = r.d;
        if (reste - W < 6 && reste - W > 0.01) { /* bout de rangée : on prend tout */ }
        if (type === 'r1' && (D < 11 || W < 9)) type = 'r0';
        const cote = r.rot === 0 ? -1 : 1;
        const toitAcces = type === 'r0' && D >= 9 && rand() < 0.42;
        const extra = toitAcces ? 2.0 : 0;                                          // place pour l'escalier extérieur, côté « monde gauche »
        const xDeb = cur + extra, wx = xDeb + W / 2, wz = r.z0 + D / 2;
        const emprise = [xDeb - 0.3 - (toitAcces && cote < 0 ? 1.6 : 0), r.z0 - 0.2, xDeb + W + 0.3 + (toitAcces && cote > 0 ? 1.6 : 0), r.z0 + D + 0.2];
        if (xDeb + W > X1 || pris(...emprise)) { cur += 3; continue; }
        if (type === 'ruine') { construireRuine(xDeb, r.z0 + 0.5, xDeb + W, r.z0 + D - 0.5); }
        else {
          const etages = type === 'r1' ? 2 : 1, brique = rand() < 0.28;
          const cle = brique ? 'brique' : pick(['f1', 'f2', 'f1']), teinte = V.unie ? pick(V.couleurs ?? COULEURS_UNIES) : brique ? pick(TEINTES_BRIQUE) : pick(TEINTES_BETON);
          const dec = Math.max(W / 2 - 2.6, 0) * (rand() < 0.5 ? 1 : 0.55);
          const sens = rand() < 0.5;                                                  // côté de la brèche
          let breche = null;
          if (rand() < 0.4) breche = { mur: pick(['dos', 'gauche', 'droite']), etage: 0, c: entre(-1, 1) * (D / 4), l: 2.6, s: 0, t: 2.5 };
          else if (etages === 2 && rand() < 0.35) breche = { mur: pick(['dos', 'gauche', 'droite']), etage: 1, c: entre(-1, 1) * (D / 4), l: 2.4, s: 0.4, t: 2.5 };
          if (breche && breche.mur === 'dos') breche.c = entre(-1, 1) * (W / 4);
          void sens;
          construireBatiment({ x: wx, z: wz, W, D, etages, rot: r.rot, cle, teinte, dec: dec * (rand() < 0.5 ? 1 : 1), breche, boutique: type === 'boutique', toitAcces, cote });
        }
        cur = xDeb + W + (rand() < 0.35 ? entre(3.2, 6) : entre(0.8, 1.6));
      }
    }
    // gravats dans la ruelle : quelques blocs
    for (let i = 0; i < 2; i++) {
      const gx = entre(X0 + 3, X1 - 3), gz = (dz >= 31) ? (Z0 + Z1) / 2 + entre(-1, 1) : entre(Z0 + 2, Z1 - 2), s = entre(0.7, 1.5), h = entre(0.5, 1.2);
      if (!pris(gx - s, gz - s, gx + s, gz + s, 0.5)) { boiteMonde(gx - s / 2, 0, gz - s / 2, gx + s / 2, h, gz + s / 2, 'beton', pick([0xa8a39a, 0x8e8a82])); occ.push([gx - s, gz - s, gx + s, gz + s]); }
    }
  }

  // ---- épaves de voitures et barrières en béton dans les rues (abris) ----
  const epave = (x, z, long, alongX) => {
    const lx = alongX ? long : 1.8, lz = alongX ? 1.8 : long, col = pick([0x5a4a3c, 0x6b3a2c, 0x3f4a52, 0x55562f, 0x7a7a74]);
    if (pris(x - lx / 2, z - lz / 2, x + lx / 2, z + lz / 2, 0.5)) return;
    boiteMonde(x - lx / 2, 0.25, z - lz / 2, x + lx / 2, 1.0, z + lz / 2, 'peint', col);
    const cl = alongX ? lx * 0.5 : lx, cc = alongX ? lz : lz * 0.5;
    boiteMonde(x - cl / 2 + (alongX ? -0.2 : 0), 1.0, z - cc / 2 + (alongX ? 0 : -0.2), x + cl / 2 + (alongX ? -0.2 : 0), 1.45, z + cc / 2 + (alongX ? 0 : -0.2), 'peint', 0x2e3338, false);
    occ.push([x - lx / 2, z - lz / 2, x + lx / 2, z + lz / 2]);
  };
  for (let i = 0; i < (V.sansBlocs ? 0 : 16); i++) {
    if (rand() < 0.5) { const [c, w] = pick(rz); epave(cx + entre(-V.demiX + 8, V.demiX - 8), cz + c + entre(-w / 2 + 1.5, w / 2 - 1.5), 4.3, true); }
    else { const [c, w] = pick(rx); epave(cx + c + entre(-w / 2 + 1.5, w / 2 - 1.5), cz + entre(-V.demiZ + 8, V.demiZ - 8), 4.3, false); }
  }
  for (let i = 0; i < (V.sansBlocs ? 0 : 12); i++) {
    const horiz = rand() < 0.5, [c, w] = pick(horiz ? rz : rx), u = entre(-V.demiX + 10, V.demiX - 10), x = horiz ? cx + u : cx + c + entre(-w / 3, w / 3), zz = horiz ? cz + c + entre(-w / 3, w / 3) : cz + entre(-V.demiZ + 10, V.demiZ - 10);
    const lx = horiz ? 3.0 : 0.7, lz = horiz ? 0.7 : 3.0;
    if (pris(x - lx / 2, zz - lz / 2, x + lx / 2, zz + lz / 2, 0.8)) continue;
    boiteMonde(x - lx / 2, 0, zz - lz / 2, x + lx / 2, 1.0, zz + lz / 2, 'beton', 0x9a9a94);
    occ.push([x - lx / 2, zz - lz / 2, x + lx / 2, zz + lz / 2]);
  }

  // ---- crochet : un secteur particulier (aéroport...) ajoute ses propres éléments avec les mêmes outils ----
  if (V.hook) V.hook({ construireBatiment, boiteMonde, construireRuine, occ, pris, pick, entre, loot, mm, mats, N, ctx, rand, plan });

  // ---- on fabrique les objets fusionnés ----
  for (const k of Object.keys(mm)) { if (!mm[k].nbTriangles) continue; const m = mm[k].construire(mats[k]); m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  // ---- apparitions (2 camps face à face, aux deux bouts de la ville) et butin ----
  const libre = (x, z, y = N) => !colliders.some((b) => x > b.min.x - 0.8 && x < b.max.x + 0.8 && z > b.min.z - 0.8 && z < b.max.z + 0.8 && b.min.y < y + 1.5 && b.max.y > y + 0.2);
  const apparitions = [];
  for (const [equipe, bandeX0] of (V.bandes ?? [[0, -88], [1, 62]])) {
    const pts = [];
    for (let e = 0; e < 800 && pts.length < 8; e++) {
      const x = cx + bandeX0 + rand() * (V.largeurBande ?? 24), z = cz + (V.zSpawn ? V.zSpawn[0] + rand() * (V.zSpawn[1] - V.zSpawn[0]) : (rand() * 2 - 1) * (V.demiZ - 6));
      if (!libre(x, z) || pris(x - 0.8, z - 0.8, x + 0.8, z + 0.8) || pts.some((p) => Math.hypot(p.x - x, p.z - z) < 3.5)) continue;
      pts.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, equipe });
    }
    apparitions.push(...pts);
  }
  const pointsButin = [], zonesButin = V.zones ?? [
    { x: cx - 120, z: cz, rayon: 40, nom: V.nom + ' : ouest' }, { x: cx - 60, z: cz, rayon: 40, nom: V.nom + ' : centre-ouest' }, { x: cx, z: cz, rayon: 40, nom: V.nom + ' : centre' },
    { x: cx + 60, z: cz, rayon: 40, nom: V.nom + ' : centre-est' }, { x: cx + 120, z: cz, rayon: 40, nom: V.nom + ' : est' },
  ];
  for (const p of loot) {
    let z = zonesButin[0]; for (const zz of zonesButin) if (Math.hypot(zz.x - p.x, zz.z - p.z) < Math.hypot(z.x - p.x, z.z - p.z)) z = zz;
    pointsButin.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, zone: z.nom });
  }
  return { apparitions, zonesButin, pointsButin, stats: nb, libre, pris };
}
