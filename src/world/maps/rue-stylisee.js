// Carte 4 : Rue Stylisée (Claude B). 140 x 140 m, sol plat, mode classique (équipe 0 à l'ouest, équipe 1 à l'est).
// Deux grandes rues en croix (14 m de large), une place avec fontaine au croisement, 4 quartiers de 3 x 3 pâtés de maisons séparés par des ruelles de 4 m.
// 8 magasins où l'on peut entrer (le toit plat est accessible par un escalier extérieur dans la ruelle), les autres bâtiments sont des blocs pleins hauts.
// Des voitures et des barrières servent de couverts dans les rues. Tout est fabriqué dans le code : à remplacer par les pièces du pack « City Street Stylized »
// quand il sera disponible (même plan, mêmes emplacements).
import * as THREE from 'three';
import { creerAmbiance, aleatoire, matCouleur, materiauTexture, chargerTexture, solide, plancher, batiment, semerArbres, MaillageBoites } from './outils.js';

export const info = { id: 'rue-stylisee', nom: 'Rue Stylisée', demiTaille: 70, modes: ['classique'] };
const H = 70;
const TEINTES = [0xf0e4d0, 0xe6c9a8, 0xd0dce6, 0xe8d0d0, 0xd7e6d0, 0xf2e6a0, 0xc8d4f0, 0xe9d8c4];
const CELLULES = [[9, 23], [27, 43], [47, 61]];   // intervalles (distance au centre) des pâtés ; entre eux : ruelles de 4 m
const VOITURES = [0xc8453a, 0x3f6fb5, 0xe0b840, 0x4a9a68, 0xe8e8e8, 0x6a4a8a, 0xe07a30, 0x2e3438];

