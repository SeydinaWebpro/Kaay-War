// Carte : Robot Ville (Claude A, à partir du pack « ROBOT BLOCKS Urban Kitbash »). Mode Classique (2 équipes : ouest / est).
// Une arène de 120 x 120 m construite en boîtes (très léger) entourée d'un mur de 5 m ; AU-DELÀ du mur, 12 vrais gratte-ciel
// (modèles .glb du pack, réduits à 30 000 triangles maximum chacun) forment un horizon de ville. Ce sont des décors : on ne les touche pas.
// Les .glb sont dans public/models/private/robot/ (PAS sur GitHub). S'ils manquent, la carte marche quand même, sans les tours.
import * as THREE from 'three';
import { creerAmbiance, aleatoire, materiauTexture, chargerTexture, solide, plancher, MaillageBoites } from './outils.js';

export const info = { id: 'robot-ville', nom: 'Robot Ville', demiTaille: 60, modes: ['classique'] };
const H = 60;
const ROUGE = 0xd9604f, BLEU = 0x5f8fe0, BETON = 0xcfcac0, METAL = 0x9aa3ab, BOIS = 0xd0b088;
const DOSSIER_TOURS = './models/private/robot/';

// Les tours : numéro du fichier, position (x, z) et rotation. Anneau à 85-135 m du centre, hors du mur (60 m).
export const TOURS = [
  { id: 537, x: -100, z: -70, rot: 0.3 }, { id: 799, x: -30, z: -115, rot: 0 }, { id: 933, x: 40, z: -105, rot: 0.2 },
  { id: 1197, x: 105, z: -60, rot: -0.4 }, { id: 1066, x: 115, z: 10, rot: 1.57 }, { id: 1328, x: 100, z: 75, rot: 0.8 },
  { id: 1396, x: 30, z: 110, rot: 0 }, { id: 673, x: -35, z: 100, rot: 0.5 }, { id: 1119, x: -100, z: 55, rot: 1.2 },
  { id: 538, x: -118, z: -5, rot: 1.57 }, { id: 1133, x: -75, z: -105, rot: 0.9 }, { id: 1065, x: 80, z: -110, rot: -0.7 },
];

// Charge les tours en arrière-plan ; une tour manquante est ignorée. Renvoie le nombre de tours posées.
export async function chargerTours(groupe, dossier = DOSSIER_TOURS, tours = TOURS) {
  let GLTFLoader;
  try { ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')); } catch (e) { return 0; }
  const chargeur = new GLTFLoader();
  let n = 0;
  await Promise.all(tours.map(async (t) => {
    try {
      const gltf = await chargeur.loadAsync(`${dossier}tour_${t.id}.glb`);
      const o = gltf.scene;
      o.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshLambertMaterial({ vertexColors: true }); });   // éclairage simple : léger pour la carte graphique
      o.position.set(t.x, 0, t.z); o.rotation.y = t.rot || 0;
      if (!groupe.parent) return;           // la carte a été retirée pendant le chargement
      groupe.add(o); n++;
    } catch (e) { /* fichier absent (modèles privés) : on continue sans cette tour */ }
  }));
  return n;
}

