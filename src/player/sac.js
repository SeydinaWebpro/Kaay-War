// Sac à dos (Claude A). On y range les kits médicaux et les lots de munitions ramassés, pour s'en servir plus tard.
//   Tab : ouvre / ferme l'aperçu du sac (transparent : on voit le terrain derrière, le jeu continue)
//   H   : utiliser un kit médical (soin de 50 points en 2 secondes ; on ne peut pas tirer pendant ce temps,
//         et être touché interrompt le soin sans perdre le kit)
//   G   : utiliser un lot de munitions (remplit la réserve des armes en main, comme une caisse)
export const KITS_MAX = 5;
export const LOTS_MAX = 4;
export const SOIN = 50;
export const DUREE_SOIN = 2;

export function createSac(game, { soigner, vieActuelle, vieMax = 100, ajouterMunitions, peutRecevoirMunitions, listeArmes, bloquerTir, estMort, son } = {}) {
  let kits = 0;
  let lots = 0;
  let ouvert = false;
  let soinRestant = 0; // > 0 : un soin est en cours

  // --- Aperçu transparent (le terrain reste visible derrière) ---
  const panneau = document.createElement('div');
  panneau.style.cssText =
    'position:fixed;left:3vw;top:50%;transform:translateY(-50%);z-index:45;display:none;width:300px;padding:14px 18px;' +
    'background:rgba(10,16,12,0.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);color:#fff;font:15px sans-serif;' +
    'border:1px solid rgba(255,255,255,0.35);border-radius:10px;pointer-events:none;text-shadow:0 1px 3px #000;';
  const message = document.createElement('div');
  message.style.cssText =
    'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:45;display:none;padding:8px 16px;' +
    'background:rgba(0,0,0,0.5);color:#fff;font:bold 16px sans-serif;border-radius:8px;pointer-events:none;text-shadow:0 1px 3px #000;';
  document.body.append(panneau, message);
  let delaiMessage = 0;

  function dire(texte, duree = 1.6) {
    message.textContent = texte;
    message.style.display = 'block';
    delaiMessage = duree;
  }

  const ligne = (texte, style = '') => {
    const d = document.createElement('div');
    d.textContent = texte;
    if (style) d.style.cssText = style;
    return d;
  };
  const pastilles = (n, max) => '■'.repeat(n) + '□'.repeat(max - n);

  function dessiner() {
    if (!ouvert) { panneau.style.display = 'none'; return; }
    panneau.style.display = 'block';
    panneau.replaceChildren();
    panneau.append(ligne('Sac à dos', 'font-weight:bold;font-size:17px;color:#ffd34d;margin-bottom:8px;'));
    panneau.append(ligne(`Kits médicaux  ${pastilles(kits, KITS_MAX)}  ${kits}/${KITS_MAX}`));
    panneau.append(ligne('H : se soigner (+' + SOIN + ')', 'opacity:0.75;font-size:12px;margin-bottom:8px;'));
    panneau.append(ligne(`Lots de munitions  ${pastilles(lots, LOTS_MAX)}  ${lots}/${LOTS_MAX}`));
    panneau.append(ligne('G : recharger les réserves', 'opacity:0.75;font-size:12px;margin-bottom:8px;'));
    panneau.append(ligne('Armes en main', 'margin-top:4px;'));
    for (const a of listeArmes?.() ?? []) {
      panneau.append(ligne(`${a.courante ? '▶' : '  '} ${a.nom}   ${a.chargeur} / ${a.reserve}`, 'font-size:14px;' + (a.courante ? 'color:#ffd34d;' : 'opacity:0.85;')));
    }
    if (soinRestant > 0) panneau.append(ligne('Soin en cours…', 'margin-top:8px;color:#7dff9a;'));
    panneau.append(ligne('Tab : fermer', 'opacity:0.6;font-size:12px;margin-top:8px;'));
  }

  function annulerSoin() {
    if (soinRestant <= 0) return false;
    soinRestant = 0;
    bloquerTir?.(false);
    dire('Soin interrompu');
    dessiner();
    return true;
  }

  return {
    ajouterKit() {
      if (kits >= KITS_MAX) { dire('Sac plein : plus de place pour un kit'); return false; }
      kits++;
      son?.jouer('ramasser');
      dire('Kit médical ramassé (' + kits + '/' + KITS_MAX + ')');
      dessiner();
      return true;
    },
    ajouterLot() {
      if (lots >= LOTS_MAX) { dire('Sac plein : plus de place pour des munitions'); return false; }
      lots++;
      son?.jouer('ramasser');
      dire('Munitions ramassées (' + lots + '/' + LOTS_MAX + ')');
      dessiner();
      return true;
    },
    peutAjouterKit: () => kits < KITS_MAX,
    peutAjouterLot: () => lots < LOTS_MAX,
    utiliserKit() {
      if (estMort?.() || soinRestant > 0) return false;
      if (kits <= 0) { dire('Aucun kit médical dans le sac'); return false; }
      if (vieActuelle() >= vieMax) { dire('Tu es déjà en pleine forme'); return false; }
      soinRestant = DUREE_SOIN;
      bloquerTir?.(true);
      dire('Soin en cours…', DUREE_SOIN);
      dessiner();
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
      dessiner();
      return true;
    },
    annulerSoin,
    basculer() { ouvert = !ouvert; dessiner(); return ouvert; },
    fermer() { ouvert = false; dessiner(); },
    estOuvert: () => ouvert,
    enSoin: () => soinRestant > 0,
    etat: () => ({ kits, lots, soinRestant }),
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
          dessiner();
        }
      }
      if (delaiMessage > 0) {
        delaiMessage -= dt;
        if (delaiMessage <= 0) message.style.display = 'none';
      }
      if (ouvert) dessiner(); // les munitions des armes changent quand on tire
    },
    reset() {
      kits = 0; lots = 0; ouvert = false; soinRestant = 0; delaiMessage = 0;
      message.style.display = 'none';
      dessiner();
    },
  };
}
