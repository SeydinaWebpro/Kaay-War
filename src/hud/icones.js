// Images des objets (Claude A) : kit médical, munitions, grenade et chaque arme, sur fond transparent.
// Par défaut elles sont dessinées par le code (aucun fichier). Pour mettre tes propres images :
//   1) dépose des PNG à fond transparent dans  public/icones/  (ex. public/icones/sniper.png) ;
//   2) liste leurs noms dans  public/icones/index.json  (ex. ["sniper", "kit_medical"]).
// Les noms possibles : kit_medical, munitions, grenade, et le nom de l'arme sans accent, en minuscules, avec des _
// (pistolet, revolver, fusil_automatique, mitraillette, fusil_a_pompe, fusil_d_assaut, mitrailleuse_lourde, sniper, ak_28, mini_uzi, fusil_de_precision).
let disponibles = null; // noms des PNG fournis ; null tant qu'on n'a pas regardé
let chargement = null;

export const cle = (nom) => String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// Regarde une seule fois si l'utilisateur a fourni des images (une seule requête, tolérante à l'absence du fichier)
export function chargerImagesFournies(base = './icones/') {
  if (chargement) return chargement;
  chargement = (typeof fetch === 'function' ? fetch(base + 'index.json') : Promise.reject())
    .then((r) => (r.ok ? r.json() : []))
    .then((liste) => { disponibles = new Set(Array.isArray(liste) ? liste : []); return disponibles; })
    .catch(() => { disponibles = new Set(); return disponibles; });
  return chargement;
}

// Photographe 3D branché par l'inventaire : { obtenir(id, quand), enCache(id) } et la table nom d'arme -> id du modèle
let photographe = null;
let modelesParNom = {};
let version = 0; // change quand le photographe est branché : les interfaces refont leurs images
export const versionImages = () => version;
let preparees = false;
// À appeler une fois (HUD ou inventaire) : charge les PNG fournis et branche le photographe 3D, sans bloquer le jeu.
export function preparerImages(game) {
  if (preparees) return;
  preparees = true;
  chargerImagesFournies();
  Promise.all([import('./icones3d.js'), import('../weapons/definitions.js')])
    .then(([m, d]) => brancherRendu3D(m.createRendu3D(game), d.ARMES))
    .catch((e) => console.info('Images 3D des armes indisponibles :', e?.message ?? e));
}
export function brancherRendu3D(rendu, definitions) {
  photographe = rendu; version++;
  modelesParNom = {};
  for (const d of definitions ?? []) if (d.modeleId) modelesParNom[cle(d.nom)] = d.modeleId;
}

const ACIER = '#cfd6de', ACIER2 = '#8d98a5', CONTOUR = '#1b2128';

function forme(ctx, points, remplissage = ACIER) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = remplissage; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = CONTOUR; ctx.lineJoin = 'round'; ctx.stroke();
}
const rect = (ctx, x, y, l, h, c = ACIER) => forme(ctx, [[x, y], [x + l, y], [x + l, y + h], [x, y + h]], c);

// Silhouettes d'armes, dessinées dans un carré de 100 x 100, canon vers la droite
const ARMES = {
  pistolet(c) { rect(c, 30, 38, 46, 13); forme(c, [[34, 51], [52, 51], [48, 74], [36, 74]], ACIER2); rect(c, 74, 41, 8, 7, ACIER2); },
  revolver(c) { rect(c, 44, 36, 40, 10); c.beginPath(); c.arc(44, 46, 11, 0, 7); c.fillStyle = ACIER2; c.fill(); c.stroke(); forme(c, [[30, 52], [46, 52], [40, 78], [26, 74]], '#6b5a48'); },
  smg(c) { rect(c, 24, 38, 56, 13); rect(c, 78, 41, 12, 6, ACIER2); forme(c, [[48, 51], [58, 51], [56, 78], [46, 78]], ACIER2); forme(c, [[26, 51], [38, 51], [34, 68], [24, 66]], '#6b5a48'); },
  fusil(c) { rect(c, 28, 38, 56, 12); rect(c, 82, 41, 14, 6, ACIER2); forme(c, [[8, 38], [28, 38], [28, 54], [8, 62]], '#6b5a48'); forme(c, [[50, 50], [60, 50], [64, 74], [52, 74]], ACIER2); rect(c, 38, 32, 24, 6, ACIER2); },
  pompe(c) { rect(c, 24, 38, 66, 9); rect(c, 46, 47, 26, 8, '#6b5a48'); forme(c, [[6, 38], [24, 38], [24, 56], [6, 64]], '#6b5a48'); rect(c, 88, 40, 6, 5, ACIER2); },
  sniper(c) { rect(c, 20, 42, 74, 8); rect(c, 38, 28, 30, 9, ACIER2); rect(c, 36, 36, 4, 6, ACIER2); rect(c, 62, 36, 4, 6, ACIER2); forme(c, [[4, 40], [20, 40], [20, 58], [4, 64]], '#6b5a48'); forme(c, [[44, 50], [54, 50], [52, 62], [44, 62]], ACIER2); },
  mitrailleuse(c) { rect(c, 22, 36, 64, 14); rect(c, 84, 40, 12, 6, ACIER2); forme(c, [[40, 50], [62, 50], [62, 74], [40, 74]], '#5d6b3a'); forme(c, [[8, 36], [22, 36], [22, 56], [8, 60]], '#6b5a48'); forme(c, [[78, 50], [84, 50], [90, 72], [84, 72]], ACIER2); },
};
const FAMILLE = { pistolet: 'pistolet', revolver: 'revolver', mitraillette: 'smg', mini_uzi: 'smg', fusil_automatique: 'fusil', fusil_d_assaut: 'fusil', ak_28: 'fusil', fusil_a_pompe: 'pompe', sniper: 'sniper', fusil_de_precision: 'sniper', mitrailleuse_lourde: 'mitrailleuse' };

