// Menu d'objets transparent (Claude A) : le terrain reste visible derrière.
// Chaque objet est une vignette avec son image ; on clique dessus.
//   const inv = createInventaire(game);
//   inv.ouvrir({ titreSac, lireSac: () => [vignette...], cliquerSac(i), jeterSac(i), titreBoite, lireBoite: () => [vignette...], cliquerBoite(i), aide });
// Le sac occupe un tiers de l'écran en bas à gauche (il en « sort ») ; la caisse s'ouvre à sa droite.
// On peut cliquer un objet, ou le GLISSER : vers « jeter » (jeterSac), vers la caisse (cliquerSac), de la caisse vers le sac (cliquerBoite).
//   vignette = { type: 'arme'|'kit'|'munitions'|'grenade', nom, detail, quantite, badge, indice, actif }
import { creerIcone, chargerImagesFournies, brancherRendu3D } from './icones.js';
import { createRendu3D } from './icones3d.js';
import { ARMES } from '../weapons/definitions.js';

const SEUIL_GLISSER = 6; // pixels : en dessous c'est un clic, au-dessus c'est un glisser-déposer
const STYLE_PANNEAU =
  'position:absolute;bottom:0;display:flex;flex-direction:column;box-sizing:border-box;height:56vh;padding:12px 14px;overflow:hidden;pointer-events:auto;' +
  'background:rgba(10,16,12,0.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);border:1px solid rgba(255,255,255,0.35);border-bottom:0;border-radius:0 14px 0 0;' +
  'text-shadow:0 1px 3px #000;transform-origin:0 100%;transform:translate(-30%,30%) scale(0.35);opacity:0;transition:transform .22s ease-out,opacity .22s ease-out;';

