// Carte de la Grande Île (Claude A) : une fenêtre dans le coin en bas à droite (la moitié de l'écran), le monde du jeu reste visible autour. On l'ouvre avec la touche M.
//   - la carte est vue de dessus, le nord (z négatif) est en haut ;
//   - molette : zoom ; glisser : déplacer la carte ; clic : poser LE repère (un seul, bleu ; clic dessus : le retirer) ;
//   - pas de boutons : toutes les icônes sont montrées ; le jeu est mis en pause pendant que la carte est ouverte ; M ou Échap la referment.
// Le repère s'affiche aussi sur la mini-carte (le radar) : un losange bleu, collé au bord s'il est loin.
// Ce fichier ne dessine que ce que le monde expose déjà (game.world.colliders). Les noms de zones et le lac viennent de
// game.world.carte s'il existe (voir CONTRACT.md), sinon des valeurs par défaut qui décrivent la Grande Île actuelle.

// REFONTE (étape 57) : la carte est dessinée d'après le VRAI terrain (world.hauteurSol) : océan, plages, île, eau intérieure (rivières, bassin du port),
// routes (world.carte.routes), bâtiments vus de loin (boîtes du monde), et seulement les noms des grands lieux (Village, Port...).
// Plus d'armes, de munitions, de trousses ni de quadrillage sur la carte.
export const REPERES_MAX = 1;
export const NIVEAU_MER = -0.6;     // la mer et les rivières : sous ce niveau (le plan d'eau de B est à -0,6 m)
const FOND_N = 256;                 // le terrain est calculé une fois sur une grille de 256 x 256 (~0,4 s), puis gardé
const ECHELLE_MAX = 10;        // pixels par mètre au zoom maximum
const SEUIL_GLISSER = 4;       // pixels : en dessous, c'est un clic ; au-dessus, un déplacement
const LARGEUR_CSS = '50vw'; // la moitié de l'écran, en bas à droite : le monde reste visible autour
const HAUTEUR_CSS = '62vh';
const BLEU = '#2f8cff';      // couleur du repère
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

