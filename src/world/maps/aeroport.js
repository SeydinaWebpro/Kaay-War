// Secteur « aéroport » (Claude B) : piste de 290 m, taxiway, grand tarmac en béton, aérogare R+1, tour de contrôle, 4 hangars entrables (tes images hangar_mur / hangar_toit),
// réservoirs de carburant, un gros avion de ligne (décor praticable dessous), 4 jets AV-8B Harrier et 3 hélicoptères MH-60T (tes modèles du Drive, convertis en .glb).
// S'appuie sur le générateur de ville (ville.js) pour l'aérogare/les annexes (R+1, escalier intérieur, portes de 2,2 m, fenêtres = ouvertures).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { chargerTexture, materiauTexture, solide, batiment } from './outils.js';
import { construireVille } from './ville.js';

export const AEROPORT = { id: 'aeroport', nom: 'Aéroport', cx: 310, cz: -181, demiX: 150, demiZ: 95, niveau: 0.9, rc: 190, unie: true, sansBlocs: true,
  rues: { x: [], z: [] }, graine: 21, bandes: [[0, -138], [1, 110]], largeurBande: 28, zSpawn: [-3, 45] };

const DOSSIER = './models/private/avions/', TEXTURES = './models/private/textures/avions/';
const chargeur = new GLTFLoader(), modeles = new Map(), materiaux = new Map(), texLoader = new THREE.TextureLoader();
function materiau(nom) {
  if (!materiaux.has(nom)) {
    const t = texLoader.load(TEXTURES + nom + '.jpg', undefined, undefined, () => {});
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    materiaux.set(nom, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  }
  return materiaux.get(nom);
}
function chargerAvion(id) {
  if (!modeles.has(id)) {
    const p = chargeur.loadAsync(DOSSIER + id + '.glb').then((gltf) => {
      gltf.scene.traverse((o) => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = materiau(o.material?.name || 'mat0_c'); o.castShadow = o.receiveShadow = true; } });
      return gltf.scene;
    });
    p.catch(() => modeles.delete(id));
    modeles.set(id, p);
  }
  return modeles.get(id);
}

