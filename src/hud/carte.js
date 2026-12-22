// Carte plein écran de la Grande Île (Claude A) : on l'ouvre avec la touche M.
//   - la carte est vue de dessus, le nord (z négatif) est en haut ;
//   - molette : zoom ; glisser : déplacer la carte ; clic : poser un repère (clic sur un repère : le retirer) ;
//   - le jeu est mis en pause pendant que la carte est ouverte ; M, Échap ou « Fermer » la referment.
// Les repères (8 au maximum) s'affichent aussi sur la mini-carte (le radar) : un losange jaune, collé au bord s'il est loin.
// Ce fichier ne dessine que ce que le monde expose déjà (game.world.colliders). Les noms de zones et le lac viennent de
// game.world.carte s'il existe (voir CONTRACT.md), sinon des valeurs par défaut qui décrivent la Grande Île actuelle.

export const REPERES_MAX = 8;
const ECHELLE_MAX = 10;        // pixels par mètre au zoom maximum
const SEUIL_GLISSER = 4;       // pixels : en dessous, c'est un clic ; au-dessus, un déplacement
const RAYON_REPERE = 14;       // pixels : un clic aussi près d'un repère le retire

// Ce qu'on affiche par défaut (décrit dans l'en-tête de src/world/island.js)
const ZONES_PAR_DEFAUT = [
  { nom: 'Ville', x: 0, z: 0 },
  { nom: 'Forêt et camp', x: 0, z: -150 },
  { nom: 'Port', x: 150, z: 0 },
  { nom: 'Base militaire', x: 0, z: 158 },
  { nom: 'Ferme et village', x: -150, z: 30 },
];
const LAC_PAR_DEFAUT = { x: -130, z: 140, rayon: 48 };

// ---- Maths de la vue (pures, testées) ----
// vue = { cx, cz, echelle, largeur, hauteur } : (cx, cz) = point du monde au centre de l'écran, echelle = pixels par mètre
export function mondeVersEcran(vue, x, z) {
  return [vue.largeur / 2 + (x - vue.cx) * vue.echelle, vue.hauteur / 2 + (z - vue.cz) * vue.echelle];
}
export function ecranVersMonde(vue, px, py) {
  return [vue.cx + (px - vue.largeur / 2) / vue.echelle, vue.cz + (py - vue.hauteur / 2) / vue.echelle];
}
// Zoom autour d'un point de l'écran : le point du monde sous la souris reste sous la souris.
export function zoomerVers(vue, px, py, facteur, echelleMin) {
  const [mx, mz] = ecranVersMonde(vue, px, py);
  vue.echelle = Math.max(echelleMin, Math.min(ECHELLE_MAX, vue.echelle * facteur));
  vue.cx = mx - (px - vue.largeur / 2) / vue.echelle;
  vue.cz = mz - (py - vue.hauteur / 2) / vue.echelle;
}
// Garde le centre de la vue dans la carte (on ne se perd pas dans l'océan)
function garder(vue, bornes) {
  vue.cx = Math.max(bornes.minX, Math.min(bornes.maxX, vue.cx));
  vue.cz = Math.max(bornes.minZ, Math.min(bornes.maxZ, vue.cz));
}

// Ajoute un repère, ou retire celui qui est tout près du clic. Renvoie 'ajoute' ou 'retire'.
export function basculerRepere(reperes, vue, px, py) {
  for (let i = 0; i < reperes.length; i++) {
    const [ex, ey] = mondeVersEcran(vue, reperes[i].x, reperes[i].z);
    if (Math.hypot(ex - px, ey - py) <= RAYON_REPERE) {
      reperes.splice(i, 1);
      return 'retire';
    }
  }
  const [x, z] = ecranVersMonde(vue, px, py);
  reperes.push({ x, z });
  while (reperes.length > REPERES_MAX) reperes.shift(); // le plus ancien s'efface
  return 'ajoute';
}