export function createInventaire(game) {
  let racine = null, colSac = null, colBoite = null, aide = null, zoneJeter = null;
  let ouvert = false;
  let courant = null; // les options passées à ouvrir()
  let drag = null;    // { source, index, vignette, px, py, actif, fantome }
  let apresGlisse = false; // le clic qui suit un glisser est ignoré

  function construire() {
    racine = document.createElement('div');
    // Le sac sort du coin en bas à gauche et prend un tiers de l'écran ; la caisse s'ouvre juste à côté.
    racine.style.cssText = 'position:fixed;inset:0;z-index:50;display:none;pointer-events:none;font:15px sans-serif;color:#fff;user-select:none;';
    colSac = document.createElement('div');
    colSac.style.cssText = STYLE_PANNEAU + 'left:0;width:33.3vw;min-width:330px;';
    colBoite = document.createElement('div');
    colBoite.style.cssText = STYLE_PANNEAU + 'left:calc(33.3vw + 10px);width:30vw;min-width:300px;border-radius:14px 14px 0 0;';
    aide = document.createElement('div');
    aide.style.cssText = 'position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:6px 14px;background:rgba(0,0,0,0.45);border-radius:8px;font-size:13px;opacity:0.9;pointer-events:none;text-shadow:0 1px 3px #000;';
    racine.append(colSac, colBoite, aide);
    document.body.append(racine);
    chargerImagesFournies();
    try { brancherRendu3D(createRendu3D(game), ARMES); } catch (e) { console.info('Images 3D des armes indisponibles :', e?.message ?? e); }
    document.addEventListener('mousemove', (e) => { if (ouvert && drag) mouvement(e); });
    document.addEventListener('mouseup', (e) => { if (ouvert && drag) relacher(e); });
  }

  // ---- Glisser-déposer ----
  function mouvement(e) {
    if (!drag.actif) {
      if (Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < SEUIL_GLISSER) return;
      drag.actif = true;
      drag.fantome = document.createElement('div');
      drag.fantome.style.cssText = 'position:fixed;z-index:60;pointer-events:none;opacity:0.9;transform:translate(-50%,-50%);';
      drag.fantome.append(creerIcone(drag.vignette.type, drag.vignette.nom, 72));
      document.body.append(drag.fantome);
      if (drag.source === 'sac' && zoneJeter) zoneJeter.style.background = 'rgba(200,40,30,0.38)';
    }
    drag.fantome.style.left = e.clientX + 'px';
    drag.fantome.style.top = e.clientY + 'px';
  }

  function relacher(e) {
    const d = drag; drag = null;
    if (zoneJeter) zoneJeter.style.background = 'rgba(200,40,30,0.16)';
    if (!d.actif) return; // pas déplacé : c'est un simple clic, géré par le bouton
    d.fantome.remove();
    apresGlisse = true; setTimeout(() => { apresGlisse = false; }, 0);
    const cible = document.elementFromPoint?.(e.clientX, e.clientY);
    const dans = (el) => !!el && !!cible && (el === cible || el.contains(cible));
    if (d.source === 'sac') {
      if (dans(zoneJeter) && courant.jeterSac) courant.jeterSac(d.index);
      else if (courant.lireBoite && dans(colBoite)) courant.cliquerSac?.(d.index); // glissé dans la caisse : déposé dedans
    } else if (d.source === 'boite') {
      if (dans(colSac)) courant.cliquerBoite?.(d.index); // glissé dans le sac : pris
    }
    dessiner();
  }

  function vignette(v, clic, source, index) {
    const b = document.createElement('button');
    const actif = v.actif !== false && !!clic;
    b.type = 'button';
    b.disabled = !actif;
    b.title = v.indice ?? '';
    b.style.cssText =
      'position:relative;display:flex;flex-direction:column;align-items:center;width:100px;padding:8px 4px 6px;color:#fff;font:inherit;text-shadow:0 1px 3px #000;' +
      'background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.28);border-radius:10px;' + (actif ? 'cursor:grab;' : 'cursor:default;opacity:0.65;');
    if (actif) {
      b.addEventListener('mouseenter', () => { b.style.background = 'rgba(255,211,77,0.22)'; b.style.borderColor = '#ffd34d'; });
      b.addEventListener('mouseleave', () => { b.style.background = 'rgba(255,255,255,0.08)'; b.style.borderColor = 'rgba(255,255,255,0.28)'; });
      b.addEventListener('click', (e) => { e.stopPropagation(); if (apresGlisse) return; clic(); });
      b.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        drag = { source, index, vignette: v, px: e.clientX, py: e.clientY, actif: false, fantome: null };
      });
    }
    b.append(creerIcone(v.type, v.nom, 64));
    const nom = document.createElement('div'); nom.textContent = v.nom; nom.style.cssText = 'font-weight:bold;font-size:12px;margin-top:2px;text-align:center;';
    b.append(nom);
    if (v.detail) { const d = document.createElement('div'); d.textContent = v.detail; d.style.cssText = 'font-size:11px;opacity:0.8;text-align:center;'; b.append(d); }
    if (v.quantite > 1) {
      const q = document.createElement('div'); q.textContent = '\u00d7' + v.quantite;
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

  function remplir(col, titre, liste, clic, vide, source, pied) {
    col.replaceChildren();
    const t = document.createElement('div');
    t.textContent = titre; t.style.cssText = 'font-weight:bold;font-size:16px;color:#ffd34d;margin-bottom:8px;flex:none;';
    col.append(t);
    const grille = document.createElement('div');
    grille.style.cssText = 'display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px;flex:1;overflow:auto;min-height:0;';
    liste.forEach((v, i) => grille.append(vignette(v, clic ? () => { clic(i); dessiner(); } : null, source, i)));
    if (liste.length === 0) { const e = document.createElement('div'); e.textContent = vide; e.style.cssText = 'opacity:0.7;padding:20px 4px;'; grille.append(e); }
    col.append(grille);
    if (pied) col.append(pied);
  }

  function dessiner() {
    if (!ouvert || !courant) return;
    let pied = null;
    if (courant.jeterSac) {
      zoneJeter = document.createElement('div');
      zoneJeter.textContent = '\u{1F5D1} Glisse un objet ici pour le jeter';
      zoneJeter.style.cssText = 'flex:none;margin-top:8px;padding:10px;text-align:center;font-size:13px;border:2px dashed rgba(255,120,100,0.8);border-radius:10px;background:rgba(200,40,30,0.16);';
      pied = zoneJeter;
    } else zoneJeter = null;
    remplir(colSac, courant.titreSac, courant.lireSac(), courant.cliquerSac, 'Le sac est vide', 'sac', pied);
    const avecBoite = !!courant.lireBoite;
    colBoite.style.display = avecBoite ? 'flex' : 'none';
    if (avecBoite) remplir(colBoite, courant.titreBoite, courant.lireBoite(), courant.cliquerBoite, 'Il n\u2019y a plus rien', 'boite', null);
    aide.textContent = courant.aide ?? '';
    aide.style.display = courant.aide ? 'block' : 'none';
  }

  function animer(entree) {
    for (const c of [colSac, colBoite]) {
      c.style.transform = entree ? 'none' : 'translate(-30%,30%) scale(0.35)';
      c.style.opacity = entree ? '1' : '0';
    }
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
      racine.style.display = 'block';
      dessiner();
      // Le sac « sort » du coin en bas à gauche : on laisse le navigateur dessiner l'état de départ, puis on lance le mouvement
      const lancer = () => animer(true);
      if (globalThis.requestAnimationFrame) { void racine.offsetWidth; globalThis.requestAnimationFrame(lancer); } else lancer();
      return true;
    },
    rafraichir: dessiner,
    fermer() {
      if (!ouvert) return false;
      ouvert = false;
      courant = null;
      racine.style.display = 'none';
      if (drag?.fantome) drag.fantome.remove();
      drag = null;
      animer(false);
      game.resume();
      game.player?.lockPointer?.();
      return true;
    },
  };
}
