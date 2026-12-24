// Gilet pare-balles (Claude A) : une réserve de protection qui prend une partie des dégâts à la place de la vie.
//   const armure = createArmure();
//   armure.equiper(100)   -> true si un gilet est mis (le sien est remplacé seulement s'il est meilleur que l'actuel)
//   armure.absorber(30)   -> dégâts restants pour la vie (ici 12 : le gilet en prend 18 et perd 18 points)
//   armure.retirer()      -> enlève le gilet et renvoie son niveau (pour le déposer), ou 0
export const ARMURE_MAX = 100;
export const PART_ABSORBEE = 0.6; // le gilet prend 60 % de chaque coup tant qu'il lui reste des points

export function createArmure() {
  let niveau = 0;
  return {
    niveau: () => niveau,
    possede: () => niveau > 0,
    equiper(valeur = ARMURE_MAX) {
      const v = Math.min(ARMURE_MAX, Math.max(0, Math.round(valeur)));
      if (v <= niveau) return false; // déjà un gilet au moins aussi bon
      niveau = v;
      return true;
    },
    absorber(degats) {
      if (!(degats > 0) || niveau <= 0) return degats;
      const pris = Math.min(niveau, degats * PART_ABSORBEE);
      niveau -= pris;
      if (niveau < 0.01) niveau = 0;
      return degats - pris;
    },
    retirer() { const v = Math.round(niveau); niveau = 0; return v; },
    reset() { niveau = 0; },
  };
}
