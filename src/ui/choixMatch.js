// Les deux modes proposés dans l'accueil. Ce fichier ne contient que les DONNÉES et les règles de lancement ; l'écran est dans menus.js.
//
// Décision de l'utilisateur : il n'y a plus qu'UNE SEULE grande carte, sans choix pour le joueur. L'écran d'accueil affiche donc
// deux grandes cartes-images, côte à côte :
//   « Classe Squad »   (mode 'classique')      : deux équipes face à face, dans un secteur de la carte tiré au hasard par le monde
//   « Bataille Royale » (mode 'battle-royale') : toute la carte, avion, largages
// Au clic, le menu appelle seulement  await game.world.lancerMode(id)  (Claude B) : le monde charge la carte et prépare le mode
// (world.secteur.limites et world.spawnPoints pour le Classique ; world.demiTaille, world.avion et world.largages pour la Bataille Royale).
//
// Les images de fond sont PRIVÉES (jamais sur GitHub, règle de l'administrateur) : public/models/private/images/. Si une image
// manque, la carte garde son fond sombre.

export const MODES = [
  {
    id: 'classique',
    nom: 'Classe Squad',
    description: 'Deux équipes face à face dans un secteur de la carte, tiré au hasard.',
    image: 'menu_classique.jpg',
  },
  {
    id: 'battle-royale',
    nom: 'Bataille Royale',
    description: 'Saute de l’avion sur toute la carte, trouve du butin et survis.',
    image: 'menu_battle_royale.jpg',
  },
];

export const DOSSIER_IMAGES = 'models/private/images/';

// Vite met son adresse de base dans import.meta.env.BASE_URL ('/' par défaut) ; hors de Vite (tests), c'est '/'.
export function baseVite() {
  try {
    return import.meta.env?.BASE_URL ?? '/';
  } catch {
    return '/';
  }
}

// L'adresse de l'image de fond d'un mode (le dossier public/ de Vite est servi à la racine)
export function urlImage(mode, base = baseVite()) {
  return `${base.endsWith('/') ? base : `${base}/`}${DOSSIER_IMAGES}${mode.image}`;
}

// Lance le mode : le monde de B charge la carte (et tire le secteur pour le Classique). Renvoie { repli }.
//   repli: true  = le monde n'a pas encore lancerMode (B ne l'a pas encore livré) : on joue sur la carte déjà chargée, comme avant.
// Si lancerMode échoue, l'erreur remonte : l'écran l'affiche et laisse réessayer.
export async function lancerLeMode(game, id) {
  const monde = game?.world;
  if (typeof monde?.lancerMode === 'function') {
    await monde.lancerMode(id);
    return { repli: false };
  }
  console.info('Le monde n’a pas encore lancerMode (B) : le mode', id, 'se joue sur la carte déjà chargée.');
  return { repli: true };
}
