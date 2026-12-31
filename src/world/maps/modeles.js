// Bâtiments du pack « village Asset Low-poly » (convertis par Claude B : ~4 000 triangles chacun, textures 512 px).
// Les fichiers sont dans public/models/private/village/*.glb et public/models/private/textures/village/*.jpg (jamais sur GitHub : livrés dans le ZIP).
// placerModele() pose un bâtiment tout de suite avec sa collision (boîte), puis charge le modèle ; si le fichier manque, une simple boîte beige reste à la place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { solide, solideLinteau, enregistrerPorte, decouperMur, FENETRE, marquerAppui, enregistrerFenetre, cadreFenetre } from './outils.js';

// largeur (x), hauteur, profondeur (z) en mètres, à rotation 0 ; la façade (porte) regarde vers +z
// Positions d'ORIGINE du pack (mètres, x/z du centre, y = hauteur du bas) : le village est reconstitué exactement comme dans le fichier d'origine.
export const PACK_VILLAGE = {
  maison_01: { x: -17.78, z: -12.11, y: -0.02, w: 7.8, h: 6.1, d: 11.9 },
  maison_02: { x: -6.93, z: -11.7, y: -0.01, w: 12.0, h: 10.6, d: 6.7 },
  maison_03: { x: -12.29, z: 12.59, y: -0.0, w: 8.1, h: 6.8, d: 7.2 },
  maison_04: { x: 40.69, z: 28.68, y: 0.05, w: 5.9, h: 5.1, d: 4.9 },
  maison_05: { x: -24.0, z: 13.12, y: 0.03, w: 8.2, h: 4.8, d: 8.9 },
  maison_06: { x: 19.09, z: 31.97, y: -0.01, w: 5.8, h: 5.3, d: 5.0 },
  maison_07: { x: 5.53, z: -13.41, y: -0.0, w: 9.6, h: 10.0, d: 11.2 },
  maison_08: { x: 39.28, z: 42.29, y: -0.27, w: 6.1, h: 4.4, d: 4.8 },
  p_09: { x: 28.3, z: 43.11, y: -0.02, w: 3.4, h: 4.2, d: 4.8 },
  p_10: { x: 40.58, z: 77.07, y: 0.1, w: 3.4, h: 4.2, d: 4.8 },
  maison_11: { x: -27.96, z: -11.43, y: -0.03, w: 10.0, h: 5.7, d: 11.4 },
  p_12: { x: 34.19, z: 58.56, y: -0.16, w: 15.5, h: 6.0, d: 7.2 },
  boutique_13: { x: -51.76, z: -8.67, y: -0.06, w: 6.8, h: 6.7, d: 10.6 },
  maison_14: { x: -39.0, z: -10.72, y: -0.01, w: 9.7, h: 7.8, d: 10.0 },
  p_15: { x: -5.64, z: 29.62, y: -0.16, w: 6.2, h: 6.0, d: 15.1 },
  maison_16: { x: -36.5, z: 23.61, y: 0.03, w: 6.1, h: 5.7, d: 4.7 },
  grange_17: { x: 27.24, z: -8.4, y: 0.01, w: 9.9, h: 4.1, d: 10.4 },
  grange_18: { x: 14.58, z: -11.85, y: -0.04, w: 5.7, h: 6.9, d: 9.0 },
  chateau_eau: { x: -40.73, z: 8.33, y: -0.17, w: 8.2, h: 13.5, d: 3.7 },
  p_20: { x: -9.41, z: 29.7, y: 0.03, w: 6.2, h: 3.1, d: 15.2 },
  phare: { x: 48.59, z: 36.38, y: 0.02, w: 3.5, h: 10.8, d: 3.3 },
  p_22: { x: 32.46, z: 75.87, y: 0.12, w: 12.0, h: 0.3, d: 6.9 },
  p_23: { x: 32.46, z: 67.3, y: 0.12, w: 12.0, h: 0.3, d: 6.9 },
  maison_24: { x: 22.44, z: 44.88, y: -0.02, w: 4.6, h: 4.2, d: 2.9 },
  p_25: { x: 40.36, z: 65.55, y: 0.11, w: 2.3, h: 3.4, d: 3.7 },
  p_26: { x: -18.66, z: 61.05, y: 0.0, w: 2.4, h: 0.9, d: 1.6 },
  boutique_27: { x: 40.41, z: -9.11, y: -0.08, w: 9.2, h: 4.8, d: 10.8 },
  boutique_28: { x: 51.63, z: -8.87, y: -0.05, w: 7.1, h: 4.9, d: 11.4 },
  p_29: { x: 10.5, z: 71.83, y: 0.0, w: 3.7, h: 2.7, d: 4.4 },
  p_30: { x: -16.1, z: 61.01, y: 0.01, w: 1.2, h: 0.9, d: 1.4 },
  p_31: { x: 5.97, z: 71.66, y: 0.0, w: 3.7, h: 2.7, d: 2.8 },
  p_32: { x: -4.65, z: 31.96, y: 0.14, w: 1.9, h: 1.2, d: 2.3 },
  p_33: { x: -9.31, z: 28.91, y: 0.13, w: 1.9, h: 1.2, d: 2.3 },
  p_34: { x: -13.29, z: 60.96, y: -0.01, w: 1.9, h: 1.2, d: 2.3 },
  p_35: { x: 16.87, z: 44.47, y: 0.09, w: 3.7, h: 3.1, d: 4.3 },
  p_36: { x: -42.07, z: 33.38, y: -0.02, w: 19.3, h: 5.9, d: 36.4 },
  p_37: { x: -11.69, z: 30.97, y: 0.12, w: 1.1, h: 1.1, d: 1.3 },
  p_38: { x: -29.67, z: 62.35, y: -0.01, w: 1.4, h: 1.3, d: 1.7 },
  p_39: { x: -19.32, z: 38.38, y: 0.07, w: 27.8, h: 1.0, d: 31.6 },
  p_40: { x: 32.53, z: 42.79, y: -0.08, w: 2.0, h: 3.1, d: 4.3 },
  p_41: { x: -31.64, z: 61.77, y: -0.0, w: 1.4, h: 1.6, d: 1.3 },
  p_42: { x: -9.1, z: 31.57, y: 0.12, w: 2.4, h: 0.9, d: 1.6 },
  p_43: { x: 39.81, z: 68.98, y: 0.02, w: 2.1, h: 0.9, d: 2.3 },
  p_44: { x: 13.91, z: 72.49, y: 0.03, w: 1.1, h: 2.7, d: 2.7 },
  p_45: { x: -33.67, z: 62.8, y: -0.0, w: 1.4, h: 0.8, d: 1.3 },
  p_46: { x: 39.92, z: 61.21, y: 0.02, w: 2.1, h: 0.9, d: 1.5 },
  p_47: { x: 39.75, z: 58.16, y: 0.02, w: 1.6, h: 0.9, d: 1.5 },
  p_48: { x: -43.18, z: 48.26, y: 0.02, w: 14.5, h: 1.0, d: 20.7 },
  p_49: { x: -5.42, z: 34.99, y: 0.17, w: 1.5, h: 0.8, d: 1.5 },
  p_50: { x: -11.48, z: 32.93, y: 0.17, w: 0.6, h: 0.8, d: 1.8 },
  p_51: { x: 8.02, z: 20.97, y: -0.0, w: 0.9, h: 0.8, d: 1.8 },
  p_52: { x: -21.77, z: 61.25, y: -0.0, w: 0.6, h: 0.8, d: 1.8 },
  p_53: { x: -7.53, z: 28.88, y: 0.12, w: 1.2, h: 0.9, d: 1.4 },
  p_54: { x: -3.73, z: 73.3, y: -0.01, w: 0.3, h: 2.2, d: 0.3 },
  p_55: { x: -4.54, z: 29.86, y: 0.14, w: 0.9, h: 0.8, d: 0.9 },
  p_56: { x: 9.3, z: 22.25, y: -0.05, w: 0.9, h: 0.8, d: 0.9 },
  p_57: { x: 39.63, z: 59.76, y: 0.11, w: 0.9, h: 0.8, d: 0.9 },
  p_58: { x: -10.82, z: 60.82, y: 0.0, w: 0.9, h: 0.8, d: 0.9 },
  p_59: { x: -3.31, z: 33.58, y: 0.17, w: 0.7, h: 0.8, d: 0.7 },
  p_60: { x: -31.47, z: 63.98, y: -0.0, w: 0.7, h: 0.8, d: 0.7 },
  p_61: { x: -20.52, z: 61.12, y: -0.11, w: 0.4, h: 0.5, d: 0.4 },
  p_62: { x: -14.58, z: 67.82, y: -0.03, w: 1.4, h: 1.2, d: 2.0 },
  p_63: { x: -7.69, z: 36.75, y: 0.17, w: 1.1, h: 0.3, d: 0.3 },
  p_64: { x: -21.31, z: 67.82, y: -0.01, w: 2.2, h: 0.6, d: 2.5 },
  p_65: { x: -9.15, z: 67.82, y: -0.03, w: 1.7, h: 1.2, d: 2.1 },
  p_66: { x: -7.36, z: 67.68, y: -0.0, w: 1.0, h: 0.6, d: 0.9 },
  p_67: { x: -17.73, z: 67.82, y: -0.07, w: 4.0, h: 3.4, d: 2.7 },
  p_68: { x: -5.38, z: 65.39, y: -0.15, w: 1.5, h: 1.0, d: 1.5 },
  p_69: { x: -23.73, z: 67.82, y: -0.0, w: 1.4, h: 0.6, d: 1.1 },
  p_70: { x: -11.81, z: 67.82, y: 0.02, w: 2.2, h: 2.4, d: 2.3 },
  p_71: { x: -22.68, z: 60.77, y: -0.01, w: 0.5, h: 0.5, d: 0.0 },
  p_72: { x: 7.67, z: 18.53, y: -0.01, w: 0.7, h: 0.3, d: 0.3 },
  p_73: { x: 19.5, z: 72.3, y: 0.0, w: 5.5, h: 1.7, d: 2.6 },
  p_74: { x: -9.8, z: 60.81, y: 0.0, w: 0.4, h: 0.4, d: 0.4 },
  p_75: { x: 17.78, z: 64.13, y: 0.07, w: 5.2, h: 1.0, d: 1.1 },
  p_76: { x: 15.21, z: 56.59, y: 0.07, w: 1.8, h: 1.0, d: 5.2 },
  p_77: { x: 20.16, z: 55.73, y: 0.02, w: 3.9, h: 1.0, d: 5.2 },
  p_78: { x: -6.38, z: 28.94, y: 0.12, w: 0.4, h: 0.5, d: 0.3 },
  p_80: { x: -3.01, z: 27.16, y: 0.18, w: 0.4, h: 0.6, d: 1.5 },
  p_81: { x: 7.98, z: 24.43, y: 0.01, w: 1.5, h: 0.6, d: 0.4 },
  p_82: { x: 41.05, z: 58.59, y: 0.08, w: 0.4, h: 0.6, d: 1.5 },
  p_83: { x: 41.49, z: 68.61, y: 0.08, w: 0.4, h: 0.6, d: 1.5 },
  p_84: { x: 41.71, z: 72.76, y: 0.08, w: 0.4, h: 0.6, d: 1.5 },
  p_85: { x: -26.24, z: 63.2, y: 0.0, w: 1.5, h: 0.6, d: 0.4 },
  p_00: { x: 21.92, z: 36.55, y: -2.05, w: 52.8, h: 14.1, d: 72.4 }
};

