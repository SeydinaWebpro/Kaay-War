// Registre des cartes (Claude B). Une carte = un fichier dans src/world/maps/ qui exporte construire(ctx).
// Les fichiers sont chargés seulement quand on en a besoin (import dynamique) : moins de mémoire.
export const CARTES_INFOS = [
  { id: 'monde', nom: 'Grande Carte', description: 'Île de 480 m qui rassemble tous les secteurs. Battle Royale : toute la carte. Classique : un secteur (étape 1 : zone industrielle, conteneurs et hangars).', modes: ['battle-royale', 'classique'], demiTaille: 240, disponible: true,
    secteurs: [{ id: 'conteneurs', nom: 'Zone industrielle', modes: ['classique'], limites: { minX: -200, maxX: -100, minZ: -200, maxZ: -100 } }] },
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
