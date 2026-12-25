// Carte 2 : Robot Blocs (Claude B). Arène urbaine de 120 x 120 m en blocs, mode Classique (2 équipes : ouest / est).
// Au centre une grande structure à 2 étages (plate-forme à 4 m, escaliers sur les 4 côtés, tour de tireur à 8 m).
// Autour : 4 quartiers colorés (rouge, bleu, vert, jaune) avec couverts bas de 1,2 m, murs, caisses, une maison à porte, un poste de tireur et un robot géant.
// Tout est fait de boîtes fusionnées par matériau (3 objets pour toute la carte) : très léger. Aucun modèle 3D externe.
import * as THREE from 'three';
import { creerAmbiance, aleatoire, matCouleur, chargerTexture, solide, plancher, batiment, MaillageBoites } from './outils.js';

export const info = { id: 'robot-blocs', nom: 'Robot Blocs', demiTaille: 60, modes: ['classique'] };
const H = 60; // demi-taille
const ROUGE = 0xd9604f, BLEU = 0x5f8fe0, VERT = 0x58b86e, JAUNE = 0xe3bf55, BETON = 0xcfcac0, METAL = 0x9aa3ab, BOIS = 0xd0b088;
const QUARTIERS = [ // centre, couleur, nom
  { x: -36, z: -36, couleur: ROUGE, nom: 'Quartier rouge' }, { x: 36, z: -36, couleur: BLEU, nom: 'Quartier bleu' },
  { x: -36, z: 36, couleur: VERT, nom: 'Quartier vert' }, { x: 36, z: 36, couleur: JAUNE, nom: 'Quartier jaune' },
];

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(7777);
  ctx.definirTerrain(null);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 70, brumeFin: 170 });

  // --- sol ---
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ color: 0xb9b6ae, map: chargerTexture('sol_trottoir.jpg') }));
  if (sol.material.map && sol.material.map.repeat) sol.material.map.repeat.set(105, 105);
  sol.rotation.x = -Math.PI / 2; scene.add(sol);

  const beton = new MaillageBoites(4), metal = new MaillageBoites(3), bois = new MaillageBoites(2);
  const occupe = []; // rectangles déjà pris (pour ne rien superposer et garder des passages)
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  // un bloc : dessin + obstacle ; walk = true : on peut marcher sur le dessus
  const bloc = (mm, x0, z0, x1, z1, y0, y1, couleur, { walk = false, collide = true, reserve = true } = {}) => {
    mm.ajouter(x0, y0, z0, x1, y1, z1, couleur);
    if (collide) solide(ctx, x0, z0, x1, z1, y0, y1);
    if (walk) plancher(ctx, x0, z0, x1, z1, y1);
    if (reserve && y0 < 0.1) occupe.push([x0, z0, x1, z1]);
  };
  // escalier dessiné en boîtes : n marches, de (x, z) vers (dx, dz)
  const marches = (mm, x, z, dx, dz, n, h, p, l, y0, couleur) => {
    for (let k = 0; k < n; k++) {
      const cx = x + dx * (k + 0.5) * p, cz = z + dz * (k + 0.5) * p, w = dx ? p : l, d = dz ? p : l, haut = (k + 1) * h;
      bloc(mm, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0, y0 + haut, couleur, { walk: true, reserve: false });
    }
  };

  // --- mur d'enceinte (5 m, fissuré) ---
  for (const [x0, z0, x1, z1] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) bloc(beton, x0, z0, x1, z1, 0, 5, 0xb5b0a6, { reserve: false });

  // =============== STRUCTURE CENTRALE (24 x 24, plate-forme à 4 m) ===============
  const S = 12, HP = 4.0, EP = 0.4;
  bloc(beton, -S, -S, S, S, HP - EP, HP, 0xc8c3b8, { walk: true, reserve: false });                 // la plate-forme : on passe dessous (tête 1,8 m)
  for (const px of [-10, 0, 10]) for (const pz of [-10, 0, 10]) if (px || pz) bloc(metal, px - 0.8, pz - 0.8, px + 0.8, pz + 0.8, 0, HP - EP, METAL);   // 8 piliers
  occupe.push([-S - 7, -S - 7, S + 7, S + 7]);                                                      // la structure et ses escaliers : zone réservée
  const N = 10, hm = HP / N, pm = 0.7, lm = 4;                                                      // 10 marches de 0,4 m : 7 m de long
  marches(beton, 0, -S - N * pm, 0, 1, N, hm, pm, lm, 0, 0xd8d3c8);                                  // nord
  marches(beton, 0, S + N * pm, 0, -1, N, hm, pm, lm, 0, 0xd8d3c8);                                  // sud
  marches(beton, -S - N * pm, 0, 1, 0, N, hm, pm, lm, 0, 0xd8d3c8);                                  // ouest
  marches(beton, S + N * pm, 0, -1, 0, N, hm, pm, lm, 0, 0xd8d3c8);                                  // est
  // rebords de 1,2 m sur la plate-forme, avec une ouverture de 4 m devant chaque escalier
  for (const sg of [-1, 1]) {
    for (const [a, b] of [[-S, -2], [2, S]]) {
      bloc(beton, a, sg * S - (sg > 0 ? 0.4 : 0), b, sg * S + (sg > 0 ? 0 : 0.4), HP, HP + 1.2, 0xe0dbd0, { reserve: false });          // nord et sud
      bloc(beton, sg * S - (sg > 0 ? 0.4 : 0), a, sg * S + (sg > 0 ? 0 : 0.4), b, HP, HP + 1.2, 0xe0dbd0, { reserve: false });          // ouest et est
    }
  }
  for (const [cx, cz] of [[5, 5], [-5, 5], [5, -5]]) bloc(beton, cx - 1.5, cz - 0.6, cx + 1.5, cz + 0.6, HP, HP + 1.2, 0xe0dbd0, { reserve: false }); // couverts sur la plate-forme
  // tour de tireur (coin nord-ouest de la plate-forme) : 6 x 6, du niveau 4 m à 8 m, escalier le long
  bloc(metal, -S, -S, -S + 6, -S + 6, HP, 8, 0xa8b0b8, { walk: true, reserve: false });
  marches(beton, 2, -9, -1, 0, 10, 0.4, 0.8, 3, HP, 0xd8d3c8);
  // couverts au sol, sous la plate-forme (entre les piliers) : un mur bas et deux murs de 2,4 m
  bloc(beton, -6, -2.2, 6, -1.4, 0, 1.2, 0xe0dbd0, { reserve: false }); bloc(beton, -1.4, 4, -0.6, 9, 0, 2.4, 0xe0dbd0, { reserve: false }); bloc(beton, 5, 1.5, 5.8, 6.5, 0, 2.4, 0xe0dbd0, { reserve: false });

  // =============== LES 4 QUARTIERS ===============
  for (const q of QUARTIERS) {
    const sx = Math.sign(q.x), sz = Math.sign(q.z);
    const x0 = q.x - 15, z0 = q.z - 15, x1 = q.x + 15, z1 = q.z + 15;
    // tapis de couleur au sol (repère d'équipe / de quartier), sous les pieds, sans obstacle
    beton.ajouter(q.x - 11, 0.0, q.z - 11, q.x + 11, 0.04, q.z + 11, q.couleur, false);
    // poste de tireur : bloc de 5 x 5 haut de 5 m avec escalier (au bord de l'arène)
    const tx = q.x + sx * 8, tz = q.z + sz * 8;
    bloc(metal, tx - 2.5, tz - 2.5, tx + 2.5, tz + 2.5, 0, 5, q.couleur, { walk: true });
    marches(beton, tx - 2.5 - 7, tz, 1, 0, 10, 0.5, 0.7, 2.4, 0, 0xd8d3c8);   // escalier : il part du sol, 7 m avant le bloc, et monte jusqu'à son toit
    occupe.push([tx - 2.5 - 7.5, tz - 5, tx + 2.5, tz + 5]);
    // maison à porte (9 x 7), toit plat
    const mx = q.x - sx * 6, mz = q.z + sz * 9 * 0 - sz * 8;
    if (!pris(mx - 5.5, mz - 4.5, mx + 5.5, mz + 4.5)) {
      batiment(ctx, { x: mx, z: mz, W: 9, D: 7, H: 3.2, rot: sz > 0 ? 0 : 180, porte: { l: 1.3, h: 2.3 }, mur: { texture: 'mur_fissure2.jpg', couleur: q.couleur, metres: 5 }, toit: { type: 'plat', couleur: 0x777a7e }, sol: 0x6e6a62 });
      occupe.push([mx - 5.5, mz - 4.5, mx + 5.5, mz + 4.5]);
    }
    // robot géant (décor plein) au centre du quartier
    const rx = q.x, rz = q.z;
    metal.ajouter(rx - 1.9, 0, rz - 1.0, rx - 0.3, 3.0, rz + 1.0, 0x6b737b); metal.ajouter(rx + 0.3, 0, rz - 1.0, rx + 1.9, 3.0, rz + 1.0, 0x6b737b);   // jambes
    metal.ajouter(rx - 2.0, 3.0, rz - 1.4, rx + 2.0, 6.2, rz + 1.4, q.couleur);                                                                          // torse
    metal.ajouter(rx - 3.2, 3.4, rz - 0.7, rx - 2.0, 6.0, rz + 0.7, 0x8a929a); metal.ajouter(rx + 2.0, 3.4, rz - 0.7, rx + 3.2, 6.0, rz + 0.7, 0x8a929a); // bras
    metal.ajouter(rx - 1.0, 6.2, rz - 1.0, rx + 1.0, 7.8, rz + 1.0, 0xc9ced3); metal.ajouter(rx - 0.7, 6.8, rz + 1.0, rx + 0.7, 7.2, rz + 1.1, 0xff3b30); // tête et visière
    solide(ctx, rx - 3.2, rz - 1.4, rx + 3.2, rz + 1.4, 0, 7.8); occupe.push([rx - 4.2, rz - 2.4, rx + 4.2, rz + 2.4]);
    // couverts : 14 bas (1,2 m), 4 murs de 2,4 m, 4 caisses, 2 conteneurs de 2,6 m ; espacés d'au moins 1,6 m entre eux
    const poser = (nb, l0, l1, ep, h, mm, couleur, opts = {}) => {
      for (let n = 0, essais = 0; n < nb && essais < 400; essais++) {
        const long = l0 + rand() * (l1 - l0), vertical = rand() < 0.5, w = vertical ? ep : long, d = vertical ? long : ep;
        const x = x0 + 1.5 + w / 2 + rand() * (30 - 3 - w), z = z0 + 1.5 + d / 2 + rand() * (30 - 3 - d);
        if (pris(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.8)) continue;
        bloc(mm, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h, typeof couleur === 'function' ? couleur() : couleur, opts); n++;
      }
    };
    poser(4, 5, 8, 0.8, 2.4, beton, 0xe0dbd0);
    poser(2, 6, 6, 2.4, 2.6, metal, () => [ROUGE, BLEU, VERT, JAUNE][Math.floor(rand() * 4)]);
    poser(4, 1.8, 2, 1.8, 1.8, bois, BOIS);
    poser(14, 2.5, 5.5, 0.8, 1.2, beton, 0xe8e3d8);
  }

  scene.add(beton.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('mur_fissure1.jpg', { miroir: true }) })));
  scene.add(metal.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('hangar_mur.jpg', { miroir: true }) })));
  scene.add(bois.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('bois_planches.jpg', { miroir: true }) })));

  // --- apparitions : 6 points par coin, équipe 0 à l'ouest, équipe 1 à l'est ---
  const spawnPoints = [], apparitions = [];
  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.6 && x < b.max.x + 0.6 && z > b.min.z - 0.6 && z < b.max.z + 0.6 && b.min.y < 1.5);
  for (const [cx, cz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let n = 0;
    for (let j = 0; j < 4 && n < 6; j++) for (let i = 0; i < 4 && n < 6; i++) {
      const x = cx * (54 - i * 3.5), z = cz * (54 - j * 3.5);
      if (!libre(x, z)) continue;
      spawnPoints.push(new THREE.Vector3(x, 0, z)); apparitions.push({ x, z, equipe: cx < 0 ? 0 : 1 }); n++;
    }
  }
  // --- butin : le centre (au sol et sur la plate-forme), puis quelques points dans chaque quartier ---
  const pointsButin = [
    ...[[0, 6], [0, -6], [6, 0], [-6, 0]].map(([x, z]) => ({ x, y: 0, z, zone: 'Centre bas' })),
    ...[[0, 0], [-4, 6], [6, -2], [-8, 8]].map(([x, z]) => ({ x, y: HP, z, zone: 'Centre haut' })),
    { x: -9, y: 8, z: -9, zone: 'Tour de tireur' },
  ];
  for (const q of QUARTIERS) {
    let n = 0;
    for (let essais = 0; n < 3 && essais < 200; essais++) {
      const x = q.x - 14 + rand() * 28, z = q.z - 14 + rand() * 28;
      if (!libre(x, z) || pointsButin.some((p) => p.zone === q.nom && Math.hypot(p.x - x, p.z - z) < 8)) continue;
      pointsButin.push({ x: Math.round(x * 10) / 10, y: 0, z: Math.round(z * 10) / 10, zone: q.nom }); n++;
    }
  }
  return {
    spawnPoints,
    carte: {
      id: 'robot-blocs', nom: 'Robot Blocs', demiTaille: H, modes: ['classique'],
      apparitions,
      zonesButin: [{ x: 0, z: 0, rayon: 16, nom: 'Centre' }, ...QUARTIERS.map((q) => ({ x: q.x, z: q.z, rayon: 14, nom: q.nom }))],
      pointsButin,
      zonePrincipale: { x: 0, z: 0, rayon: 18 },      // point disputé : la structure centrale
      zones: [{ nom: 'Centre', x: 0, z: 0 }, ...QUARTIERS.map((q) => ({ nom: q.nom, x: q.x, z: q.z }))],
      lac: { x: 0, z: 0, rayon: 0 }, riviere: null,
    },
    update(dt) { ambiance.update(dt); },
    triangles: beton.nbTriangles + metal.nbTriangles + bois.nbTriangles,
  };
}
