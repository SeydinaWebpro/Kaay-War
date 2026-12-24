// Cercle de progression au milieu de l'écran (Claude A) : une icône (chargeur ou kit médical) entourée d'un anneau qui se remplit
// dans le sens des aiguilles d'une montre pendant un rechargement ou un soin.
//   const p = createProgression();  racine.append(p.element);  p.maj('recharge' | 'soin' | null, 0..1);
import { creerIcone } from './icones.js';

const R = 42;

function iconeChargeur() { // un chargeur avec ses balles, dessiné par le code
  const c = document.createElement('canvas');
  c.width = c.height = 100; c.style.cssText = 'width:52px;height:52px;';
  const x = c.getContext?.('2d');
  if (x) {
    x.fillStyle = '#e8c060';
    for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(34 + i * 13, 20); x.lineTo(40 + i * 13, 12); x.lineTo(46 + i * 13, 20); x.closePath(); x.fill(); }
    x.fillStyle = '#cfd6de'; x.strokeStyle = '#1b2128'; x.lineWidth = 3;
    x.beginPath(); x.rect(28, 22, 44, 58); x.fill(); x.stroke();
    x.fillStyle = '#8d98a5'; x.fillRect(32, 30, 36, 6); x.fillRect(32, 44, 36, 6); x.fillRect(32, 58, 36, 6);
  }
  return c;
}

export function createProgression() {
  const element = document.createElement('div');
  element.style.cssText = 'position:absolute;left:50%;top:60%;width:100px;transform:translateX(-50%);display:none;text-align:center;pointer-events:none;';
  const toile = document.createElement('canvas'); // l'anneau est dessiné sur un canvas (200 px pour rester net)
  toile.width = toile.height = 200;
  toile.style.cssText = 'display:block;width:100px;height:100px;';
  const ctx = toile.getContext?.('2d');
  function dessiner(couleur, v) {
    if (!ctx) return;
    ctx.clearRect(0, 0, 200, 200);
    ctx.beginPath(); ctx.arc(100, 100, 2 * R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10,16,12,0.35)'; ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
    if (v > 0) { // commence en haut (-90°) et tourne dans le sens des aiguilles d'une montre
      ctx.beginPath(); ctx.arc(100, 100, 2 * R, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
      ctx.lineCap = 'round'; ctx.strokeStyle = couleur; ctx.stroke();
    }
  }
  const centre = document.createElement('div');
  centre.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:100px;display:flex;align-items:center;justify-content:center;';
  const texte = document.createElement('div');
  texte.style.cssText = 'margin-top:4px;font-size:13px;font-weight:bold;text-shadow:0 1px 3px #000;';
  element.append(toile, centre, texte);

  let typeVu = null;
  return {
    element,
    maj(type, valeur = 0) {
      if (!type) { if (typeVu !== null) { typeVu = null; element.style.display = 'none'; } return; }
      if (type !== typeVu) {
        typeVu = type;
        centre.replaceChildren(type === 'soin' ? creerIcone('kit', 'Kit médical', 52) : iconeChargeur());
        texte.textContent = type === 'soin' ? 'Soin' : 'Rechargement';
        element.style.display = 'block';
      }
      const v = Math.max(0, Math.min(1, valeur));
      dessiner(type === 'soin' ? '#4adf6a' : '#ffd34d', v);
    },
  };
}