export function construire(ctx) {
  const { scene, colliders } = ctx;
  const rand = aleatoire(7070);
  ctx.definirTerrain(null);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 60, brumeFin: 170 });

  // --- sol : asphalte partout, puis trottoirs, place, marquages ---
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x9a9da0, map: chargerTexture('sol_asphalte_fissures.jpg') }));
  if (sol.material.map && sol.material.map.repeat) sol.material.map.repeat.set(300 / 6, 300 / 6);
  sol.rotation.x = -Math.PI / 2; sol.position.y = -0.02; scene.add(sol);
  const facade = new MaillageBoites(6), paves = new MaillageBoites(3), marques = new MaillageBoites(4), beton = new MaillageBoites(4), metal = new MaillageBoites(3), voitures = new MaillageBoites(3);

  // coordonnées d'un quartier : (u, v) = distances au centre ; swap = les deux axes sont échangés. Renvoie [x, z] dans le monde.
  const mp = (sx, sz, swap, u, v) => (swap ? [sx * v, sz * u] : [sx * u, sz * v]);
  const boite = (mm, sx, sz, swap, u0, v0, u1, v1, y0, y1, couleur, { collide = true, walk = false } = {}) => {
    const [xa, za] = mp(sx, sz, swap, u0, v0), [xb, zb] = mp(sx, sz, swap, u1, v1);
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = Math.min(za, zb), z1 = Math.max(za, zb);
    mm.ajouter(x0, y0, z0, x1, y1, z1, couleur);
    if (collide) solide(ctx, x0, z0, x1, z1, y0, y1);
    if (walk) plancher(ctx, x0, z0, x1, z1, y1);
  };
  const SIGNES = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

  // place (pavée) et trottoirs le long des rues
  paves.ajouter(-14, 0, -14, 14, 0.06, 14, 0xcfc8bb, false);
  for (const [sx, sz] of SIGNES) for (const swap of [false, true]) boite(paves, sx, sz, swap, 14, 7, 69.9, 9, 0, 0.05, 0xb8b4aa, { collide: false });
  // marquages blancs : tirets au milieu des rues, passages piétons à l'entrée de la place
  for (const [sx, sz] of SIGNES) for (const swap of [false, true]) {
    for (let u = 18; u < 50; u += 6) boite(marques, sx, sz, swap, u, -0.1, u + 3, 0.1, 0.0, 0.035, 0xf2f2f2, { collide: false });
    for (let v = 1; v < 7; v += 1.2) boite(marques, sx, sz, swap, 15.2, v, 16.4, v + 0.6, 0.0, 0.04, 0xf2f2f2, { collide: false });
  }

  // --- mur d'enceinte (6 m) ---
  for (const [x0, z0, x1, z1] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) { beton.ajouter(x0, 0, z0, x1, 6, z1, 0xbdb8ae, false); solide(ctx, x0, z0, x1, z1, 0, 6); }

  // --- les pâtés de maisons ---
  const murs = [];
  let teinte = 0;
  const couleurBloc = () => TEINTES[teinte++ % TEINTES.length];
  for (const [sx, sz] of SIGNES) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      if ((i === 0 && j === 0) || (i === 1 && j === 0) || (i === 0 && j === 1)) continue;      // place + 2 magasins
      const [u0, u1] = CELLULES[i], [v0, v1] = CELLULES[j];
      if ((i === 1 && j === 1) || (i === 2 && j === 2)) continue;                              // cours ouvertes (couverts), faites plus bas
      boite(facade, sx, sz, false, u0, v0, u1, v1, 0, 8 + Math.floor(rand() * 7), couleurBloc());
    }
    // fond de quartier : blocs hauts contre le mur
    boite(facade, sx, sz, false, 62, 9, 69.9, 69.9, 0, 11, couleurBloc());
    boite(facade, sx, sz, false, 9, 62, 61.9, 69.9, 0, 10, couleurBloc());
    // cours : couverts (bennes, caisses, mur bas)
    for (const [u, v, w, d, h, c] of [[30, 30, 3, 1.5, 1.3, 0x3f6a4f], [40, 32, 3, 1.5, 1.3, 0x3f6a4f], [33, 39, 1.8, 1.8, 1.5, 0xc98a52], [39, 40, 1.8, 1.8, 1.5, 0xc98a52]])
      boite(metal, sx, sz, false, u - w / 2, v - d / 2, u + w / 2, v + d / 2, 0, h, c);
    boite(beton, sx, sz, false, 50, 53, 58, 54, 0, 2.4, 0xb5b0a6);
    for (const [u, v] of [[50, 57.5], [58, 49.5], [54, 58.5]]) boite(metal, sx, sz, false, u - 1, v - 1, u + 1, v + 1, 0, 1.5, 0xc98a52);
    boite(beton, sx, sz, false, 48, 49, 50, 51, 0, 1.2, 0xb5b0a6);
  }

  // --- magasins accessibles : une boutique le long de chaque rue, escalier extérieur vers le toit ---
  const zonesAcces = [], butinMag = [];
  const vitrineMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: chargerTexture('vitrine.jpg', { miroir: false }), side: THREE.DoubleSide });
  if (vitrineMat.map && vitrineMat.map.repeat) vitrineMat.map.repeat.set(5 / 6, 1);
  const AUVENTS = [0xc8453a, 0x3f6fb5, 0x4a9a68, 0xe0b840];
  let nMag = 0;
  for (const [sx, sz] of SIGNES) for (const swap of [false, true]) {
    const nom = `${swap ? 'Café' : 'Boutique'} ${sx > 0 ? 'est' : 'ouest'}-${sz > 0 ? 'sud' : 'nord'}`;
    const [cx, cz] = mp(sx, sz, swap, 35, 14.5);
    const dx = swap ? -sx : 0, dz = swap ? 0 : -sz;                         // la porte regarde vers la rue
    const rot = (Math.round(Math.atan2(dx, dz) * 180 / Math.PI) + 360) % 360;
    const tint = TEINTES[(nMag * 3 + 1) % TEINTES.length];
    batiment(ctx, { x: cx, z: cz, W: 14, D: 10, H: 4.5, rot, porte: { l: 1.4, h: 2.4 }, mur: { texture: 'facade.jpg', couleur: tint, metres: 6 }, toit: { type: 'plat', couleur: 0x55585c }, sol: 0x6a6a68, fenetres: false });
    // devanture : deux grandes vitres de part et d'autre de la porte + auvent
    for (const u of [31.5, 38.5]) {
      const [px, pz] = mp(sx, sz, swap, u, 9.47);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), vitrineMat); p.position.set(px, 1.8, pz); p.rotation.y = Math.atan2(dx, dz); scene.add(p);
    }
    boite(metal, sx, sz, swap, 33.2, 8.5, 36.8, 9.5, 3.25, 3.45, AUVENTS[nMag % AUVENTS.length], { collide: false });
    // escalier extérieur vers le toit (dans la ruelle, collé au mur du magasin) : 9 marches de 0,5 m
    for (let k = 0; k < 9; k++) {
      const v0 = 10 + k * 0.8;
      boite(beton, sx, sz, swap, 42, v0, 44.4, v0 + 0.8, 0, (k + 1) * 0.5, 0x9a948a, { walk: true });
    }
    // petits murets de toit (sauf côté escalier)
    boite(beton, sx, sz, swap, 28, 9.5, 42, 9.8, 4.8, 5.9, 0xa9a49a);
    boite(beton, sx, sz, swap, 28, 19.2, 42, 19.5, 4.8, 5.9, 0xa9a49a);
    boite(beton, sx, sz, swap, 28, 9.8, 28.3, 19.2, 4.8, 5.9, 0xa9a49a);
    zonesAcces.push({ nom, x: Math.round(cx * 10) / 10, z: Math.round(cz * 10) / 10, rayon: 8 });
    for (const [u, v, y] of [[31, 14.5, 0], [39, 14.5, 0], [35, 14.5, 4.8]]) { const [x, z] = mp(sx, sz, swap, u, v); butinMag.push({ x: Math.round(x * 10) / 10, y, z: Math.round(z * 10) / 10, zone: nom }); }
    nMag++;
  }

  // --- place centrale : fontaine, jardinières, bancs ---
  {
    const bord = materiauTexture('mur_fissure2.jpg', 0xffffff, 8, 1, 3);
    const fontaine = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.9, 20), bord); fontaine.position.set(0, 0.45, 0); scene.add(fontaine);
    const eau = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.02, 20), new THREE.MeshLambertMaterial({ color: 0x4a86a0 })); eau.position.set(0, 0.86, 0); scene.add(eau);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.2, 10), bord); jet.position.set(0, 1.1, 0); scene.add(jet);
    solide(ctx, -3.4, -3.4, 3.4, 3.4, 0, 0.9);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      boite(beton, sx, sz, false, 9.5, 9.5, 12.5, 11, 0, 1.1, 0xa9a49a);                 // jardinières en diagonale (couverts)
      boite(beton, sx, sz, false, 9.5, 11, 11, 12.5, 0, 1.1, 0xa9a49a);
      boite(metal, sx, sz, false, 9.8, 9.8, 12.2, 10.7, 1.1, 1.5, 0x4f8a45, { collide: false });   // buisson
    }
    for (const [x, z, w, d] of [[-6.5, 0, 0.7, 3], [6.5, 0, 0.7, 3], [0, -6.5, 3, 0.7], [0, 6.5, 3, 0.7]]) { metal.ajouter(x - w / 2, 0, z - d / 2, x + w / 2, 0.5, z + d / 2, 0x6a4a30, false); solide(ctx, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 0.5); }
  }

  // --- voitures (couverts) : corps + cabine + roues, alignées sur la rue ---
  const voiture = (x, z, long, couleur) => {
    const a = long ? 2.2 : 0.9, b = long ? 0.9 : 2.2;      // demi-longueurs en x et z
    voitures.ajouter(x - a, 0.35, z - b, x + a, 1.1, z + b, couleur);
    const ca = long ? 1.1 : 0.8, cb = long ? 0.8 : 1.1;
    voitures.ajouter(x - ca + (long ? -0.2 : 0), 1.1, z - cb + (long ? 0 : -0.2), x + ca + (long ? -0.2 : 0), 1.75, z + cb + (long ? 0 : -0.2), 0x2a3640);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const wx = long ? x + sx * 1.3 : x + sx * 0.78, wz = long ? z + sz * 0.78 : z + sz * 1.3;
      voitures.ajouter(wx - (long ? 0.4 : 0.14), 0, wz - (long ? 0.14 : 0.4), wx + (long ? 0.4 : 0.14), 0.4, wz + (long ? 0.14 : 0.4), 0x1c1c1e);
    }
    solide(ctx, x - a, z - b, x + a, z + b, 0, 1.1); solide(ctx, x - ca, z - cb, x + ca, z + cb, 1.1, 1.75);
  };
  const posVoit = [
    [20, 4.8, true], [-28, -4.8, true], [34, -4.8, true], [-40, 4.8, true], [46, 4.8, true], [-20, -4.8, true], [-34, 1.0, true], [28, -1.2, true],
    [4.8, 22, false], [-4.8, -30, false], [4.8, -42, false], [-4.8, 38, false], [4.8, 52, false], [-4.8, -22, false], [1.2, -52, false], [-1.0, 30, false],
  ];
  posVoit.forEach(([x, z, long], k) => voiture(x, z, long, VOITURES[k % VOITURES.length]));

  // --- barrières de chantier devant les bases, réverbères, arbres d'alignement ---
  for (const sx of [-1, 1]) for (const z of [-3.5, 3.5]) { beton.ajouter(sx * 50 - 0.45, 0, z - 1.8, sx * 50 + 0.45, 0.9, z + 1.8, 0xd0cbc0, false); solide(ctx, sx * 50 - 0.45, z - 1.8, sx * 50 + 0.45, z + 1.8, 0, 0.9); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const swap of [false, true]) for (let u = 24; u < 64; u += 14) {
    const [x, z] = mp(sx, sz, swap, u, 7.6); metal.ajouter(x - 0.08, 0, z - 0.08, x + 0.08, 5, z + 0.08, 0x3a3f44, false); metal.ajouter(x - 0.35, 4.9, z - 0.35, x + 0.35, 5.15, z + 0.35, 0xf2e6b0, false);
  }
  const arbres = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const u of [17, 31, 45]) arbres.push([sx * u, sz * 8]);
  semerArbres(ctx, arbres, { rand, hauteurMin: 4, hauteurMax: 6 });

  // --- bases : drapeau + sacs de sable ---
  for (const [sx, couleur] of [[-1, 0x4f7fd0], [1, 0xd85a4a]]) {
    const cx = sx * 67;
    metal.ajouter(cx - 0.15, 0, -0.15, cx + 0.15, 5, 0.15, 0x555a60, false);
    metal.ajouter(cx - sx * 2.2, 3.2, -0.08, cx, 4.8, 0.08, couleur, false);
    for (const z of [-6, 2]) { beton.ajouter(sx * 55 - 0.5, 0, z, sx * 55 + 0.5, 1.2, z + 4, 0xd8c79a, false); solide(ctx, sx * 55 - 0.5, z, sx * 55 + 0.5, z + 4, 0, 1.2); }
  }

  // --- matériaux et fusion en quelques objets ---
  scene.add(facade.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('facade.jpg', { miroir: false }) })));
  scene.add(paves.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_paves.jpg') })));
  scene.add(marques.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));
  scene.add(beton.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('mur_fissure1.jpg') })));
  scene.add(metal.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));
  scene.add(voitures.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));

  // --- apparitions (8 par base) et butin ---
  const spawnPoints = [], apparitions = [];
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < 1.5);
  for (const sx of [-1, 1]) for (const au of [64, 60]) for (const z of [-5.25, -1.75, 1.75, 5.25]) {
    const x = sx * au; if (!libre(x, z)) continue;
    spawnPoints.push(new THREE.Vector3(x, 0, z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 });
  }
  const pointsButin = [];
  for (const [x, z] of [[6, 6], [-6, -6], [6, -6], [-6, 6], [12, 0], [-12, 0]]) pointsButin.push({ x, y: 0, z, zone: 'Carrefour' });
  pointsButin.push(...butinMag);
  for (const [sx, sz] of SIGNES) for (const [u, v] of [[25, 25], [45, 45]]) { const [x, z] = mp(sx, sz, false, u, v); pointsButin.push({ x, y: 0, z, zone: 'Ruelles' }); }
  const zonesButin = [{ x: 0, z: 0, rayon: 14, nom: 'Carrefour' }, { x: 0, z: 0, rayon: 60, nom: 'Ruelles' }, ...zonesAcces];

  return {
    spawnPoints, avion: null, largages: null,
    carte: {
      id: 'rue-stylisee', nom: 'Rue Stylisée', demiTaille: H, modes: ['classique'],
      apparitions, zonesButin, pointsButin, zonePrincipale: { x: 0, z: 0, rayon: 14 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: 0, z: 0, rayon: 0 }, riviere: [],
    },
    update(dt) { ambiance.update(dt); },
  };
}