const DOSSIER = './models/private/village/', TEXTURES = './models/private/textures/village/';
const chargeur = new GLTFLoader(), modeles = new Map(), materiaux = new Map(), texLoader = new THREE.TextureLoader();
let avertis = false;

function materiau(nom) {
  if (materiaux.has(nom)) return materiaux.get(nom);
  let m;
  if (nom.startsWith('kd_')) m = new THREE.MeshLambertMaterial({ color: parseInt(nom.slice(3), 16), side: THREE.DoubleSide });
  else {
    const t = texLoader.load(TEXTURES + nom + '.jpg', undefined, undefined, () => {});
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
  }
  materiaux.set(nom, m); return m;
}

function charger(id) {
  if (!modeles.has(id)) {
    const p = chargeur.loadAsync(DOSSIER + id + '.glb').then((gltf) => {
      gltf.scene.traverse((o) => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = materiau(o.material?.name || 'kd_a09878'); o.castShadow = o.receiveShadow = true; } });
      return gltf.scene;
    });
    p.catch(() => modeles.delete(id));
    modeles.set(id, p);
  }
  return modeles.get(id);
}

// Intérieur praticable : murs creux avec une porte (1,6 m) au milieu de la façade (côté +z), sol et plafond. On voit le décor du modèle depuis l'extérieur ;
// à l'intérieur, un revêtement beige simple (aussi utile pour boucher les fissures du modèle décimé). Le modèle lui-même n'a pas de vraie porte percée : on traverse la porte dessinée.
const matInt = new THREE.MeshLambertMaterial({ color: 0xe8dcc0, side: THREE.DoubleSide }), matSol = new THREE.MeshLambertMaterial({ color: 0x8a6a48 });
function interieur(ctx, info, x, z, rot) {
  const a = rot * Math.PI / 180, ca = Math.round(Math.cos(a)), sa = Math.round(Math.sin(a));
  const monde = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];
  const hw = info.w / 2 - 0.3, hd = info.d / 2 - 0.3, T = 0.5, ih = Math.min(3.3, info.h - 0.6), P = 0.8;   // P = demi-largeur de la porte
  const piece = (lx0, lz0, lx1, lz1, y0, y1, visible = true, mat = matInt, linteau = false) => {
    const [ax, az] = monde(lx0, lz0), [bx, bz] = monde(lx1, lz1);
    if (linteau) solideLinteau(ctx, ax, az, bx, bz, y0, y1); else solide(ctx, ax, az, bx, bz, y0, y1);
    if (visible) { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(bx - ax), y1 - y0, Math.abs(bz - az)), mat); m.position.set((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2); m.castShadow = m.receiveShadow = true; ctx.groupe.add(m); }
  };
  const H = info.h;
  piece(-hw, -hd, hw, -hd + T, 0, H);               // fond
  // Côtés avec de vraies fenêtres (étape 66, Claude A) : deux par côté quand la maison est assez grande. Le joueur les enjambe (Espace), les bots les traversent.
  const centres = H >= 3 && hd >= 2.6 ? [-hd / 2, hd / 2] : [];
  for (const sg of [-1, 1]) {
    const x0 = sg < 0 ? -hw : hw - T, x1 = sg < 0 ? -hw + T : hw;
    const { pleins, trous } = decouperMur(-hd, hd, centres);
    for (const [a0, a1] of pleins) piece(x0, a0, x1, a1, 0, H);
    for (const [a0, a1] of trous) {
      piece(x0, a0, x1, a1, 0, FENETRE.appui);
      { const [ax, az] = monde(x0, a0), [bx, bz] = monde(x1, a1); marquerAppui(ctx, ax, az, bx, bz, FENETRE.appui); }
      piece(x0, a0, x1, a1, FENETRE.haut, H, true, matInt, true); // linteau (pas dans la grille de collision : voir solideLinteau)
      const [mx, mz] = monde(sg * (hw - T / 2), (a0 + a1) / 2);
      enregistrerFenetre(ctx, mx, mz, sg * ca, -sg * sa, T + 0.3);
      // cadre sur la face extérieure du modèle (un peu plus loin que l'intérieur creux)
      const cadre = new THREE.Group(); cadreFenetre(cadre, sg * (info.w / 2 + 0.02), (a0 + a1) / 2, 'x', sg);
      const [gx, gz] = monde(0, 0); cadre.position.set(gx, info.y ?? 0, gz); cadre.rotation.y = rot * Math.PI / 180; ctx.groupe.add(cadre);
    }
  }
  { const [px, pz] = monde(0, hd - T / 2); enregistrerPorte(ctx, px, pz, sa, ca); } // (étape 66) pour les chemins des bots
  piece(-hw, hd - T, -P, hd, 0, H);                 // façade, à gauche de la porte
  piece(P, hd - T, hw, hd, 0, H);                   // façade, à droite de la porte
  piece(-P, hd - T, P, hd, 2.3, H);                 // linteau
  piece(-hw, -hd, hw, hd, ih, H);                   // plafond + toit plein
  const [fx, fz] = monde(0, 0);                      // sol intérieur (visuel seul)
  const sol = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(info.w * ca + info.d * sa) - 1, 0.05, Math.abs(info.d * ca + info.w * sa) - 1), matSol); sol.position.set(fx, 0.03, fz); sol.receiveShadow = true; ctx.groupe.add(sol);
}

