// Registre des cartes (Claude B). Une carte = un fichier dans src/world/maps/ qui exporte construire(ctx).
// Les fichiers sont chargés seulement quand on en a besoin (import dynamique) : moins de mémoire.
export const CARTES_INFOS = [
  { id: 'monde', nom: 'Grande Carte', description: 'Île de 1 km environ, terrain vierge : collines, forêt naturelle, plages. Les secteurs (conteneurs, village, villes) seront ajoutés un par un.', modes: ['battle-royale', 'classique'], demiTaille: 500, disponible: true,
    secteurs: [{ id: 'clairiere', nom: 'Clairière', modes: ['classique'], limites: { minX: -70, maxX: 70, minZ: -70, maxZ: 70 } }, { id: 'village', nom: 'Village', modes: ['classique'], limites: { minX: -189, maxX: -21, minZ: 178, maxZ: 302 } }, { id: 'port', nom: 'Port', modes: ['classique'], limites: { minX: -471, maxX: -339, minZ: 28, maxZ: 152 } }, { id: 'ville1', nom: 'Grande Ville', modes: ['classique'], limites: { minX: -181, maxX: 121, minZ: -336, maxZ: -94 } }, { id: 'ville2', nom: 'Ville de l\'Ouest', modes: ['classique'], limites: { minX: -366, maxX: -204, minZ: -316, maxZ: -174 } }, { id: 'aeroport', nom: 'Aéroport', modes: ['classique'], limites: { minX: 134, maxX: 436, minZ: -206, maxZ: -14 } }] },
  { id: 'ile', nom: 'Grande Île', description: 'Grand terrain de 380 m : ville au centre, forêt, port, base militaire, ferme et rivière (carte de référence).', modes: ['battle-royale'], demiTaille: 190, disponible: true },
  { id: 'ile-verte', nom: 'Île Verte', description: 'Prairies, collines douces, lac et sentier de terre : 6 zones à butin (ferme, colline, lac, bois, ruines, port).', modes: ['battle-royale'], demiTaille: 190, disponible: true },
];
export const CARTES_ARCHIVEES = ['robot-blocs', 'village', 'rue-stylisee'];   // abandonnées comme cartes séparées (décision admin) : fichiers gardés pour en faire des secteurs de la grande carte
export const CARTES_IDS = CARTES_INFOS.map((c) => c.id);

// Charge le fichier de la carte et renvoie son module. Une carte pas encore faite renvoie une erreur claire.
export async function importerCarte(id) {
  switch (id) {
    case 'monde': return import('./monde.js');
    case 'ile': return import('./ile-grande.js');
    case 'ile-verte': return import('./ile-verte.js');
    case 'robot-blocs': return import('./robot-blocs.js');
    case 'village': return import('./village.js');
    case 'rue-stylisee': return import('./rue-stylisee.js');
    default: throw new Error(`Carte « ${id} » : pas encore disponible (disponibles : ${CARTES_DISPONIBLES.join(', ')})`);
  }
}
export const CARTES_DISPONIBLES = ['ile', 'ile-verte', 'monde'];
