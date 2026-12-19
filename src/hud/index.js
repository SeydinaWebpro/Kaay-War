// Interface en jeu (Claude A) : viseur, barre de vie, munitions.
// Ce sont de simples éléments HTML posés par-dessus le jeu.
export function createHud() {
  const racine = document.createElement('div');
  racine.style.cssText =
    'position:fixed;inset:0;pointer-events:none;font-family:sans-serif;color:#fff;' +
    'text-shadow:0 0 4px #000;user-select:none;';

  // --- Viseur : une petite croix au centre ---
  const barre = (css) => {
    const b = document.createElement('div');
    b.style.cssText = 'position:absolute;background:#fff;box-shadow:0 0 2px #000;' + css;
    return b;
  };
  racine.append(
    barre('left:50%;top:50%;width:14px;height:2px;transform:translate(-50%,-50%);'),
    barre('left:50%;top:50%;width:2px;height:14px;transform:translate(-50%,-50%);')
  );

  // --- Barre de vie (en bas à gauche) ---
  const blocVie = document.createElement('div');
  blocVie.style.cssText = 'position:absolute;left:24px;bottom:24px;width:220px;';
  const texteVie = document.createElement('div');
  texteVie.style.cssText = 'font-size:14px;margin-bottom:4px;';
  const fondVie = document.createElement('div');
  fondVie.style.cssText = 'height:14px;background:rgba(0,0,0,0.5);border:1px solid #fff;';
  const remplissageVie = document.createElement('div');
  remplissageVie.style.cssText = 'height:100%;background:#3ecf4a;';
  fondVie.append(remplissageVie);
  blocVie.append(texteVie, fondVie);
  racine.append(blocVie);

  // --- Munitions (en bas à droite) ---
  const munitions = document.createElement('div');
  munitions.style.cssText =
    'position:absolute;right:24px;bottom:24px;font-size:28px;font-weight:bold;text-align:right;';
  const infoRecharge = document.createElement('div');
  infoRecharge.style.cssText = 'font-size:14px;font-weight:normal;min-height:18px;';
  const texteMunitions = document.createElement('div');
  munitions.append(infoRecharge, texteMunitions);
  racine.append(munitions);

  document.body.append(racine);

  // On ne touche à la page que si une valeur a changé.
  let derniereVie = null;
  let dernierTexteMunitions = null;
  let dernierRecharge = null;

  return {
    // etat = { vie, chargeur, reserve, rechargement }
    update(etat) {
      if (etat.vie !== derniereVie) {
        derniereVie = etat.vie;
        texteVie.textContent = 'Vie : ' + Math.round(etat.vie);
        remplissageVie.style.width = Math.max(0, Math.min(100, etat.vie)) + '%';
        remplissageVie.style.background = etat.vie <= 30 ? '#d93a3a' : '#3ecf4a';
      }
      const t = etat.chargeur + ' / ' + etat.reserve;
      if (t !== dernierTexteMunitions) {
        dernierTexteMunitions = t;
        texteMunitions.textContent = t;
      }
      if (etat.rechargement !== dernierRecharge) {
        dernierRecharge = etat.rechargement;
        infoRecharge.textContent = etat.rechargement ? 'Rechargement...' : '';
      }
    },
  };
}