// rot = 0 / 90 / 180 / 270 (même convention que batiment() : la porte regarde vers +z quand rot = 0). Renvoie l'emprise {x0,z0,x1,z1}.
// entrer = true (par défaut pour maisons, boutiques et granges) : on peut y entrer ; phare et château d'eau restent pleins.
export function placerModele(ctx, id, x, z, rot = 0, entrer = /^(maison|boutique|grange)/.test(id), solideSimple = true) {
  const info = PACK_VILLAGE[id];
  if (!info) throw new Error('modèle inconnu : ' + id);
  const tourne = rot === 90 || rot === 270, w = tourne ? info.d : info.w, d = tourne ? info.w : info.d;
  if (entrer) interieur(ctx, info, x, z, rot);
  else if (solideSimple) solide(ctx, x - w / 2 + 0.2, z - d / 2 + 0.2, x + w / 2 - 0.2, z + d / 2 - 0.2, 0, Math.max(0.5, info.h + (info.y ?? 0)));
  const groupe = ctx.groupe;
  charger(id).then((modele) => {
    if (!groupe.parent && !groupe.isScene) return;                       // la carte a été changée entre-temps
    const m = modele.clone(true); m.position.set(x, info.y ?? 0, z); m.rotation.y = rot * Math.PI / 180; groupe.add(m);
  }).catch((e) => {
    if (!avertis) { avertis = true; console.warn('[village] modèles du pack absents (public/models/private/village/) : boîtes simples à la place.', e?.message ?? e); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, info.h, d - 0.6), new THREE.MeshLambertMaterial({ color: 0xd9c9a8 }));
    b.position.set(x, info.h / 2, z); groupe.add(b);
  });
  return { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2 };
}
