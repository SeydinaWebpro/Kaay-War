// Apparence des bots (Claude C) : le personnage animé fourni par Claude B.
// On utilise loadMioraCharacter() de src/world/characters/miora.js : il renvoie
// { root, animator } (root regarde vers +Z, pieds à y = 0 ; animator.update(dt, { speed, airborne, crouch })).
// Les fichiers du personnage sont dans public/models/private/, un dossier qui n'est pas sur GitHub :
// sur un autre PC ou sur le site publié, ils sont absents. Dans ce cas on échoue proprement,
// et chaque bot garde sa capsule.
import { loadMioraCharacter } from '../world/characters/miora.js';
import { chargerNeo } from './neo.js'; // (étape 65, Claude A) Neo, le personnage principal : il passe en premier

let dejaSignale = false; // on le dit une seule fois dans la console, pas une fois par bot

// Renvoie une promesse du personnage (ou une promesse qui échoue si les fichiers manquent).
export async function chargerPersonnage() {
  try {
    try {
      return await chargerNeo(); // Neo avec son animation de mort ; s'il manque, on prend le personnage de Miora
    } catch (erreurNeo) {
      if (!dejaSignale) console.info('Neo indisponible pour les bots, repli sur le personnage de Miora.', erreurNeo?.message ?? erreurNeo);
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