export function construireAeroport(ctx, rand) {
  const A = AEROPORT, cx = A.cx, cz = A.cz, N = A.niveau;
  const groupe = ctx.groupe;
  const W = (lx) => cx + lx, Z = (lz) => cz + lz;
  const mat = (o) => new THREE.MeshLambertMaterial(o);
  let avertis = false;

  const resultat = construireVille(ctx, rand, { ...A, zones: [
    { x: W(-110), z: Z(40), rayon: 40, nom: 'Aéroport : aérogare' }, { x: W(0), z: Z(20), rayon: 45, nom: 'Aéroport : tarmac' },
    { x: W(30), z: Z(70), rayon: 35, nom: 'Aéroport : hangars' }, { x: W(110), z: Z(25), rayon: 35, nom: 'Aéroport : carburant' }, { x: W(0), z: Z(-50), rayon: 45, nom: 'Aéroport : piste' } ],
  hook: (o) => {
    const { construireBatiment, boiteMonde, occ, loot, plan } = o;
    const pave = (lx0, lz0, lx1, lz1, y, tex, repet, off, teinte = 0xd0d0d0) => plan(W(lx0), Z(lz0), W(lx1), Z(lz1), y, materiauTexture(tex, teinte, lx1 - lx0, lz1 - lz0, repet, { polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off }), off);

    // ---- sol : tarmac en béton, piste et taxiway en bitume ----
    pave(-146, -5, 146, 92, 0.04, 'sol_trottoir.jpg', 6, -2, 0xc4c4bd);
    pave(-146, -19, 146, -5, 0.05, 'sol_asphalte.jpg', 8, -3, 0xbdbdbd);                      // taxiway
    pave(-146, -67, 146, -33, 0.05, 'sol_asphalte.jpg', 8, -3, 0xb0b0b0);                     // piste
    for (const lx of [-110, -30, 50, 118]) pave(lx - 7, -33, lx + 7, -19, 0.055, 'sol_asphalte.jpg', 8, -4, 0xbdbdbd);   // bretelles
    // marquages (une seule forme par couleur)
    const bl = { P: [], I: [] }, ja = { P: [], I: [] };
    const quad = (m, x0, z0, x1, z1, y) => { const b = m.P.length / 3; m.P.push(W(x0), N + y, Z(z0), W(x1), N + y, Z(z0), W(x1), N + y, Z(z1), W(x0), N + y, Z(z1)); m.I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (let x = -120; x < 110; x += 36) quad(bl, x, -50.6, x + 22, -49.4, 0.07);             // ligne centrale
    for (const sg of [-1, 1]) {
      for (let k = 0; k < 8; k++) quad(bl, sg < 0 ? -142 : 128, -64 + k * 4, sg < 0 ? -128 : 142, -62.6 + k * 4, 0.07);    // seuils
      quad(bl, -146, -66.4, 146, -65.8, 0.07); quad(bl, -146, -34.2, 146, -33.6, 0.07);      // bords de piste
    }
    quad(bl, -100, -57, -76, -55, 0.07); quad(bl, -100, -45, -76, -43, 0.07); quad(bl, 76, -57, 100, -55, 0.07); quad(bl, 76, -45, 100, -43, 0.07);   // zones de touche
    quad(ja, -146, -12.15, 146, -11.85, 0.07);                                                  // axe du taxiway
    for (const lx of [-110, -30, 50, 118]) quad(ja, lx - 0.15, -33, lx + 0.15, -19, 0.07);
    for (const [m, col] of [[bl, 0xe8e8e0], [ja, 0xd9ad1f]]) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3)); g.setIndex(m.I); g.computeVertexNormals?.();
      scene_add(new THREE.Mesh(g, mat({ color: col, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })));
    }
    function scene_add(m) { ctx.scene.add(m); }

    // ---- aérogare R+1 (porte large côté tarmac), annexes ----
    construireBatiment({ x: W(-105), z: Z(62), W: 50, D: 20, etages: 2, rot: 180, cle: 'peint', teinte: 0xd8d4c8, dec: 0, breche: null, boutique: true, toitAcces: false, cote: 1 });
    construireBatiment({ x: W(57.5), z: Z(70), W: 10, D: 12, etages: 1, rot: 180, cle: 'peint', teinte: 0xc9a86a, dec: 0, breche: null, boutique: false, toitAcces: false, cote: 1 });
    construireBatiment({ x: W(112), z: Z(42), W: 16, D: 10, etages: 1, rot: 0, cle: 'peint', teinte: 0xa9b8c4, dec: 0, breche: null, boutique: false, toitAcces: false, cote: -1 });

    // ---- tour de contrôle (décor plein : fût + cabine vitrée) ----
    {
      const tx = -92, tz = 28;
      boiteMonde(W(tx - 4), 0, Z(tz - 4), W(tx + 4), 17, Z(tz + 4), 'peint', 0xcfcac0);
      boiteMonde(W(tx - 7), 17, Z(tz - 7), W(tx + 7), 21, Z(tz + 7), 'peint', 0x58707f);
      boiteMonde(W(tx - 8), 21, Z(tz - 8), W(tx + 8), 21.8, Z(tz + 8), 'peint', 0xa0a09a, false);
      boiteMonde(W(tx - 0.2), 21.8, Z(tz - 0.2), W(tx + 0.2), 28, Z(tz + 0.2), 'peint', 0x9a2a2a, false);
      occ.push([W(tx - 9), Z(tz - 9), W(tx + 9), Z(tz + 9)]);
    }

    // ---- 4 hangars entrables (images hangar_mur / hangar_toit), grande porte côté tarmac ----
    const hangars = [[-45, 56, 36], [22, 56, 36], [100, 70, 44], [-132, 40, 30]];
    const posHangar = [];
    for (const [lx, w, d] of hangars.slice(0, 3)) {
      const lz = 52 + d / 2;
      batiment(ctx, { x: W(lx), y: N, z: Z(lz), W: w, D: d, H: 12, rot: 180, porte: { l: 24, h: 9 }, mur: { texture: 'hangar_mur.jpg', metres: 6 }, toit: { type: 'voute', h: 4.5, texture: 'hangar_toit.jpg', couleur: 0xffffff }, sol: 0x6a6a66, fenetres: false });
      occ.push([W(lx - w / 2 - 1), Z(lz - d / 2 - 1), W(lx + w / 2 + 1), Z(lz + d / 2 + 1)]);
      posHangar.push({ lx, lz, w, d });
      loot.push({ x: W(lx - w / 4), y: N + 0.05, z: Z(lz) + (rand() - 0.5) * (d - 12) }, { x: W(lx + w / 4), y: N + 0.05, z: Z(lz) + (rand() - 0.5) * (d - 12) }, { x: W(lx + w / 6), y: N + 0.05, z: Z(lz - d / 2 + 5) });
    }

    // ---- réservoirs de carburant (citerne.jpg) ----
    const matCuve = materiauTexture('citerne.jpg', 0xffffff, 10, 10, 10);
    for (const [lx, lz] of [[130, 8], [130, 24]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 9, 28), matCuve); c.position.set(W(lx), N + 4.5, Z(lz)); c.castShadow = c.receiveShadow = true; ctx.scene.add(c);
      solide(ctx, W(lx - 4), Z(lz - 4), W(lx + 4), Z(lz + 4), N, N + 9); occ.push([W(lx - 5), Z(lz - 5), W(lx + 5), Z(lz + 5)]);
    }
    loot.push({ x: W(118), y: N + 0.05, z: Z(16) });

    // ---- avions : modèles .glb (si absents, boîtes grises) + collisions simples ----
    const modele = (id, lx, lz, rot, dims, colliders) => {
      const x = W(lx), z = Z(lz), a = rot * Math.PI / 180, ca = Math.round(Math.cos(a)), sa = Math.round(Math.sin(a));
      const mw = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca];
      for (const [u0, v0, u1, v1, y0, y1] of colliders) { const [ax, az] = mw(u0, v0), [bx, bz] = mw(u1, v1); solide(ctx, ax, az, bx, bz, N + y0, N + y1); }
      const [dw, dh, dl] = dims, ex = Math.abs(dw * ca + dl * sa), ez = Math.abs(dl * ca + dw * sa);
      occ.push([x - ex / 2 - 1, z - ez / 2 - 1, x + ex / 2 + 1, z + ez / 2 + 1]);
      chargerAvion(id).then((m) => {
        if (!groupe.parent && !groupe.isScene) return;
        const c = m.clone(true); c.position.set(x, N, z); c.rotation.y = a; groupe.add(c);
      }).catch((e) => {
        if (!avertis) { avertis = true; console.warn('[aéroport] modèles absents (public/models/private/avions/) : boîtes grises à la place.', e?.message ?? e); }
        const b = new THREE.Mesh(new THREE.BoxGeometry(dw * 0.6, dh * 0.5, dl * 0.8), mat({ color: 0x8a8f96 })); b.position.set(x, N + dh * 0.25, z); b.rotation.y = a; groupe.add(b);
      });
      loot.push({ x: mw(dw / 2 + 1.5, 0)[0], y: N + 0.05, z: mw(dw / 2 + 1.5, 0)[1] });
    };
    const HAR = [9.3, 4.5, 14.1], COL_HAR = [[-0.9, -6.6, 0.9, 6.6, 0, 2.6], [-4.6, -2.5, 4.6, 2.5, 0, 1.5]];
    const HEL = [13.9, 6.0, 19.8], COL_HEL = [[-1.6, -5.5, 1.6, 5.5, 0, 3.4]];
    [-78, -62, -46, -30].forEach((lx, i) => modele('harrier', lx, 20, i % 2 ? 0 : 180, HAR, COL_HAR));
    modele('helico', 82, 18, 0, HEL, COL_HEL); modele('helico', 104, 18, 90, HEL, COL_HEL);
    modele('harrier', 22, 80, 0, HAR, COL_HAR);                 // un jet dans le hangar 2
    modele('helico', 100, 80, 0, HEL, COL_HEL);               // un hélicoptère dans le hangar 3

    // ---- gros avion de ligne (décor) : fuselage 48 m, ailes à 2 m du sol : on passe dessous ----
    {
      const lx = 40, lz = 22, blanc = mat({ color: 0xe9e9e4 }), gris = mat({ color: 0x8e949b }), bleu = mat({ color: 0x2f5f8f });
      const m = (geo, mt, x, y, z, rz = 0, ry = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(W(lx + x), N + y, Z(lz + z)); o.rotation.z = rz; o.rotation.y = ry; o.castShadow = o.receiveShadow = true; ctx.scene.add(o); return o; };
      m(new THREE.CylinderGeometry(3.2, 3.2, 44, 20), blanc, 0, 5.1, 0, Math.PI / 2);                     // fuselage
      m(new THREE.SphereGeometry(3.2, 16, 12), blanc, 22, 5.1, 0);                                         // nez
      m(new THREE.CylinderGeometry(3.2, 1.2, 8, 20), blanc, -25.5, 5.6, 0, Math.PI / 2);                   // cône arrière
      m(new THREE.CylinderGeometry(3.25, 3.25, 44, 20, 1, true), bleu, 0, 5.1, 0, Math.PI / 2).scale.set(0.9, 0.06, 0.9);   // liseré bleu
      m(new THREE.BoxGeometry(9, 0.7, 46), blanc, 2, 2.3, 0);                                               // ailes (dessus à 2,65 m)
      m(new THREE.BoxGeometry(3.6, 0.5, 15), blanc, -26, 5.6, 0);                                           // stabilisateurs
      m(new THREE.BoxGeometry(5, 9, 0.5), bleu, -25, 11.5, 0);                                              // dérive
      for (const sg of [-1, 1]) for (const dz of [10, 18]) m(new THREE.CylinderGeometry(1.5, 1.4, 5, 16), gris, 4, 1.0, sg * dz, Math.PI / 2);   // 4 réacteurs
      solide(ctx, W(lx - 22), Z(lz - 3.2), W(lx + 25), Z(lz + 3.2), N + 1.9, N + 8.4);                       // fuselage : on passe dessous
      solide(ctx, W(lx - 2.5), Z(lz - 23), W(lx + 6.5), Z(lz + 23), N + 1.95, N + 2.7);                      // ailes
      for (const [gx, gz] of [[16, 0], [0, -3], [0, 3], [-2, 14], [-2, -14]]) solide(ctx, W(lx + gx - 0.4), Z(lz + gz - 0.4), W(lx + gx + 0.4), Z(lz + gz + 0.4), N, N + 2);   // trains d'atterrissage
      occ.push([W(lx - 30), Z(lz - 24), W(lx + 28), Z(lz + 24)]);
      loot.push({ x: W(lx - 8), y: N + 0.05, z: Z(lz + 8) }, { x: W(lx + 10), y: N + 0.05, z: Z(lz - 8) });
    }
    // butin sur la piste et le taxiway
    loot.push({ x: W(-60), y: N + 0.05, z: Z(-50) }, { x: W(10), y: N + 0.05, z: Z(-50) }, { x: W(70), y: N + 0.05, z: Z(-12) }, { x: W(-10), y: N + 0.05, z: Z(-12) });
  } });
  return resultat;
}
