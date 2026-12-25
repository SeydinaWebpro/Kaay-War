// Carte 3 : Village (Claude B). 160 x 160 m, sol plat. Classique (équipe 0 à l'ouest, équipe 1 à l'est, place centrale disputée) et Battle Royale réduit.
// 12 maisons le long de la grande rue (5 bâtiments où l'on peut entrer : 4 maisons/commerces + la grange, les autres sont pleins),
// une place avec puits, 2 champs au nord, un ruisseau et un mur au sud. Tout est fabriqué dans le code (pas de modèle externe) : à remplacer
// par les pièces du pack « village low-poly » quand il sera disponible.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { creerAmbiance, aleatoire, matCouleur, materiauTexture, chargerTexture, solide, plancher, batiment, semerArbres, MaillageBoites } from './outils.js';

export const info = { id: 'village', nom: 'Village', demiTaille: 80, modes: ['classique', 'battle-royale'] };
const H = 80;
const MURS = [0xe6dcc3, 0xd9b98a, 0xc9d3dc, 0xdcc0b0, 0xcfd8c0, 0xe0cfa8];
const TOITS = [0x9a4a3a, 0x7a4a36, 0x5f6670, 0xa65a3a];

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(4242);
  const BOIS_C = 0xc98a52;
  ctx.definirTerrain(null);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 80, brumeFin: 200 });

  // --- sol : herbe, puis rues de terre et place pavée posées dessus (boîtes très plates, fusionnées) ---
  const herbe = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshLambertMaterial({ color: 0x9fb87a, map: chargerTexture('sol_herbe2.jpg') }));
  if (herbe.material.map && herbe.material.map.repeat) herbe.material.map.repeat.set(500 / 6, 500 / 6);
  herbe.rotation.x = -Math.PI / 2; herbe.position.y = -0.02; scene.add(herbe);
  const terre = new MaillageBoites(5), paves = new MaillageBoites(3), champs = new MaillageBoites(4), bois = new MaillageBoites(2), beton = new MaillageBoites(4), metal = new MaillageBoites(3);
  const occupe = []; // rectangles pris
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  const bloc = (mm, x0, z0, x1, z1, y0, y1, couleur, { walk = false, collide = true, reserve = true } = {}) => {
    mm.ajouter(x0, y0, z0, x1, y1, z1, couleur);
    if (collide) solide(ctx, x0, z0, x1, z1, y0, y1);
    if (walk) plancher(ctx, x0, z0, x1, z1, y1);
    if (reserve) occupe.push([x0, z0, x1, z1]);
  };
  terre.ajouter(-72, 0, -4, 72, 0.03, 4, 0xb59a74, false);    // grande rue (est-ouest)
  terre.ajouter(-4, 0, -72, 4, 0.03, 66, 0xb59a74, false);    // rue nord-sud
  paves.ajouter(-12, 0, -12, 12, 0.05, 12, 0xcfc8bb, false);  // la place
  occupe.push([-72, -5, 72, 5], [-5, -72, 5, 66]);

  // --- mur d'enceinte (4 m) ---
  for (const [x0, z0, x1, z1] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) bloc(beton, x0, z0, x1, z1, 0, 4, 0xb5b0a6, { reserve: false });

  // --- 12 maisons le long de la grande rue (portes tournées vers la rue) ---
  const MAISONS = [ // x, z, largeur, profondeur, accessible, nom
    [-52, -13, 8, 7, false], [-38, -13, 9, 7, true, 'Maison ouest'], [-24, -13, 8, 6.5, false], [24, -13, 10, 8, true, 'Auberge'], [38, -13, 8, 7, false], [52, -13, 8.5, 7, false],
    [-52, 13, 8, 7, false], [-38, 13, 8, 6.5, false], [-24, 13, 9, 7, true, 'Boulangerie'], [24, 13, 8, 7, false], [38, 13, 9, 7, true, 'Maison est'], [52, 13, 8, 7, false],
  ];
  const zonesAcces = [];
  MAISONS.forEach(([x, z, W, D, acces, nom], i) => {
    const rot = z < 0 ? 0 : 180, mur = MURS[i % MURS.length], toit = TOITS[(i * 3) % TOITS.length];
    batiment(ctx, { x, z, W, D, H: 3.2, rot, plein: !acces, porte: { l: 1.2, h: 2.2 }, mur: { couleur: mur }, toit: { type: 'pignon', h: 2.2, couleur: toit }, sol: 0x7a6a55 });
    occupe.push([x - W / 2, z - D / 2, x + W / 2, z + D / 2]);
    if (acces) zonesAcces.push({ nom, x, z, rayon: 7 });
  });

  // --- la grange (accessible) dans le champ nord-ouest, deux grands champs (décor plat, on marche dedans) ---
  batiment(ctx, { x: -40, z: -52, W: 14, D: 10, H: 4.2, rot: 0, porte: { l: 3.6, h: 3.4 }, mur: { texture: 'bois_planches.jpg', couleur: 0xb08868, metres: 3 }, toit: { type: 'pignon', h: 3, couleur: 0x7a3f33 }, sol: 0x8a7550 });
  occupe.push([-48, -58, -32, -46]); zonesAcces.push({ nom: 'Grange', x: -40, z: -52, rayon: 9 });
  for (const [x0, x1, z0, z1, c1, c2] of [[-70, -8, -72, -62, 0x86a050, 0x6f8a42], [8, 70, -72, -35, 0xc8b45a, 0xb09a42], [-70, -8, -42, -35, 0x7a5a38, 0x6a4a30], [8, 70, -33, -10, 0x86a050, 0x73903f]]) {
    for (let x = x0; x < x1; x += 2.4) champs.ajouter(x, 0, z0, x + 1.2, 0.5, z1, (Math.floor(x / 2.4) % 2) ? c1 : c2, false);   // rangées de cultures (basses, sans obstacle)
    occupe.push([x0, z0, x1, z1]);
  }
  // --- place : puits, bancs, étals (couverts) ---
  {
    const bord = materiauTexture('mur_fissure2.jpg', 0xffffff, 3, 1, 3), puits = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.0, 14), bord); puits.position.set(0, 0.5, 0); scene.add(puits);
    solide(ctx, -1.5, -1.5, 1.5, 1.5, 0, 1.0);
    for (const sx of [-1, 1]) bloc(bois, sx * 1.2 - 0.1, -0.1, sx * 1.2 + 0.1, 0.1, 1.0, 3.0, BOIS_C, { collide: false, reserve: false });
    bloc(bois, -1.4, -0.9, 1.4, 0.9, 3.0, 3.25, 0x8a4a3a, { collide: false, reserve: false });
    for (const [x, z, w, d] of [[-8, -7, 3, 0.8], [8, -7, 3, 0.8], [-8, 7, 3, 0.8], [8, 7, 3, 0.8]]) bloc(bois, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 1.0, BOIS_C, { reserve: false });   // bancs (couverts bas)
    for (const [x, z] of [[-5, -3], [5, 3], [3, -8], [-3, 8]]) bloc(bois, x - 1.5, z - 0.9, x + 1.5, z + 0.9, 0, 1.2, 0xc98a52, { reserve: false });                                       // étals
  }
  // --- bases (est et ouest) : sacs de sable, caisses, bannière de l'équipe ---
  for (const [sx, couleur] of [[-1, 0x4f7fd0], [1, 0xd85a4a]]) {
    const cx = sx * 68;
    bloc(bois, cx - 0.2, -0.2, cx + 0.2, 0.2, 0, 4.5, 0x6a5a44, { collide: false, reserve: false });       // mât
    bloc(bois, cx + sx * -2.2, -0.15, cx, 0.15, 3.1, 4.4, couleur, { collide: false, reserve: false });   // drapeau
    for (const dz of [-14, -7, 7, 14]) bloc(beton, cx - sx * 4 - 0.6, dz - 2, cx - sx * 4 + 0.6, dz + 2, 0, 1.2, 0xd8c79a);   // murets de sacs de sable (couverts bas)
    bloc(bois, cx + sx * 4 - 1.1, -10 - 1.1, cx + sx * 4 + 1.1, -10 + 1.1, 0, 2.0, 0xc98a52);
    bloc(bois, cx + sx * 4 - 1.1, 10 - 1.1, cx + sx * 4 + 1.1, 10 + 1.1, 0, 2.0, 0xc98a52);
  }
  // --- couverts dans les rues : charrettes (caisse + roues), tonneaux, bottes de foin ---
  const rondin = (x, z, r, h, couleur) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), matCouleur(couleur)); m.position.set(x, h / 2, z); scene.add(m); solide(ctx, x - r, z - r, x + r, z + r, 0, h); occupe.push([x - r, z - r, x + r, z + r]); };
  for (let n = 0, e = 0; n < 6 && e < 200; e++) { const x = (rand() * 2 - 1) * 60, z = (rand() < 0.5 ? -1 : 1) * (6 + rand() * 4); if (pris(x - 1.8, z - 1.2, x + 1.8, z + 1.2, 1.2) || Math.abs(x) < 14) continue; bloc(bois, x - 1.7, z - 1.0, x + 1.7, z + 1.0, 0.5, 1.4, BOIS_C); bloc(bois, x - 1.8, z - 1.1, x - 1.5, z + 1.1, 0, 0.9, 0x5a4a38, { collide: false, reserve: false }); n++; }
  for (let n = 0, e = 0; n < 16 && e < 400; e++) { const x = (rand() * 2 - 1) * 64, z = (rand() * 2 - 1) * 64; if (pris(x - 1, z - 1, x + 1, z + 1, 1.3) || Math.abs(x) < 6 && Math.abs(z) < 6) continue; rondin(x, z, 0.5, 1.1, 0x7a5a38); n++; }
  const foin = materiauTexture('foin.jpg', 0xffffff, 1, 1, 1);
  for (let n = 0, e = 0; n < 8 && e < 300; e++) { const x = -68 + rand() * 60, z = -34 + rand() * 20; if (pris(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 1)) continue; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 14), foin); b.rotation.z = Math.PI / 2; b.rotation.y = rand() * 3; b.position.set(x, 0.9, z); scene.add(b); solide(ctx, x - 1, z - 1, x + 1, z + 1, 0, 1.8); occupe.push([x - 1, z - 1, x + 1, z + 1]); n++; }
  // --- réverbères le long de la grande rue ---
  for (let x = -64; x <= 64; x += 16) if (Math.abs(x) > 14) for (const sz of [-1, 1]) { metal.ajouter(x - 0.08, 0, sz * 4.6 - 0.08, x + 0.08, 4.2, sz * 4.6 + 0.08, 0x3a3f44, false); metal.ajouter(x - 0.3, 4.1, sz * 4.6 - 0.3, x + 0.3, 4.4, sz * 4.6 + 0.3, 0xf2e6b0, false); }

  // --- ruisseau et pont au sud, haies d'arbres ---
  { const eau = new THREE.Mesh(new THREE.PlaneGeometry(2 * H, 5), new THREE.MeshStandardMaterial({ color: 0x4a86a0, roughness: 0.2, transparent: true, opacity: 0.85 })); eau.rotation.x = -Math.PI / 2; eau.position.set(0, -0.05, 64); scene.add(eau);
    bloc(bois, -4.5, 60.5, 4.5, 67.5, 0, 0.12, 0xb08a58, { walk: true, collide: false, reserve: false });
    for (const sx of [-1, 1]) bloc(bois, sx * 4.5 - 0.1, 60.5, sx * 4.5 + 0.1, 67.5, 0, 1.0, 0x6a4a30, { collide: false, reserve: false }); }
  const arbres = [];
  for (let i = 0, e = 0; i < 46 && e < 600; e++) {
    const x = (rand() * 2 - 1) * 74, z = (rand() * 2 - 1) * 74, sud = z > 56;
    if (!(sud || Math.abs(x) > 62 || z < -62)) continue;
    if (pris(x - 1, z - 1, x + 1, z + 1, 2) || (z > 58 && z < 70)) continue;
    arbres.push([x, z]); occupe.push([x - 1, z - 1, x + 1, z + 1]); i++;
  }
  semerArbres(ctx, arbres, { rand, hauteurMin: 5, hauteurMax: 9 });

  scene.add(terre.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('terrain_detail.jpg', { miroir: false }) })));
  scene.add(paves.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_paves.jpg') })));
  scene.add(champs.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));
  scene.add(bois.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('bois_planches.jpg') })));
  scene.add(beton.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('mur_fissure1.jpg') })));
  scene.add(metal.construire(new THREE.MeshLambertMaterial({ vertexColors: true })));

  // --- apparitions (8 par base) et butin ---
  const spawnPoints = [], apparitions = [];
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < 1.5);
  for (const sx of [-1, 1]) {
    let n = 0;
    for (let j = 0; j < 6 && n < 8; j++) for (let i = 0; i < 3 && n < 8; i++) {
      const x = sx * (74 - i * 3.5), z = -8.5 + j * 3.4;
      if (!libre(x, z)) continue;
      spawnPoints.push(new THREE.Vector3(x, 0, z)); apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const pointsButin = [], zonesButin = [{ x: 0, z: 0, rayon: 14, nom: 'Place' }, ...zonesAcces];
  const ajouterButin = (zn, x, z) => pointsButin.push({ x: Math.round(x * 10) / 10, y: 0, z: Math.round(z * 10) / 10, zone: zn });
  for (const [x, z] of [[-9, 0], [9, 0], [0, -9], [0, 9], [-6, -6], [6, 6]]) ajouterButin('Place', x, z);
  for (const a of zonesAcces) for (let n = 0, e = 0; n < 2 && e < 60; e++) { const x = a.x + (rand() - 0.5) * 4, z = a.z + (rand() - 0.5) * 3; if (colliders.some((b) => x > b.min.x - 0.5 && x < b.max.x + 0.5 && z > b.min.z - 0.5 && z < b.max.z + 0.5 && b.min.y < 1.5)) continue; ajouterButin(a.nom, x, z); n++; }

  // --- Battle Royale réduit : avion et largages (aussi disponibles en classique : on ne les démarre pas) ---
  const avion = createAvion(jeuCarte, H);
  const largages = createLargages(jeuCarte, avion, colliders, ctx.collision);
  return {
    spawnPoints, avion, largages,
    carte: {
      id: 'village', nom: 'Village', demiTaille: H, modes: ['classique', 'battle-royale'],
      apparitions, zonesButin, pointsButin, zonePrincipale: { x: 0, z: 0, rayon: 14 },
      zones: zonesButin.map((z) => ({ nom: z.nom, x: z.x, z: z.z })), lac: { x: 0, z: 0, rayon: 0 }, riviere: [{ x: -H, z: 64, largeur: 5 }, { x: H, z: 64, largeur: 5 }],
    },
    update(dt) { ambiance.update(dt); avion.update(dt); largages.update(dt); },
  };
}
