// Menu d'objets transparent (Claude A) : le terrain reste visible derrière.
// Deux colonnes : le sac à gauche, et à droite une caisse / boîte de butin (facultatif).
// Chaque objet est une vignette avec son image ; on clique dessus.
//   const inv = createInventaire(game);
//   inv.ouvrir({ titreSac, lireSac: () => [vignette...], cliquerSac(i), titreBoite, lireBoite: () => [vignette...], cliquerBoite(i), aide });
//   vignette = { type: 'arme'|'kit'|'munitions'|'grenade', nom, detail, quantite, badge, indice, actif }
import { creerIcone, chargerImagesFournies } from './icones.js';

export function createInventaire(game) {
  let racine = null, colSac = null, colBoite = null, aide = null;
  let ouvert = false;
  let courant = null; // les options passées à ouvrir()

  function construire() {
    racine = document.createElement('div');
    racine.style.cssText = 'position:fixed;inset:0;z-index:50;display:none;pointer-events:none;align-items:center;justify-content:center;gap:22px;font:15px sans-serif;color:#fff;';
    const colonne = () => {
      const d = document.createElement('div');
      d.style.cssText =
        'pointer-events:auto;min-width:300px;max-width:min(46vw,520px);min-height:240px;max-height:72vh;overflow:auto;padding:14px 16px;' +
        'background:rgba(10,16,12,0.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);border:1px solid rgba(255,255,255,0.35);border-radius:12px;text-shadow:0 1px 3px #000;';
      return d;
    };
    colSac = colonne(); colBoite = colonne();
    aide = document.createElement('div');
    aide.style.cssText = 'position:absolute;left:50%;bottom:6vh;transform:translateX(-50%);padding:8px 16px;background:rgba(0,0,0,0.45);border-radius:8px;font-size:13px;opacity:0.9;pointer-events:none;text-shadow:0 1px 3px #000;';
    racine.append(colSac, colBoite, aide);
    document.body.append(racine);
    chargerImagesFournies();
  }

  function vignette(v, clic) {
    const b = document.createElement('button');
    const actif = v.actif !== false && !!clic;
    b.type = 'button';
    b.disabled = !actif;
    b.title = v.indice ?? '';
    b.style.cssText =
      'position:relative;display:flex;flex-direction:column;align-items:center;width:112px;padding:8px 4px 6px;color:#fff;font:inherit;text-shadow:0 1px 3px #000;' +
      'background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.28);border-radius:10px;' + (actif ? 'cursor:pointer;' : 'cursor:default;opacity:0.65;');
    if (actif) {
      b.addEventListener('mouseenter', () => { b.style.background = 'rgba(255,211,77,0.22)'; b.style.borderColor = '#ffd34d'; });
      b.addEventListener('mouseleave', () => { b.style.background = 'rgba(255,255,255,0.08)'; b.style.borderColor = 'rgba(255,255,255,0.28)'; });
      b.addEventListener('click', (e) => { e.stopPropagation(); clic(); });
    }
    b.append(creerIcone(v.type, v.nom, 72));
    const nom = document.createElement('div'); nom.textContent = v.nom; nom.style.cssText = 'font-weight:bold;font-size:13px;margin-top:2px;text-align:center;';
    b.append(nom);
    if (v.detail) { const d = document.createElement('div'); d.textContent = v.detail; d.style.cssText = 'font-size:11px;opacity:0.8;text-align:center;'; b.append(d); }
    if (v.quantite > 1) {
      const q = document.createElement('div'); q.textContent = '×' + v.quantite;
      q.style.cssText = 'position:absolute;right:6px;top:4px;padding:0 6px;background:rgba(0,0,0,0.6);border-radius:8px;font-weight:bold;font-size:13px;';
      b.append(q);
    }
    if (v.badge) {
      const q = document.createElement('div'); q.textContent = v.badge;
      q.style.cssText = 'position:absolute;left:6px;top:4px;padding:0 6px;background:rgba(255,211,77,0.85);color:#000;text-shadow:none;border-radius:8px;font-weight:bold;font-size:11px;';
      b.append(q);
    }
    return b;
  }

  function remplir(col, titre, liste, clic, vide) {
    col.replaceChildren();
    const t = document.createElement('div');
    t.textContent = titre; t.style.cssText = 'font-weight:bold;font-size:17px;color:#ffd34d;margin-bottom:10px;';
    col.append(t);
    const grille = document.createElement('div');
    grille.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;';
    liste.forEach((v, i) => grille.append(vignette(v, clic ? () => { clic(i); dessiner(); } : null)));
    if (liste.length === 0) { const e = document.createElement('div'); e.textContent = vide; e.style.cssText = 'opacity:0.7;padding:20px 4px;'; grille.append(e); }
    col.append(grille);
  }

  function dessiner() {
    if (!ouvert || !courant) return;
    remplir(colSac, courant.titreSac, courant.lireSac(), courant.cliquerSac, 'Le sac est vide');
    const avecBoite = !!courant.lireBoite;
    colBoite.style.display = avecBoite ? 'block' : 'none';
    if (avecBoite) remplir(colBoite, courant.titreBoite, courant.lireBoite(), courant.cliquerBoite, 'Il n\u2019y a plus rien');
    aide.textContent = courant.aide ?? '';
  }

  return {
    estOuvert: () => ouvert,
    ouvrir(options) {
      if (ouvert || game.paused || game.player?.dead) return false;
      if (!racine) construire();
      courant = options;
      ouvert = true;
      // Ordre important : d'abord la pause, ensuite la souris est libérée (le menu de C ignore alors le changement)
      game.pause();
      game.player?.unlockPointer?.();
      racine.style.display = 'flex';
      dessiner();
      return true;
    },
    rafraichir: dessiner,
    fermer() {
      if (!ouvert) return false;
      ouvert = false;
      courant = null;
      racine.style.display = 'none';
      game.resume();
      game.player?.lockPointer?.();
      return true;
    },
  };
}
