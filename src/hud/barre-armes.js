// Barre d'armes en bas à droite (Claude A), comme dans les jeux de tir : les vraies images des armes sur fond transparent,
// l'arme en main est plus grande, avec son chargeur / sa réserve ; en dessous, les kits médicaux et les grenades.
//   const b = createBarreArmes();  racine.append(b.element);  b.maj({ armes:[{nom,chargeur,reserve}], index, kits, grenades });
import { creerIcone, versionImages } from './icones.js';

const FOND = 'rgba(10,16,12,0.38)';

export function createBarreArmes() {
  const element = document.createElement('div');
  element.style.cssText = 'position:absolute;right:20px;bottom:20px;display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none;';
  const rangee = document.createElement('div');
  rangee.style.cssText = 'display:flex;align-items:flex-end;gap:18px;';
  const pastilles = document.createElement('div');
  pastilles.style.cssText = 'display:flex;gap:10px;';
  element.append(rangee, pastilles);

  let cartes = [];
  let cleArmes = null, versionVue = -1;
  let dernierIndex = null;
  let kitsVu = null, grenadesVu = null;

  function carte(arme, i) {
    const c = document.createElement('div');
    c.style.cssText =
      'position:relative;width:150px;padding:6px 8px 6px;box-sizing:border-box;text-align:center;border-radius:10px;transform-origin:100% 100%;' +
      'transition:transform .15s ease-out,opacity .15s,border-color .15s;background:' + FOND + ';backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);';
    const touche = document.createElement('div');
    touche.textContent = String(i + 1);
    touche.style.cssText = 'position:absolute;left:6px;top:4px;font-size:12px;font-weight:bold;opacity:0.85;';
    const image = document.createElement('div');
    image.style.cssText = 'display:flex;justify-content:center;height:84px;';
    image.append(creerIcone('arme', arme.nom, 84));
    const nom = document.createElement('div');
    nom.textContent = arme.nom; nom.style.cssText = 'font-size:12px;opacity:0.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    const munitions = document.createElement('div');
    munitions.style.cssText = 'font-weight:bold;font-size:20px;';
    c.append(touche, image, nom, munitions);
    c._munitions = munitions;
    return c;
  }

  function pastille(type, nom) {
    const p = document.createElement('div');
    p.style.cssText = 'position:relative;width:54px;height:54px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:' + FOND + ';border:1px solid rgba(255,255,255,0.3);';
    p.append(creerIcone(type, nom, 40));
    const q = document.createElement('div');
    q.style.cssText = 'position:absolute;right:3px;bottom:1px;font-weight:bold;font-size:15px;';
    p.append(q);
    p._q = q;
    return p;
  }
  const pKit = pastille('kit', 'Kit médical'), pGrenade = pastille('grenade', 'Grenade');
  pastilles.append(pKit, pGrenade);

  function styleCartes(index) {
    cartes.forEach((c, i) => {
      const active = i === index;
      c.style.transform = active ? 'scale(1.18)' : 'scale(0.92)';
      c.style.opacity = active ? '1' : '0.7';
      c.style.border = active ? '2px solid #ffd34d' : '1px solid rgba(255,255,255,0.3)';
    });
  }

  return {
    element,
    maj(etat) {
      const armes = etat.armes ?? [];
      const cle = armes.map((a) => a.nom).join('|');
      if (cle !== cleArmes || versionVue !== versionImages()) { // armes changées, ou les vraies images viennent d'arriver
        cleArmes = cle; versionVue = versionImages();
        rangee.replaceChildren();
        cartes = armes.map((a, i) => { const c = carte(a, i); rangee.append(c); return c; });
        dernierIndex = null;
      }
      if (etat.index !== dernierIndex) { dernierIndex = etat.index; styleCartes(etat.index); }
      armes.forEach((a, i) => {
        const t = a.chargeur + ' / ' + a.reserve;
        const m = cartes[i]?._munitions;
        if (m && m.textContent !== t) { m.textContent = t; m.style.color = a.chargeur === 0 ? '#ff5a4a' : '#fff'; }
      });
      if (etat.kits !== kitsVu) { kitsVu = etat.kits; pKit._q.textContent = '\u00d7' + (etat.kits ?? 0); pKit.style.opacity = etat.kits > 0 ? '1' : '0.45'; }
      if (etat.grenades !== grenadesVu) { grenadesVu = etat.grenades; pGrenade._q.textContent = '\u00d7' + (etat.grenades ?? 0); pGrenade.style.opacity = etat.grenades > 0 ? '1' : '0.45'; }
    },
  };
}
