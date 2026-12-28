// Secteur « village » (pack « village Asset Low-poly », converti par Claude B) : tous les éléments sont à leur position d'origine dans le fichier du pack.
// Posé sur un plateau plat (voir `plateauVillage` dans monde.js). Les maisons, boutiques et granges sont praticables ; phare et château d'eau sont pleins.
import * as THREE from 'three';
import { placerModele, PACK_VILLAGE } from './modeles.js';
import { MaillageBoites, chargerTexture } from './outils.js';

export const VILLAGE = { cx: -105, cz: 240, demiX: 84, demiZ: 62, niveau: 0 };   // le plateau plat (la rue de terre au milieu)
const DZ = -30;                                                                   // décalage pour centrer le village du pack

export function construireVillage(ctx, rand) {
  const { THREE: _t, scene, colliders } = ctx, { cx, cz } = VILLAGE;
  const zonesAcces = [];
  for (const [id, e] of Object.entries(PACK_VILLAGE)) {
    const x = cx + e.x, z = cz + e.z + DZ;
    const gros = id === 'p_00' || e.w > 22 || e.d > 22;                           // grandes pièces plates (enclos, étang) : décor sans collision
    const porteur = /^(maison|boutique|grange|phare|chateau)/.test(id);
    placerModele(ctx, id, x, z, 0, /^(maison|boutique|grange)/.test(id), !gros && (porteur || e.h >= 1.2));
    if (/^(boutique|grange|maison_(03|05|07|11|14))/.test(id)) zonesAcces.push({ nom: id.replace('_', ' '), x, z, rayon: 2.5 });
  }
  const terre = new MaillageBoites(5);
  terre.ajouter(cx - 62, 0, cz - 33, cx + 62, 0.03, cz - 23, 0xb59a74, false);       // la rue de terre entre la rangée de maisons et le village
  scene.add(terre.construire(new THREE.MeshLambertMaterial({ vertexColors: true, map: chargerTexture('sol_gravier.jpg', { miroir: false }) })));

  const libre = (x, z) => !colliders.some((b) => x > b.min.x - 0.7 && x < b.max.x + 0.7 && z > b.min.z - 0.7 && z < b.max.z + 0.7 && b.min.y < 1.5);
  const apparitions = [];
  for (const sx of [-1, 1]) {
    let n = 0;
    for (let j = 0; j < 6 && n < 8; j++) for (let i = 0; i < 3 && n < 8; i++) {
      const x = cx + sx * (74 - i * 3.5), z = cz - 8.5 + j * 3.4;
      if (!libre(x, z)) continue;
      apparitions.push({ x, z, equipe: sx < 0 ? 0 : 1 }); n++;
    }
  }
  const zonesButin = [{ x: cx, z: cz - 28, rayon: 12, nom: 'Village : rue' }, ...zonesAcces.map((a) => ({ ...a, nom: 'Village : ' + a.nom }))];
  const pointsButin = [], ajouter = (nom, x, z) => pointsButin.push({ x: Math.round(x * 10) / 10, y: VILLAGE.niveau, z: Math.round(z * 10) / 10, zone: nom });
  for (const a of zonesAcces) for (let n = 0, e = 0; n < 2 && e < 60; e++) { const x = a.x + (rand() - 0.5) * 4, z = a.z + (rand() - 0.5) * 3; if (libre(x, z)) { ajouter('Village : ' + a.nom, x, z); n++; } }
  for (let n = 0, e = 0; n < 6 && e < 200; e++) { const x = cx + (rand() * 2 - 1) * 50, z = cz - 33 + rand() * 10; if (libre(x, z)) { ajouter('Village : rue', x, z); n++; } }
  return { apparitions, zonesButin, pointsButin };
}
