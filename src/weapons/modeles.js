// Modèles 3D ajoutés par Claude A (convertis de l'obj d'origine en .glb : échelle en mètres, canon vers -Z,
// textures réduites à 512 px). On les déclare ici pour ne pas toucher au catalogue de B (src/world/catalog.js) ;
// loadModel() les trouve ensuite comme les autres. Les fichiers sont dans public/models/private/ (sur le PC seulement).
import { MODELS } from '../world/models.js';

Object.assign(MODELS, {
  // Attention : B a déjà un « r8_revolver » (une paire, autre fichier). Le nôtre est un seul revolver, d'où un autre nom.
  r8_solo: {
    file: 'weapons/r8_solo.glb',
    category: 'weapons',
    name: 'R8 Revolver (un seul, noir)',
    size: [0.05, 0.186, 0.3],
    muzzle: [0, 0.068, -0.15],
    note: 'converti par Claude A ; variante noire sans lunette ni lampe',
  },
  supply_drop: {
    file: 'props/supply_drop.glb',
    category: 'props',
    name: 'Supply Drop (palette sous bâche)',
    size: [0.744, 0.85, 0.768],
    note: 'converti par Claude A ; origine au centre du sol',
  },
});
