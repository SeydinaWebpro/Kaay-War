// Sac à dos (Claude A). On y range les kits médicaux et les lots de munitions ramassés, pour s'en servir plus tard.
//   Tab : ouvre le menu du sac (transparent, voir menu-objets.js ; le jeu est en pause pendant qu'on clique)
//   H   : utiliser un kit médical (soin de 50 points en 2 secondes ; on ne peut pas tirer pendant ce temps,
//         et être touché interrompt le soin sans perdre le kit)
//   F   : lancer une grenade (voir weapons/grenades.js)
//   G   : utiliser un lot de munitions (remplit la réserve des armes en main, comme une caisse)
export const KITS_MAX = 5;
export const LOTS_MAX = 4;
export const GRENADES_MAX = 5;
export const SOIN = 50;
export const DUREE_SOIN = 2;

export function createSac(game, { soigner, vieActuelle, vieMax = 100, ajouterMunitions, peutRecevoirMunitions, listeArmes, bloquerTir, estMort, son } = {}) {
  let kits = 0;
  let lots = 0;
  let grenades = 0;
  let soinRestant = 0; // > 0 : un soin est en cours

  // --- Message en bas de l'écran (le menu d'objets, lui, est dans menu-objets.js) ---
  const message = document.createElement('div');
  message.style.cssText =
    'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:45;display:none;padding:8px 16px;' +
    'background:rgba(0,0,0,0.5);color:#fff;font:bold 16px sans-serif;border-radius:8px;pointer-events:none;text-shadow:0 1px 3px #000;';
  document.body.append(message);
  let delaiMessage = 0;

  function dire(texte, duree = 1.6) {
    message.textContent = texte;
    message.style.display = 'block';
    delaiMessage = duree;
  }

  function annulerSoin() {
    if (soinRestant <= 0) return false;
    soinRestant = 0;
    bloquerTir?.(false);
    dire('Soin interrompu');
    return true;
  }

  return {
    ajouterKit() {
      if (kits >= KITS_MAX) { dire('Sac plein : plus de place pour un kit'); return false; }
      kits++;
      son?.jouer('ramasser');
      dire('Kit médical ramassé (' + kits + '/' + KITS_MAX + ')');
      return true;
    },
    ajouterLot() {
      if (lots >= LOTS_MAX) { dire('Sac plein : plus de place pour des munitions'); return false; }
      lots++;
      son?.jouer('ramasser');
      dire('Munitions ramassées (' + lots + '/' + LOTS_MAX + ')');
      return true;
    },
    ajouterGrenade() {
      if (grenades >= GRENADES_MAX) { dire('Sac plein : plus de place pour une grenade'); return false; }
      grenades++;
      son?.jouer('ramasser');
      dire('Grenade ramassée (' + grenades + '/' + GRENADES_MAX + ')');
      return true;
    },
    retirerGrenade() { if (grenades <= 0) return false; grenades--; return true; },
    peutAjouterGrenade: () => grenades < GRENADES_MAX,
    peutAjouterKit: () => kits < KITS_MAX,
    peutAjouterLot: () => lots < LOTS_MAX,
    utiliserKit() {
      if (estMort?.() || soinRestant > 0) return false;
      if (kits <= 0) { dire('Aucun kit médical dans le sac'); return false; }
      if (vieActuelle() >= vieMax) { dire('Tu es déjà en pleine forme'); return false; }
      soinRestant = DUREE_SOIN;
      bloquerTir?.(true);
      dire('Soin en cours…', DUREE_SOIN);
      return true;
    },
    utiliserLot() {
      if (estMort?.()) return false;
      if (lots <= 0) { dire('Aucun lot de munitions dans le sac'); return false; }
      if (!peutRecevoirMunitions()) { dire('Tes réserves de munitions sont pleines'); return false; }
      lots--;
      ajouterMunitions();
      son?.jouer('munitions');
      dire('Munitions rechargées');
      return true;
    },
    annulerSoin,
    dire,
    // Déposer : sort un kit / un lot du sac (le menu d'objets les met dans une boîte)
    retirerKit() { if (kits <= 0) return false; kits--; return true; },
    retirerLot() { if (lots <= 0) return false; lots--; return true; },
    limites: () => ({ kitsMax: KITS_MAX, lotsMax: LOTS_MAX, grenadesMax: GRENADES_MAX }),
    enSoin: () => soinRestant > 0,
    etat: () => ({ kits, lots, grenades, soinRestant }),
    progressionSoin: () => (soinRestant > 0 ? 1 - soinRestant / DUREE_SOIN : 0),
    update(dt) {
      if (soinRestant > 0) {
        soinRestant -= dt;
        if (soinRestant <= 0) {
          soinRestant = 0;
          kits--;
          bloquerTir?.(false);
          soigner(SOIN);
          son?.jouer('soin');
          dire('Soigné ! (+' + SOIN + ')');
        }
      }
      if (delaiMessage > 0) {
        delaiMessage -= dt;
        if (delaiMessage <= 0) message.style.display = 'none';
      }
    },
    reset() {
      kits = 0; lots = 0; grenades = 0; soinRestant = 0; delaiMessage = 0;
      message.style.display = 'none';
    },
  };
}
