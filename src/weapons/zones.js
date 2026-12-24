// Zones de touche (Claude A) : où la balle a frappé le bot, mesuré depuis ses pieds.
// Le bot actuel (C) mesure 1,5 m pour le corps, sa tête est une sphère centrée à 1,65 m (rayon 0,2).
// Tête : dégâts doublés. Torse : dégâts normaux. Jambes : dégâts réduits.
export const MULTIPLICATEUR = { tete: 2, torse: 1, jambes: 0.7 };
export const HAUT_TETE = 1.45;   // au-dessus : la tête
export const HAUT_JAMBES = 0.8;  // en dessous : les jambes
const ORDRE = { jambes: 0, torse: 1, tete: 2 };

export function zoneTouchee(hauteur) {
  return hauteur >= HAUT_TETE ? 'tete' : hauteur >= HAUT_JAMBES ? 'torse' : 'jambes';
}
// Entre deux zones (plombs d'un fusil à pompe), on garde la plus grave pour l'affichage
export const pireZone = (a, b) => (!a || ORDRE[b] > ORDRE[a] ? b : a);
