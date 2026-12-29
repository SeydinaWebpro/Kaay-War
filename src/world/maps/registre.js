// Registre des cartes (Claude B). Une carte = un fichier dans src/world/maps/ qui exporte construire(ctx).
// Les fichiers sont chargés seulement quand on en a besoin (import dynamique) : moins de mémoire.
export const CARTES_INFOS = [
  { id: 'ile', nom: 'Grande Île', description: 'Grand terrain de 380 m : ville au centre, forêt, port, base militaire, ferme et rivière (carte de référence).', modes: ['battle-royale'], demiTaille: 190 },
  { id: 'ile-verte', nom: 'Île Verte', description: 'Prairies, collines douces, lac et sentier de terre : 6 zones à butin (ferme, colline, lac, bois, ruines, port).', modes: ['battle-royale'], demiTaille: 190 },
  { id: 'robot-blocs', nom: 'Robot Blocs', description: 'Arène urbaine de 120 m : grande structure à 2 étages, quartiers de blocs, couverts bas.', modes: ['classique'], demiTaille: 60 },
  { id: 'robot-ville', nom: 'Robot Ville', description: 'Arène de 120 m (place centrale, bases de tireur, couverts) entourée d\'un horizon de vrais gratte-ciel.', modes: ['classique'], demiTaille: 60 },
  { id: 'village', nom: 'Village', description: 'Village de 160 m : maisons, place centrale, ruelles, champs.', modes: ['classique', 'battle-royale'], demiTaille: 80 },
  { id: 'rue-stylisee', nom: 'Rue Stylisée', description: 'Rue de ville de 140 m en croix : magasins, voitures, ruelles.', modes: ['classique'], demiTaille: 70 },
];
export const CARTES_IDS = CARTES_INFOS.map((c) => c.id);

// Charge le fichier de la carte et renvoie son module. Une carte pas encore faite renvoie une erreur claire.
export async function importerCarte(id) {
  switch (id) {
    case 'ile': return import('./ile-grande.js');
    case 'ile-verte': return import('./ile-verte.js');
    case 'robot-blocs': return import('./robot-blocs.js');
    case 'robot-ville': return import('./robot-ville.js');
    case 'village': return import('./village.js');
    default: throw new Error(`Carte « ${id} » : pas encore disponible (disponibles : ${CARTES_DISPONIBLES.join(', ')})`);
  }
}
export const CARTES_DISPONIBLES = ['ile', 'ile-verte', 'robot-blocs', 'robot-ville', 'village'];