// ---- Terrain vu de dessus (pur, testé) ----
const melange = (a, b, t) => Math.round(a + (b - a) * t);
// Couleur d'une case de terrain : h = hauteur (m), ombre = -1..1 (pente éclairée depuis le nord-ouest). null = pleine mer (on laisse l'océan).
export function couleurTerrain(h, ombre = 0, rive = true) {
  let r, g, b;
  if (h < NIVEAU_MER - 1.4) return null;                          // eau profonde : c'est l'océan
  if (h < NIVEAU_MER) { r = 47; g = 120; b = 168; }              // eau peu profonde : rivière, bord de mer, bassin du port
  else if (rive && h < 1.0) { r = 214; g = 200; b = 150; }       // plage : seulement le long de l'eau
  else { const t = Math.min(1, Math.max(0, h - 0.35) / 14); r = melange(132, 86, t); g = melange(168, 124, t); b = melange(88, 66, t); }   // prairie -> collines
  const k = 1 + ombre * 0.22;
  return `rgb(${Math.max(0, Math.min(255, Math.round(r * k)))},${Math.max(0, Math.min(255, Math.round(g * k)))},${Math.max(0, Math.min(255, Math.round(b * k)))})`;
}
// Calcule la grille des hauteurs : { n, pas, h: Float32Array((n+1)^2), minX, minZ, mer: nombre de cases d'eau, terre }
export function echantillonnerTerrain(hauteurFn, bornes, n = FOND_N) {
  const h = new Float32Array((n + 1) * (n + 1));
  const pasX = (bornes.maxX - bornes.minX) / n, pasZ = (bornes.maxZ - bornes.minZ) / n;
  let eau = 0, terre = 0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const v = hauteurFn(bornes.minX + i * pasX, bornes.minZ + j * pasZ);
    h[j * (n + 1) + i] = Number.isFinite(v) ? v : 0;
    if (v < NIVEAU_MER) eau++; else terre++;
  }
  return { n, pasX, pasZ, h, minX: bornes.minX, minZ: bornes.minZ, eau, terre };
}
// Cases proches de l'eau (à `rayon` cases ou moins, en rond) : le sable n'existe que là.
export function pochesProchesEau(t, rayon = 6) {
  const W = t.n + 1, r = new Uint8Array(W * W), dec = [];
  for (let dj = -rayon; dj <= rayon; dj++) for (let di = -rayon; di <= rayon; di++) if (di * di + dj * dj <= rayon * rayon) dec.push([di, dj]);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    if (!(t.h[j * W + i] < NIVEAU_MER)) continue;
    for (const [di, dj] of dec) { const x = i + di, y = j + dj; if (x >= 0 && x < W && y >= 0 && y < W) r[y * W + x] = 1; }   // un disque autour de chaque case d'eau
  }
  return r;
}
// Y a-t-il une vraie mer (donc une forme d'île à montrer) ? Les arènes plates : non, on garde un simple carré.
export const aUneMer = (t) => t.eau > t.n * 4;
// Noms des grands lieux : les « secteurs » (Village, Port...) s'ils existent, sinon les zones de la carte, nettoyées (« Port : entrepôt » -> « Port »,
// « Bâtiment 3 » -> « Bâtiment »), sans doublon proche.
export function lieuxAffiches(carte, zonesParDefaut = []) {
  const brut = [];
  if (Array.isArray(carte?.secteurs) && carte.secteurs.length) {
    for (const q of carte.secteurs) { const l = q.limites; if (l) brut.push({ nom: q.nom, x: (l.minX + l.maxX) / 2, z: (l.minZ + l.maxZ) / 2 }); }
  } else for (const z of (carte?.zones ?? zonesParDefaut)) brut.push({ nom: z.nom, x: z.x, z: z.z });
  const propres = [];
  for (const l of brut) {
    const nom = String(l.nom ?? '').split(/\s*:\s*/)[0].replace(/\s+\d+$/, '').trim();
    if (!nom) continue;
    if (propres.some((p) => p.nom === nom && Math.hypot(p.x - l.x, p.z - l.z) < 120)) continue;
    propres.push({ nom, x: l.x, z: l.z });
  }
  return propres;
}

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

// Pose le repère (un seul : il remplace l'ancien), ou le retire si on clique dessus. Renvoie 'ajoute' ou 'retire'.
export function basculerRepere(reperes, vue, px, py) {
  for (let i = 0; i < reperes.length; i++) {
    const [ex, ey] = mondeVersEcran(vue, reperes[i].x, reperes[i].z);
    if (Math.hypot(ex - px, ey - py) <= RAYON_REPERE) {
      reperes.splice(i, 1);
      return 'retire';
    }
  }
  const [x, z] = ecranVersMonde(vue, px, py);
  reperes.length = 0; // un seul repère : le nouveau remplace l'ancien
  reperes.push({ x, z });
  return 'ajoute';
}

