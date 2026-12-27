// Carte 3 : Village (Claude B). 160 x 160 m, sol plat. Classique (équipe 0 à l'ouest, équipe 1 à l'est, place centrale disputée) et Battle Royale réduit.
// 12 maisons le long de la grande rue (5 bâtiments où l'on peut entrer : 4 maisons/commerces + la grange, les autres sont pleins),
// une place avec puits, 2 champs au nord, un ruisseau et un mur au sud. Tout est fabriqué dans le code (pas de modèle externe) : à remplacer
// par les pièces du pack « village low-poly » quand il sera disponible.
import * as THREE from 'three';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { placerModele, PACK_VILLAGE } from './modeles.js';
import { lisse, creerAmbiance, aleatoire, matCouleur, materiauTexture, chargerTexture, solide, plancher, batiment, semerArbres, MaillageBoites } from './outils.js';

export const info = { id: 'village', nom: 'Village', demiTaille: 80, modes: ['classique', 'battle-royale'] };
const H = 80;
const MURS = [0xe6dcc3, 0xd9b98a, 0xc9d3dc, 0xdcc0b0, 0xcfd8c0, 0xe0cfa8];
const TOITS = [0x9a4a3a, 0x7a4a36, 0x5f6670, 0xa65a3a];

export function construire(ctx) {
  const { scene, jeuCarte, colliders } = ctx;
  const rand = aleatoire(4242);
  const BOIS_C = 0xc98a52;
  const ambiance = creerAmbiance(ctx, { brumeDebut: 80, brumeFin: 200 });

  // --- sol : herbe, puis rues de terre et place pavée posées dessus (boîtes très plates, fusionnées) ---
  // île : plateau plat de 72 m autour du centre, plage douce, puis mer (plan d'eau à -0,6 m)
  const dist = (x, z) => Math.sqrt(Math.sqrt(x ** 4 + z ** 4));       // forme arrondie (rayon d'un « carré arrondi »)
  const hauteur = (x, z) => { const d = dist(x, z); return -0.9 * lisse(72, 92, d) - 5 * lisse(92, 115, d); };
  ctx.definirTerrain(hauteur);
  {
    const N = 110, g = new THREE.PlaneGeometry(440, 440, N, N); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = hauteur(x, z); pos.setY(i, h - 0.02); uv.setXY(i, x / 6, z / 6);
      const sable = lisse(-0.05, -0.35, h), fond = lisse(-0.7, -1.6, h);
      let r = 0.62, gr = 0.72, b = 0.48;
      r += (0.86 - r) * sable; gr += (0.78 - gr) * sable; b += (0.56 - b) * sable;
      r += (0.5 - r) * fond; gr += (0.48 - gr) * fond; b += (0.38 - b) * fond;
      col[i * 3] = r; col[i * 3 + 1] = gr; col[i * 3 + 2] = b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const tex = chargerTexture('sol_herbe2.jpg');
    const herbe = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: tex })); herbe.receiveShadow = true; scene.add(herbe);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x3f7f91, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
    eau.rotation.x = -Math.PI / 2; eau.position.y = -0.6; scene.add(eau);
    for (const [x0, z0, x1, z1] of [[-100, -100, 100, -99], [-100, 99, 100, 100], [-100, -100, -99, 100], [99, -100, 100, 100]]) solide(ctx, x0, z0, x1, z1, -12, 20);   // barrière invisible au large
  }
  const terre = new MaillageBoites(5);
  const occupe = []; // rectangles pris
  const pris = (x0, z0, x1, z1, m = 0) => occupe.some((o) => x0 - m < o[2] && x1 + m > o[0] && z0 - m < o[3] && z1 + m > o[1]);
  const DZ = -30;   // décalage pour centrer le village du pack sur la carte
  terre.ajouter(-62, 0, -33, 62, 0.03, -23, 0xb59a74, false);     // la rue de terre entre la rangée de maisons et le village

  // --- le village du pack, exactement comme dans le fichier d'origine : chaque élément à sa position ---
  const zonesAcces = [];
  for (const [id, e] of Object.entries(PACK_VILLAGE)) {
    const x = e.x, z = e.z + DZ;
    const porteur = /^(maison|boutique|grange|phare|chateau)/.test(id);
    const gros = id === 'p_00' || e.w > 22 || e.d > 22;               // grandes pièces plates (enclos, étang...) : décor sans collision
    placerModele(ctx, id, x, z, 0, /^(maison|boutique|grange)/.test(id), !gros && (porteur || e.h >= 1.2));
    if (!gros) occupe.push([x - e.w / 2, z - e.d / 2, x + e.w / 2, z + e.d / 2]);
    if (/^(boutique|grange|maison_(03|05|07|11|14))/.test(id)) zonesAcces.push({ nom: id.replace('_', ' '), x, z, rayon: 2.5 });
  }
  const arbres = [];
  for (let i = 0, e = 0; i < 50 && e < 800; e++) {
    const x = (rand() * 2 - 1) * 76, z = (rand() * 2 - 1) * 76;
    if (!(Math.abs(x) > 60 || Math.abs(z) > 56)) continue;
    if (pris(x - 1, z - 1, x + 1, z + 1, 3) || Math.abs(x) > 74 && Math.abs(z) > 74) continue;
    arbres.push([x, z]); occupe.push([x - 1, z - 1, x + 1, z + 1]); i++;
  }
  semerArbres(ctx, arbres, { rand, hauteurMin: 5, hauteurMax: 9 });
  scene.add(terre.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('terrain_detail.jpg', { miroir: false }) })));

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
  const pointsButin = [], zonesButin = [{ x: 0, z: -28, rayon: 12, nom: 'Rue' }, ...zonesAcces];
  const ajouterButin = (zn, x, z) => pointsButin.push({ x: Math.round(x * 10) / 10, y: 0, z: Math.round(z * 10) / 10, zone: zn });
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
