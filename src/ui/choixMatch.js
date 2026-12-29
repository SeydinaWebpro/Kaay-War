// Les modes et les cartes proposés dans l'accueil (PLAN_MAPS.md). Ce fichier ne contient que les DONNÉES et les règles
// de choix ; l'écran est dans menus.js.
// `disponible` (mode) : le mode existe vraiment dans le jeu. On peut regarder et choisir un mode ou une carte pas encore
// faits, mais « Jouer » reste éteint (marqué « Bientôt ») : on ne fait pas semblant.

// description : null = le texte est construit par l'écran avec les vraies règles du mode (voir menus.js)
export const MODES = [
  {
    id: 'battle-royale',
    nom: 'Battle Royale',
    description: 'Saute de l’avion, trouve du butin et reste dans la zone qui rétrécit. Le dernier en vie gagne.',
    disponible: false,
  },
  {
    id: 'classique',
    nom: 'Classique / Escouade',
    description: 'Deux équipes : toi et tes alliés contre les ennemis. Tu réapparais après chaque mort.',
    disponible: false,
  },
  {
    id: 'entrainement',
    nom: 'Entraînement',
    description: null,
    disponible: true,
  },
];

// Les cartes (ids = ceux de PLAN_MAPS.md ; 'ile' est la Grande Île actuelle, gardée comme carte de référence).
// `modes` : les modes que la carte propose (l'entraînement, des vagues de bots, marche partout où le monde donne des world.spawnPoints).
export const CARTES_PREVUES = [
  {
    id: 'ile',
    nom: 'Grande Île',
    description: 'La carte de référence : ville, forêt, port, base militaire, ferme et lac (380 m).',
    modes: ['entrainement', 'classique', 'battle-royale'],
  },
  {
    id: 'ile-verte',
    nom: 'Île Verte',
    description: 'Nature, collines douces, lac, fermes et ruines (380 m).',
    modes: ['entrainement', 'battle-royale'],
  },
  {
    id: 'village',
    nom: 'Village',
    description: 'Maisons low-poly autour d’une place centrale, ruelles et champs (160 m).',
    modes: ['entrainement', 'classique', 'battle-royale'],
  },
  {
    id: 'robot-blocs',
    nom: 'Robot Blocs',
    description: 'Arène urbaine : grande structure à deux étages, couverts bas et passerelles (120 m).',
    modes: ['entrainement', 'classique'],
  },
  {
    id: 'robot-ville',
    nom: 'Robot Ville',
    description: 'Arène de 120 m entourée d’un horizon de vrais gratte-ciel : place centrale, bases de tireur et couverts.',
    modes: ['entrainement', 'classique'],
  },
  {
    id: 'rue-stylisee',
    nom: 'Rue Stylisée',
    description: 'Une longue rue en croix : magasins, voitures comme couverts et ruelles (140 m).',
    modes: ['entrainement', 'classique'],
  },
];

export const MODE_PAR_DEFAUT = MODES.find((m) => m.disponible).id; // le premier qui se joue vraiment
export const CARTE_PAR_DEFAUT = 'ile';

// Les cartes que le jeu peut jouer MAINTENANT : celle qui est chargée dans le monde (world.carte.id si B l'a fait, sinon la
// Grande Île actuelle). Quand B livrera world.chargerCarte(id), les autres ids de window.CARTES s'ajouteront ici.
// CORRECTION (Claude A) : B a livré world.chargerCarte(id) et world.cartes : toutes les cartes que le monde sait construire sont jouables
// (le menu demande la carte au monde en cliquant sur « Jouer »). Sans monde (tests), seule la Grande Île.
export function idsCartesDisponibles(game) {
  const liste = game?.world?.cartes;
  const ids = Array.isArray(liste) ? liste.map((c) => c.id).filter((id) => typeof id === 'string') : [];
  const courante = game?.world?.carte?.id;
  if (typeof courante === 'string') ids.push(courante);
  if (!ids.length) ids.push(CARTE_PAR_DEFAUT);
  return new Set(ids);
}

// Peut-on lancer ce mode sur cette carte ? { ok, bouton (le texte du bouton), raison (pourquoi pas) }
export function verifierChoix({ mode, carte, disponibles }) {
  if (!mode?.disponible) return { ok: false, bouton: 'Bientôt', raison: 'Ce mode n’est pas encore jouable.' };
  if (!disponibles?.has(carte?.id)) return { ok: false, bouton: 'Bientôt', raison: 'Cette carte n’est pas encore prête.' };
  if (!carte.modes.includes(mode.id)) return { ok: false, bouton: 'Indisponible', raison: 'Cette carte ne propose pas ce mode.' };
  return { ok: true, bouton: 'Jouer', raison: '' };
}