export function construire(ctx) {
  const { scene, jeuCarte, colliders, groupe } = ctx;
  const rand = aleatoire(4242);
  ctx.definirTerrain(null);
  const ambiance = creerAmbiance(ctx, { brumeDebut: 110, brumeFin: 260 });

  // --- sol : asphalte (texture du pack) ---
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), materiauTexture('sol_asphalte.jpg', 0xb9b6ae, 420, 420, 4));
  sol.rotation.x = -Math.PI / 2; scene.add(sol);

  const beton = new MaillageBoites(4), metal = new MaillageBoites(3), bois = new MaillageBoites(2);
  const occupe = [];
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  const bloc = (mm, x0, z0, x1, z1, y0, y1, couleur, { walk = false, reserve = true } = {}) => {
    mm.ajouter(x0, y0, z0, x1, y1, z1, couleur);
    solide(ctx, x0, z0, x1, z1, y0, y1);
    if (walk) plancher(ctx, x0, z0, x1, z1, y1);
    if (reserve && y0 < 0.1) occupe.push([x0, z0, x1, z1]);
  };
  const marches = (mm, x, z, dx, dz, n, h, p, l, y0, couleur) => {
    for (let k = 0; k < n; k++) {
      const cx = x + dx * (k + 0.5) * p, cz = z + dz * (k + 0.5) * p, w = dx ? p : l, d = dz ? p : l;
      bloc(mm, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0, y0 + (k + 1) * h, couleur, { walk: true, reserve: false });
    }
  };

  // --- mur d'enceinte (5 m) ---
  for (const [x0, z0, x1, z1] of [[-H - 1, -H - 1, H + 1, -H], [-H - 1, H, H + 1, H + 1], [-H - 1, -H, -H, H], [H, -H, H + 1, H]]) bloc(beton, x0, z0, x1, z1, 0, 5, 0xb5b0a6, { reserve: false });

  // --- place centrale : plate-forme de 3,6 m (14 x 14), 4 piliers, escalier à l'ouest et à l'est, rebords de 1,2 m ---
  const S = 7, HP = 3.6, EP = 0.4;
  bloc(beton, -S, -S, S, S, HP - EP, HP, 0xc8c3b8, { walk: true, reserve: false });
  for (const px of [-5, 5]) for (const pz of [-5, 5]) bloc(metal, px - 0.7, pz - 0.7, px + 0.7, pz + 0.7, 0, HP - EP, METAL);
  occupe.push([-S - 8, -S - 2, S + 8, S + 2]);
  const N = 9, hm = HP / N, pm = 0.7;
  marches(beton, -S - N * pm, 0, 1, 0, N, hm, pm, 4, 0, 0xd8d3c8);          // ouest
  marches(beton, S + N * pm, 0, -1, 0, N, hm, pm, 4, 0, 0xd8d3c8);           // est
  for (const [a, b] of [[-S, -2], [2, S]]) {                                  // rebords nord et sud (les côtés des escaliers restent ouverts)
    bloc(beton, a, -S, b, -S + 0.4, HP, HP + 1.2, 0xe0dbd0, { reserve: false });
    bloc(beton, a, S - 0.4, b, S, HP, HP + 1.2, 0xe0dbd0, { reserve: false });
  }
  bloc(beton, -1.5, -0.4, 1.5, 0.4, HP, HP + 1.2, 0xe0dbd0, { reserve: false });   // couvert au milieu de la plate-forme

  // --- deux bases de tireur (coins nord-ouest = équipe rouge, sud-est = équipe bleue) : bloc 5 x 5 de 4 m avec escalier ---
  for (const [bx, bz, couleur, dir] of [[-42, -42, ROUGE, 1], [42, 42, BLEU, -1]]) {
    bloc(metal, bx - 2.5, bz - 2.5, bx + 2.5, bz + 2.5, 0, 4, couleur, { walk: true });
    marches(beton, bx - dir * (2.5 + 8 * 0.7), bz, dir, 0, 8, 0.5, 0.7, 2.4, 0, 0xd8d3c8);   // part du sol, 5,6 m avant le bloc, monte jusqu'à son toit (4 m)
    occupe.push([bx - 2.5 - 6.5, bz - 4, bx + 2.5 + 6.5, bz + 4]);
  }

  // --- couverts répartis (4 secteurs) : murs bas 1,2 m, murs 2,4 m, caisses, conteneurs ---
  const secteurs = [[-60, -60], [0, -60], [-60, 0], [0, 0]];
  for (const [sx, sz] of secteurs) {
    const poser = (nb, l0, l1, ep, h, mm, couleur) => {
      for (let n = 0, essais = 0; n < nb && essais < 400; essais++) {
        const long = l0 + rand() * (l1 - l0), vertical = rand() < 0.5, w = vertical ? ep : long, d = vertical ? long : ep;
        const x = sx + 2 + w / 2 + rand() * (60 - 4 - w), z = sz + 2 + d / 2 + rand() * (60 - 4 - d);
        if (pris(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 1.6)) continue;
        bloc(mm, x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h, typeof couleur === 'function' ? couleur() : couleur); n++;
      }
    };
    poser(3, 5, 8, 0.8, 2.4, beton, 0xe0dbd0);
    poser(1, 6, 6, 2.4, 2.6, metal, () => [ROUGE, BLEU][Math.floor(rand() * 2)]);
    poser(3, 1.8, 2, 1.8, 1.8, bois, BOIS);
    poser(9, 2.5, 5.5, 0.8, 1.2, beton, 0xe8e3d8);
  }

  scene.add(beton.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('mur_fissure1.jpg', { miroir: true }) })));
  scene.add(metal.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('hangar_mur.jpg', { miroir: true }) })));
  scene.add(bois.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('bois_planches.jpg', { miroir: true }) })));

  // --- l'horizon de tours (en arrière-plan, sans bloquer le démarrage) ---
  chargerTours(groupe || scene).catch(() => {});

  // --- apparitions : 6 points par coin ; équipe 0 à l'ouest, équipe 1 à l'est ---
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
  // --- butin : la place centrale (dessous et dessus), puis des points au hasard dans l'arène ---
  const pointsButin = [
    ...[[-3, 9], [3, -9], [9, 3], [-9, -3]].map(([x, z]) => ({ x, y: 0, z, zone: 'Place centrale' })),
    ...[[0, 3], [-4, -3], [4, 3]].map(([x, z]) => ({ x, y: HP, z, zone: 'Plate-forme' })),
    { x: -42, y: 4, z: -42, zone: 'Base rouge' }, { x: 42, y: 4, z: 42, zone: 'Base bleue' },
  ];
  for (let n = 0, essais = 0; n < 12 && essais < 400; essais++) {
    const x = -52 + rand() * 104, z = -52 + rand() * 104;
    if (!libre(x, z) || pointsButin.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue;
    pointsButin.push({ x: Math.round(x * 10) / 10, y: 0, z: Math.round(z * 10) / 10, zone: 'Arène' }); n++;
  }
  return {
    spawnPoints,
    carte: {
      id: 'robot-ville', nom: 'Robot Ville', demiTaille: H, modes: ['classique'],
      apparitions,
      zonesButin: [{ x: 0, z: 0, rayon: 16, nom: 'Place centrale' }, { x: -42, z: -42, rayon: 10, nom: 'Base rouge' }, { x: 42, z: 42, rayon: 10, nom: 'Base bleue' }],
      pointsButin,
      zonePrincipale: { x: 0, z: 0, rayon: 16 },
      zones: [{ nom: 'Place centrale', x: 0, z: 0 }, { nom: 'Base rouge', x: -42, z: -42 }, { nom: 'Base bleue', x: 42, z: 42 }],
      lac: { x: 0, z: 0, rayon: 0 }, riviere: null,
    },
    update(dt) { ambiance.update(dt); },
    triangles: beton.nbTriangles + metal.nbTriangles + bois.nbTriangles,
  };
}
