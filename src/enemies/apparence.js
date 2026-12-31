// Apparence des bots (Claude C) : le personnage animé fourni par Claude B.
// On utilise loadMioraCharacter() de src/world/characters/miora.js : il renvoie
// { root, animator } (root regarde vers +Z, pieds à y = 0 ; animator.update(dt, { speed, airborne, crouch })).
// Les fichiers du personnage sont dans public/models/private/, un dossier qui n'est pas sur GitHub :
// sur un autre PC ou sur le site publié, ils sont absents. Dans ce cas on échoue proprement,
// et chaque bot garde sa capsule.
import { loadMioraCharacter } from '../world/characters/miora.js';
import { chargerHeros } from './heros.js'; // (étape 69, Claude A) le personnage principal : il passe en premier

let dejaSignale = false; // on le dit une seule fois dans la console, pas une fois par bot

// Renvoie une promesse du personnage (ou une promesse qui échoue si les fichiers manquent).
export async function chargerPersonnage() {
  try {
    try {
      return await chargerHeros(); // le personnage principal avec son animation de mort ; s'il manque, on prend celui de Miora
    } catch (erreurHeros) {
      if (!dejaSignale) console.info('Personnage principal indisponible pour les bots, repli sur celui de Miora.', erreurHeros?.message ?? erreurHeros);
    }
    return await loadMioraCharacter();
  } catch (erreur) {
    if (!dejaSignale) {
      dejaSignale = true;
      console.info('Personnage des bots indisponible : les bots restent des capsules.', erreur?.message ?? erreur);
    }
    throw erreur;
  }
}
