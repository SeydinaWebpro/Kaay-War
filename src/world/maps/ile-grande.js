// Carte 0 : la Grande Île (carte de référence, inchangée). Elle utilise island.js / city.js / avion.js / largages.js tels quels.
import { createIsland, ILE_DEMI_TAILLE } from '../island.js';
import { createAvion } from '../avion.js';
import { createLargages } from '../largages.js';
import { creerContexte } from './outils.js';

export const info = { id: 'ile', nom: 'Grande Île', demiTaille: ILE_DEMI_TAILLE, modes: ['battle-royale'] };

export function construire(ctx) {
  const { jeuCarte, colliders, collision } = ctx;
  const ile = createIsland(jeuCarte, colliders, collision);
  const avion = createAvion(jeuCarte, ILE_DEMI_TAILLE);
  const largages = createLargages(jeuCarte, avion, colliders, collision);
  const zones = [
    { nom: 'Ville', x: 0, z: 0 }, { nom: 'Forêt et camp', x: 0, z: -150 }, { nom: 'Rochers', x: 142, z: -142 }, { nom: 'Port', x: 155, z: 0 },
    { nom: 'Dépôt de pétrole', x: 149, z: 159 }, { nom: 'Base militaire', x: 0, z: 158 }, { nom: 'Ferme et village', x: -145, z: 50 },
  ];
  return {
    spawnPoints: ile.spawnPoints, avion, largages,
    carte: {
      id: 'ile', nom: 'Grande Île', demiTaille: ILE_DEMI_TAILLE, modes: ['battle-royale'],
      apparitions: ile.spawnPoints.map((p) => ({ x: p.x, z: p.z, equipe: 0 })),
      zonesButin: zones.map((z) => ({ x: z.x, z: z.z, rayon: 30, nom: z.nom })),
      zonePrincipale: { x: 0, z: 0, rayon: 60 },
      zones, lac: { x: 0, z: 0, rayon: 0 }, riviere: ile.riviere,
    },
    update(dt) { ile.update(dt); avion.update(dt); largages.update(dt); },
  };
}