export function createCarte(game) {
  const reperes = []; // { x, z } dans le monde
  let objets = { largages: [] }; // seules les caisses larguées (Bataille Royale) restent sur la carte
  let fond = null;        // { cle, toile } : le terrain dessiné une fois (canvas), ou null (arène plate : carré uni)
  let batiments = [];     // [{ x0, z0, w, p }] : bâtiments vus de loin, triés une fois à l'ouverture
  let ouverte = false;
  let canvas = null;
  let ctx = null;
  let panneau = null; // la fenêtre de la carte
  let racine = null;
  let image = null; // requestAnimationFrame en cours
  let bornes = { minX: -190, maxX: 190, minZ: -190, maxZ: 190 };
  let echelleMin = 1;
  let joueur = { x: 0, z: 0, yaw: 0 };
  const vue = { cx: 0, cz: 0, echelle: 1, largeur: 800, hauteur: 600 };
  let appui = null; // { px, py, cx, cz, glisse }

  const monde = () => game.world ?? {};
  game?.events?.on?.('carte:chargee', () => { reperes.length = 0; fond = null; }); // un repère posé sur l'ancienne carte n'a plus de sens ; le terrain change
  const zones = () => monde().carte?.zones ?? ZONES_PAR_DEFAUT;
  const lac = () => monde().carte?.lac ?? LAC_PAR_DEFAUT;

  // Limites de la carte. Si le monde donne sa taille (world.demiTaille, Cartes de B : 60 m à 190 m), on la prend telle quelle.
  // Sinon : les murs invisibles de B entourent l'île, donc les boîtes du monde donnent sa taille.
  function calculerBornes() {
    const demi = monde().demiTaille;
    if (Number.isFinite(demi) && demi > 0) { bornes = { minX: -demi, maxX: demi, minZ: -demi, maxZ: demi }; return; }
    const boites = monde().colliders ?? [];
    let minX = -100, maxX = 100, minZ = -100, maxZ = 100;
    for (const b of boites) {
      minX = Math.min(minX, b.min.x); maxX = Math.max(maxX, b.max.x);
      minZ = Math.min(minZ, b.min.z); maxZ = Math.max(maxZ, b.max.z);
    }
    // Les murs invisibles sont ajoutés autour de l'île : on garde un petit contour d'océan
    bornes = { minX, maxX, minZ, maxZ };
  }

  // Le terrain vu de dessus, dans un canvas gardé en mémoire (une fois par carte)
  function preparerFond() {
    const cle = `${monde().carte?.id ?? '?'}|${bornes.maxX}|${bornes.maxZ}`;
    if (fond && fond.cle === cle) return;
    fond = { cle, toile: null };
    const hf = monde().hauteurSol;
    if (typeof hf !== 'function' || !document.createElement) return;
    const t = echantillonnerTerrain((x, z) => hf(x, z), bornes);
    if (!aUneMer(t)) return;                                 // arène plate : pas de forme d'île
    const toile = document.createElement('canvas');
    toile.width = t.n; toile.height = t.n;
    const c = toile.getContext ? toile.getContext('2d') : null;
    if (!c) return;
    const W = t.n + 1, at = (i, j) => t.h[Math.max(0, Math.min(t.n, j)) * W + Math.max(0, Math.min(t.n, i))];
    const pres = pochesProchesEau(t);
    for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
      const h = at(i, j), ombre = Math.max(-1, Math.min(1, (at(i - 3, j - 3) - at(i + 3, j + 3)) * 0.05));   // relief lissé : pas de rayures
      const col = couleurTerrain(h, h < NIVEAU_MER ? 0 : ombre, pres[j * W + i] === 1);
      if (!col) continue;
      c.fillStyle = col; c.fillRect(i, j, 1, 1);
    }
    fond.toile = toile;
  }
  function preparerBatiments() {
    batiments = [];
    for (const b of monde().colliders ?? []) {
      const w = b.max.x - b.min.x, p = b.max.z - b.min.z, ht = b.max.y - b.min.y;
      if (w > 100 || p > 100) continue;                      // les murs invisibles autour de la carte
      if (w < 2.4 && p < 2.4) continue;                      // arbres, rochers, poteaux : on ne les montre pas
      if (ht < 1.8 && w < 5 && p < 5) continue;              // petites caisses
      batiments.push({ x0: b.min.x, z0: b.min.z, w, p });
    }
  }

  function construire() {
    racine = document.createElement('div');
    // La racine couvre l'écran mais laisse tout passer (pas de fond noir) : seul le panneau est actif.
    racine.style.cssText =
      'position:fixed;inset:0;z-index:50;display:none;pointer-events:none;font-family:sans-serif;color:#fff;user-select:none;';
    panneau = document.createElement('div');
    panneau.style.cssText =
      'position:absolute;right:0;bottom:0;width:' + LARGEUR_CSS + ';height:' + HAUTEUR_CSS + ';' +
      'background:#0b1a26;border:2px solid rgba(255,255,255,0.65);border-right:0;border-bottom:0;border-radius:12px 0 0 0;overflow:hidden;' +
      'box-shadow:0 6px 30px rgba(0,0,0,0.7);pointer-events:auto;';
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;';
    ctx = canvas.getContext ? canvas.getContext('2d') : null;

    panneau.append(canvas);
    racine.append(panneau);
    document.body.append(racine);

    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const [lx, ly] = local(e);
      appui = { px: lx, py: ly, cx: vue.cx, cz: vue.cz, glisse: false };
    });
    document.addEventListener('mousemove', (e) => {
      if (!ouverte || !appui) return;
      const [lx, ly] = local(e);
      const dx = lx - appui.px, dy = ly - appui.py;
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
        const [lx, ly] = local(e);
        basculerRepere(reperes, vue, lx, ly);
        dessiner();
      }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault?.();
      const [lx, ly] = local(e);
      zoomerVers(vue, lx, ly, e.deltaY < 0 ? 1.2 : 1 / 1.2, echelleMin);
      garder(vue, bornes);
      dessiner();
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault?.());
  }

  // Position de la souris dans la carte (et non dans la fenêtre du navigateur)
  function local(e) {
    const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
    return [e.clientX - r.left, e.clientY - r.top];
  }

  function ajuster() { // taille du panneau -> taille du dessin (net sur les écrans haute résolution)
    const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    const l = r && r.width > 0 ? r.width : Math.min((globalThis.innerWidth || 1280) * 0.5, 4000);
    const h = r && r.height > 0 ? r.height : (globalThis.innerHeight || 720) * 0.62;
    const dpr = globalThis.devicePixelRatio || 1;
    vue.largeur = l; vue.hauteur = h;
    canvas.width = Math.round(l * dpr); canvas.height = Math.round(h * dpr);
    // L'île entière tient dans l'écran (avec de la place pour la barre du haut)
    echelleMin = Math.min(l / (bornes.maxX - bornes.minX + 40), h / (bornes.maxZ - bornes.minZ + 40));
  }

  function dessiner() {
    if (!ouverte || !ctx) return;
    const dpr = canvas.width / vue.largeur;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vue.largeur, vue.hauteur);
    const e = vue.echelle;
    const [x0, y0] = mondeVersEcran(vue, bornes.minX, bornes.minZ);
    // Océan, puis l'île (sa forme = le vrai terrain), les routes, les bâtiments, les noms
    ctx.fillStyle = '#1c4f6b';
    ctx.fillRect(0, 0, vue.largeur, vue.hauteur);
    const lgr = (bornes.maxX - bornes.minX) * e, hgt = (bornes.maxZ - bornes.minZ) * e;
    if (fond?.toile) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fond.toile, x0, y0, lgr, hgt);
    } else {
      ctx.fillStyle = '#6f9a54';
      ctx.fillRect(x0, y0, lgr, hgt);
      const l = lac();
      if (l && l.rayon > 0) { const [lx, ly] = mondeVersEcran(vue, l.x, l.z); ctx.fillStyle = '#2f78a8'; ctx.beginPath(); ctx.arc(lx, ly, l.rayon * e, 0, Math.PI * 2); ctx.fill(); }
    }
    // Rivière(s) : points donnés par la carte (world.carte.riviere) reliés en un ruban d'eau
    const rv = (monde().carte?.riviere ?? []).filter((p) => p.x >= bornes.minX && p.x <= bornes.maxX && p.z >= bornes.minZ && p.z <= bornes.maxZ);   // seulement ce qui est sur la carte
    if (rv.length > 1) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2f78a8'; ctx.lineWidth = Math.max(3, (rv[0].largeur ?? 15) * 0.8 * e);
      ctx.beginPath(); rv.forEach((p, i) => { const [px, py] = mondeVersEcran(vue, p.x, p.z); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke();
    }
    // Routes : un trait clair bordé de sombre
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const r of monde().carte?.routes ?? []) {
      const pts = r.points ?? r; if (!pts || pts.length < 2) continue;
      const trace = () => { ctx.beginPath(); pts.forEach((p, i) => { const [px, py] = mondeVersEcran(vue, p[0] ?? p.x, p[1] ?? p.z); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); };
      const larg = Math.max(2.5, (r.largeur ?? 6) * e);
      ctx.strokeStyle = 'rgba(40,36,30,0.85)'; ctx.lineWidth = larg + 2; trace();
      ctx.strokeStyle = '#e4dcc6'; ctx.lineWidth = larg; trace();
    }
    // Bâtiments vus de loin : de petits rectangles gris
    ctx.fillStyle = '#a39c8e'; ctx.strokeStyle = 'rgba(40,36,30,0.7)'; ctx.lineWidth = 1;
    for (const bt of batiments) {
      const [bx, by] = mondeVersEcran(vue, bt.x0, bt.z0);
      const bw = Math.max(2, bt.w * e), bh = Math.max(2, bt.p * e);
      if (bx > vue.largeur || by > vue.hauteur || bx + bw < 0 || by + bh < 0) continue;
      ctx.fillRect(bx, by, bw, bh);
      if (bw > 6 && bh > 6) ctx.strokeRect(bx, by, bw, bh);
    }
    // Noms des grands lieux
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
    for (const z of lieuxAffiches(monde().carte, ZONES_PAR_DEFAUT)) { const [zx, zy] = mondeVersEcran(vue, z.x, z.z); ctx.fillText(z.nom, zx, zy); }
    ctx.shadowBlur = 0;
    // Caisses larguées (Bataille Royale) : un carré rouge avec une étoile
    for (const o of objets.largages ?? []) {
      const [ox, oy] = mondeVersEcran(vue, o.x, o.z);
      if (ox < -10 || oy < -10 || ox > vue.largeur + 10 || oy > vue.hauteur + 10) continue;
      ctx.globalAlpha = o.actif === false ? 0.35 : 1;
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.fillStyle = '#c0281e';
      ctx.fillRect(ox - 8, oy - 8, 16, 16); ctx.strokeRect(ox - 8, oy - 8, 16, 16);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', ox, oy + 4);
      ctx.globalAlpha = 1;
    }
    // Bataille Royale : la route de l'avion (ligne en pointillés) et l'avion lui-même, pour choisir où sauter
    const av = game.world?.avion;
    if (av?.enVol && av.depart && av.arrivee) {
      const [d1x, d1y] = mondeVersEcran(vue, av.depart.x, av.depart.z), [d2x, d2y] = mondeVersEcran(vue, av.arrivee.x, av.arrivee.z);
      ctx.save();
      ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(d1x, d1y); ctx.lineTo(d2x, d2y); ctx.stroke();
      ctx.setLineDash([]);
      const [px, py] = mondeVersEcran(vue, av.position.x, av.position.z);
      ctx.translate(px, py); ctx.rotate(Math.atan2(av.direction.z, av.direction.x) + Math.PI / 2);
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;   // petit avion vu de dessus
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(3, -4); ctx.lineTo(14, 3); ctx.lineTo(14, 6); ctx.lineTo(3, 3); ctx.lineTo(2, 11); ctx.lineTo(6, 14); ctx.lineTo(-6, 14); ctx.lineTo(-2, 11); ctx.lineTo(-3, 3); ctx.lineTo(-14, 6); ctx.lineTo(-14, 3); ctx.lineTo(-3, -4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // Repère : une épingle bleue + la distance depuis toi
    ctx.textAlign = 'left';
    reperes.forEach((r) => {
      const [rx, ry] = mondeVersEcran(vue, r.x, r.z);
      ctx.fillStyle = BLEU; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry - 18); ctx.lineTo(rx + 7, ry - 18); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.arc(rx, ry - 22, 9, 0, Math.PI * 2); ctx.stroke(); ctx.fill();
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
    ctx.fillStyle = '#fff'; ctx.fillRect(14, vue.hauteur - 20, Math.min(barreM, vue.largeur - 100), 3);
    ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('100 m', 14, vue.hauteur - 26);
    ctx.fillText('Nord ↑', vue.largeur - 64, vue.hauteur - 12);
    ctx.font = '12px sans-serif'; ctx.globalAlpha = 0.8;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    ctx.fillText('Molette : zoom · Glisser : déplacer · Clic : repère · M : fermer', 14, 20);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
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
    objets = { largages: game.player?.objetsPourCarte?.()?.largages ?? [] };
    preparerFond();
    preparerBatiments();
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