function dessinerObjet(ctx, type, nom) {
  if (type === 'kit' || type === 'soin') {
    forme(ctx, [[18, 30], [82, 30], [82, 78], [18, 78]], '#f4f6f4');
    rect(ctx, 38, 22, 24, 8, ACIER2);
    ctx.fillStyle = '#d42b2b'; ctx.fillRect(44, 40, 12, 30); ctx.fillRect(35, 49, 30, 12);
  } else if (type === 'munitions') {
    forme(ctx, [[14, 50], [86, 50], [86, 80], [14, 80]], '#5d6b3a');
    ctx.fillStyle = '#e8c060';
    for (let i = 0; i < 4; i++) { ctx.fillRect(22 + i * 16, 22, 9, 28); ctx.beginPath(); ctx.arc(26.5 + i * 16, 22, 4.5, 0, 7); ctx.fillStyle = '#b87333'; ctx.fill(); ctx.fillStyle = '#e8c060'; }
    ctx.fillStyle = '#e8c060'; ctx.fillRect(26, 60, 48, 6);
  } else if (type === 'gilet') {
    forme(ctx, [[30, 18], [42, 24], [58, 24], [70, 18], [84, 30], [76, 44], [76, 84], [24, 84], [24, 44], [16, 30]], '#4d5f78');
    rect(ctx, 34, 40, 32, 10, '#6f84a3'); rect(ctx, 34, 56, 32, 10, '#6f84a3'); rect(ctx, 34, 72, 32, 8, '#6f84a3');
    ctx.fillStyle = '#1b2128'; ctx.fillRect(48, 24, 4, 56);
  } else if (type === 'grenade') {
    ctx.beginPath(); ctx.ellipse(50, 56, 22, 26, 0, 0, 7); ctx.fillStyle = '#4a5a32'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = CONTOUR; ctx.stroke();
    rect(ctx, 44, 20, 12, 10, ACIER2);
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(56, 24); ctx.lineTo(74, 30); ctx.lineTo(70, 46); ctx.stroke();
  } else {
    const f = FAMILLE[cle(nom)] ?? 'fusil';
    ARMES[f](ctx);
  }
}

// Renvoie un élément <canvas> (ou <img> si l'utilisateur a fourni son PNG) de `taille` pixels, fond transparent
export function creerIcone(type, nom, taille = 72) {
  const nomCle = type === 'kit' || type === 'soin' ? 'kit_medical' : type === 'munitions' ? 'munitions' : type === 'grenade' ? 'grenade' : type === 'gilet' ? 'gilet' : cle(nom);
  if (disponibles?.has(nomCle)) {
    const img = document.createElement('img');
    img.src = `./icones/${nomCle}.png`;
    img.style.cssText = `width:${taille}px;height:${taille}px;object-fit:contain;`;
    img.alt = nom ?? nomCle;
    return img;
  }
  const idModele = type === 'arme' ? modelesParNom[nomCle] : null;
  if (photographe && idModele) {
    const url = photographe.enCache(idModele);
    const style = `width:${taille}px;height:${taille}px;object-fit:contain;`;
    if (url) { const img = document.createElement('img'); img.src = url; img.style.cssText = style; img.alt = nom ?? nomCle; return img; }
    // Pas encore photographiée : on montre le dessin, puis il est remplacé par la vraie image dès qu'elle est prête
    const provisoire = dessinCode(type, nom, taille);
    photographe.obtenir(idModele, (u) => {
      const img = document.createElement('img'); img.src = u; img.style.cssText = style; img.alt = nom ?? nomCle;
      provisoire.replaceWith(img);
    });
    return provisoire;
  }
  return dessinCode(type, nom, taille);
}

function dessinCode(type, nom, taille) {
  const c = document.createElement('canvas');
  c.width = c.height = 100;
  c.style.cssText = `width:${taille}px;height:${taille}px;`;
  const ctx = c.getContext?.('2d');
  if (ctx) { ctx.save(); dessinerObjet(ctx, type, nom); ctx.restore(); }
  return c;
}