export function createCarte(game) {
  const reperes = []; // { x, z } dans le monde
  let ouverte = false;
  let canvas = null;
  let ctx = null;
  let barre = null;
  let racine = null;
  let image = null; // requestAnimationFrame en cours
  let bornes = { minX: -190, maxX: 190, minZ: -190, maxZ: 190 };
  let echelleMin = 1;
  let joueur = { x: 0, z: 0, yaw: 0 };
  const vue = { cx: 0, cz: 0, echelle: 1, largeur: 800, hauteur: 600 };
  let appui = null; // { px, py, cx, cz, glisse }

  const monde = () => game.world ?? {};
  const zones = () => monde().carte?.zones ?? ZONES_PAR_DEFAUT;
  const lac = () => monde().carte?.lac ?? LAC_PAR_DEFAUT;

  // Limites de la carte : les murs invisibles de B entourent l'île, donc les boîtes du monde donnent sa taille.
  function calculerBornes() {
    const boites = monde().colliders ?? [];
    let minX = -100, maxX = 100, minZ = -100, maxZ = 100;
    for (const b of boites) {
      minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
      minZ = Math.min(minZ, b.min.z); maxZ = Math.max(maxZ, b.max.z);
    }
    // Les murs invisibles sont ajoutés autour de l'île : on garde un petit contour d'océan
    bornes = { minX, maxX, minZ, maxZ };
  }

  function construire() {
    racine = document.createElement('div');
    racine.style.cssText =
      'position:fixed;inset:0;z-index:50;display:none;background:rgba(5,12,20,0.88);font-family:sans-serif;color:#fff;user-select:none;';
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;';
    ctx = canvas.getContext ? canvas.getContext('2d') : null;

    barre = document.createElement('div');
    barre.style.cssText =
      'position:absolute;left:0;right:0;top:0;padding:10px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;' +
      'background:rgba(0,0,0,0.55);font-size:15px;';
    const titre = document.createElement('b');
    titre.textContent = 'Carte de la Grande Île';
    titre.style.cssText = 'font-size:18px;margin-right:12px;color:#ffd34d;';
    const aide = document.createElement('span');
    aide.textContent = 'Molette : zoom · Glisser : déplacer · Clic : poser ou retirer un repère · M ou Échap : fermer';
    aide.style.cssText = 'opacity:0.85;flex:1;min-width:260px;';
    const bouton = (texte, action) => {
      const b = document.createElement('button');
      b.textContent = texte;
      b.style.cssText = 'padding:6px 12px;font-size:14px;cursor:pointer;border:0;border-radius:6px;background:#ffd34d;color:#222;font-weight:bold;';
      b.addEventListener('click', (e) => { e.stopPropagation(); action(); });
      b.addEventListener('mousedown', (e) => e.stopPropagation());
      return b;
    };
    barre.append(
      titre, aide,
      bouton('Centrer sur moi', () => { vue.cx = joueur.x; vue.cz = joueur.z; dessiner(); }),
      bouton('Effacer les repères', () => { reperes.length = 0; dessiner(); }),
      bouton('Fermer', () => fermer())
    );
    racine.append(canvas, barre);
    document.body.append(racine);

    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      appui = { px: e.clientX, py: e.clientY, cx: vue.cx, cz: vue.cz, glisse: false };
    });
    document.addEventListener('mousemove', (e) => {
      if (!ouverte || !appui) return;
      const dx = e.clientX - appui.px, dy = e.clientY - appui.py;
      if (!appui.glisse && Math.hypot(dx, dy) < SEUIL_GLISSER) return;
      appui.glisse = true;
      vue.cx = appui.cx - dx / vue.echelle;
      vue.cz = appui.cz - dy / vue.echelle;
      garder(vue, bornes);
      dessiner();
    });
    document.addEventListener('mouseup', (e) => {
      if (!ouverte || !appui) return;
      const a = appui;
      appui = null;
      if (!a.glisse) {
        basculerRepere(reperes, vue, e.clientX, e.clientY);
        dessiner();
      }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault?.();
      zoomerVers(vue, e.clientX, e.clientY, e.deltaY < 0 ? 1.2 : 1 / 1.2, echelleMin);
      garder(vue, bornes);
      dessiner();
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault?.());
  }

  function ajuster() { // taille de l'écran -> taille du dessin (net sur les écrans haute résolution)
    const l = globalThis.innerWidth || 1280, h = globalThis.innerHeight || 720;
    const dpr = globalThis.devicePixelRatio || 1;
    vue.largeur = l; vue.hauteur = h;
    canvas.width = Math.round(l * dpr); canvas.height = Math.round(h * dpr);
    // L'île entière tient dans l'écran (avec de la place pour la barre du haut)
    echelleMin = Math.min(l / (bornes.maxX - bornes.minX + 40), (h - 80) / (bornes.maxZ - bornes.minZ + 40));
  }

  function dessiner() {
    if (!ouverte || !ctx) return;
    const dpr = canvas.width / vue.largeur;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vue.largeur, vue.hauteur);
    const e = vue.echelle;
    const [x0, y0] = mondeVersEcran(vue, bornes.minX, bornes.minZ);
    // Océan, puis l'île
    ctx.fillStyle = '#17435f';
    ctx.fillRect(0, 0, vue.largeur, vue.hauteur);
    ctx.fillStyle = '#6f9a54';
    ctx.fillRect(x0, y0, (bornes.maxX - bornes.minX) * e, (bornes.maxZ - bornes.minZ) * e);
    // Lac
    const l = lac();
    if (l) {
      const [lx, ly] = mondeVersEcran(vue, l.x, l.z);
      ctx.fillStyle = '#2f78a8';
      ctx.beginPath(); ctx.arc(lx, ly, l.rayon * e, 0, Math.PI * 2); ctx.fill();
    }
    // Quadrillage tous les 50 m
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(bornes.minX / 50) * 50; x <= bornes.maxX; x += 50) { const [px] = mondeVersEcran(vue, x, 0); ctx.moveTo(px, y0); ctx.lineTo(px, y0 + (bornes.maxZ - bornes.minZ) * e); }
    for (let z = Math.ceil(bornes.minZ / 50) * 50; z <= bornes.maxZ; z += 50) { const [, py] = mondeVersEcran(vue, 0, z); ctx.moveTo(x0, py); ctx.lineTo(x0 + (bornes.maxX - bornes.minX) * e, py); }
    ctx.stroke();
    // Obstacles : petites boîtes = arbres, rochers et véhicules ; grandes = bâtiments et murs
    for (const b of monde().colliders ?? []) {
      const w = b.max.x - b.min.x, p = b.max.z - b.min.z;
      const [bx, by] = mondeVersEcran(vue, b.min.x, b.min.z);
      if (bx > vue.largeur || by > vue.hauteur || bx + w * e < 0 || by + p * e < 0) continue;
      if (w > 100 || p > 100) continue; // les murs invisibles autour de l'île
      const petit = w < 2.2 && p < 2.2;
      ctx.fillStyle = petit ? '#3d6a35' : '#9a9a9a';
      ctx.fillRect(bx, by, Math.max(1.5, w * e), Math.max(1.5, p * e));
    }
    // Noms des zones
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    for (const z of zones()) { const [zx, zy] = mondeVersEcran(vue, z.x, z.z); ctx.fillText(z.nom, zx, zy); }
    ctx.shadowBlur = 0;
    // Repères : une épingle jaune numérotée + la distance depuis toi
    ctx.textAlign = 'left';
    reperes.forEach((r, i) => {
      const [rx, ry] = mondeVersEcran(vue, r.x, r.z);
      ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry - 18); ctx.lineTo(rx + 7, ry - 18); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.arc(rx, ry - 22, 9, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), rx, ry - 18);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
      ctx.fillText(Math.round(Math.hypot(r.x - joueur.x, r.z - joueur.z)) + ' m', rx + 13, ry - 18);
      ctx.shadowBlur = 0;
    });
    // Toi : un triangle blanc qui pointe là où tu regardes
    const [jx, jy] = mondeVersEcran(vue, joueur.x, joueur.z);
    const fx = -Math.sin(joueur.yaw), fz = -Math.cos(joueur.yaw); // direction du regard (x, z)
    ctx.save();
    ctx.translate(jx, jy);
    ctx.rotate(Math.atan2(fz, fx) + Math.PI / 2);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // Échelle : une barre de 100 m
    const barreM = 100 * e;
    ctx.fillStyle = '#fff'; ctx.fillRect(20, vue.hauteur - 28, barreM, 3);
    ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('100 m', 20, vue.hauteur - 34);
    ctx.fillText('Nord ↑', vue.largeur - 70, vue.hauteur - 20);
  }

  function boucle() { // le jeu est en pause : la carte se redessine toute seule (un seul dessin par image)
    if (!ouverte) return;
    dessiner();
    image = globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(boucle) : null;
  }

  function ouvrir() {
    if (ouverte || game.paused || game.player?.dead) return false; // un menu est déjà là, ou on est mort
    if (!racine) construire();
    calculerBornes();
    ajuster();
    const p = game.camera.position;
    joueur = { x: p.x, z: p.z, yaw: game.player?.look?.getYaw?.() ?? 0 };
    vue.echelle = echelleMin;
    vue.cx = (bornes.minX + bornes.maxX) / 2;
    vue.cz = (bornes.minZ + bornes.maxZ) / 2;
    ouverte = true;
    // Ordre important : d'abord la pause, ensuite on libère la souris (le menu de C ignore alors le changement)
    game.pause();
    game.player?.unlockPointer?.();
    racine.style.display = 'block';
    dessiner();
    boucle();
    return true;
  }

  function fermer() {
    if (!ouverte) return false;
    ouverte = false;
    appui = null;
    if (image !== null && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(image);
    image = null;
    racine.style.display = 'none';
    game.resume();
    game.player?.lockPointer?.(); // marche quand on ferme avec une touche ou un clic
    return true;
  }

  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') { if (ouverte) fermer(); else ouvrir(); }
    else if (e.code === 'Escape' && ouverte) fermer();
  });
  globalThis.window?.addEventListener?.('resize', () => { if (ouverte) { ajuster(); dessiner(); } });

  return {
    ouvrir,
    fermer,
    estOuverte: () => ouverte,
    reperes, // [{ x, z }] : lu par le radar
    // Le repère le plus proche d'une position : { numero, distance } ou null
    plusProche(x, z) {
      let meilleur = null;
      reperes.forEach((r, i) => {
        const d = Math.hypot(r.x - x, r.z - z);
        if (!meilleur || d < meilleur.distance) meilleur = { numero: i + 1, distance: d };
      });
      return meilleur;
    },
  };
}
