// Qualité graphique (Claude A). Trois niveaux : Basse (par défaut, pensée pour un petit PC : 8 Go de RAM, carte graphique intégrée),
// Moyenne et Haute. Ce qui coûte le plus cher à une petite carte graphique, c'est le NOMBRE DE PIXELS dessinés et le lissage des bords
// (antialias) : la qualité joue donc surtout là-dessus. La distance de vue et les ombres sont gérées par chaque carte (B).
//
// Choix du niveau, par ordre de priorité : l'adresse (?qualite=haute) > ce que le joueur a choisi avant (mémorisé) > Basse.
// Touche F9 : passe au niveau suivant (Basse → Moyenne → Haute → Basse) et affiche un petit message.
// Le lissage des bords ne peut pas changer en cours de partie : après un changement, il faut recharger la page pour qu'il compte
// (`game.qualite.rechargementConseille`).
//
// Interface (ajoutée à `game`) : game.qualite = { niveau, liste, config(), definir(id), suivant(), rechargementConseille }
//   événement 'qualite:changee' { niveau, config }

const CLE = 'kaay-war-qualite';
export const NIVEAUX = {
  basse: { id: 'basse', nom: 'Basse', echelle: 0.75, antialias: false },   // 56 % des pixels : le gain le plus fort
  moyenne: { id: 'moyenne', nom: 'Moyenne', echelle: 1, antialias: false },
  haute: { id: 'haute', nom: 'Haute', echelle: 'ecran', antialias: true },  // résolution de l'écran (jusqu'à 2x)
};
export const ORDRE = ['basse', 'moyenne', 'haute'];
export const DEFAUT = 'basse';

const lire = (fenetre, stockage) => {
  try {
    const demande = new URLSearchParams(fenetre?.location?.search ?? '').get('qualite');
    if (demande && NIVEAUX[demande]) return demande;
  } catch { /* adresse illisible : on passe */ }
  try {
    const memo = stockage?.getItem(CLE);
    if (memo && NIVEAUX[memo]) return memo;
  } catch { /* stockage bloqué (navigation privée) : on passe */ }
  return DEFAUT;
};

// Le niveau choisi AVANT de créer le moteur de rendu (pour savoir s'il faut lisser les bords).
export function niveauInitial(fenetre = globalThis.window, stockage = globalThis.localStorage) {
  return lire(fenetre, stockage);
}

// Pixels par pixel d'écran pour un niveau.
export function echellePixels(niveau, ratioEcran = 1) {
  const c = NIVEAUX[niveau] ?? NIVEAUX[DEFAUT];
  return c.echelle === 'ecran' ? Math.min(ratioEcran || 1, 2) : c.echelle;
}

export function createQualite(game, { fenetre = globalThis.window, stockage = globalThis.localStorage, document: doc = globalThis.document, antialiasInitial } = {}) {
  let niveau = lire(fenetre, stockage);
  const lisseAuDepart = antialiasInitial ?? NIVEAUX[niveau].antialias;
  const q = {
    niveau,
    liste: ORDRE.map((id) => NIVEAUX[id]),
    rechargementConseille: false,
    config: () => NIVEAUX[niveau],
    definir(id) {
      if (!NIVEAUX[id]) return false;
      niveau = id; q.niveau = id;
      try { stockage?.setItem(CLE, id); } catch { /* pas grave */ }
      appliquer();
      q.rechargementConseille = NIVEAUX[id].antialias !== lisseAuDepart;
      game.events?.emit?.('qualite:changee', { niveau: id, config: NIVEAUX[id] });
      message();
      return true;
    },
    suivant() { return q.definir(ORDRE[(ORDRE.indexOf(niveau) + 1) % ORDRE.length]); },
  };

  function appliquer() {
    const r = game.renderer;
    if (!r) return;
    r.setPixelRatio?.(echellePixels(niveau, fenetre?.devicePixelRatio));
    // le canevas garde la taille de la fenêtre : on redonne la taille au moteur pour qu'il recalcule ses pixels
    if (fenetre?.innerWidth) r.setSize?.(fenetre.innerWidth, fenetre.innerHeight, false);
  }

  // petit message en haut à gauche, 2 secondes
  let boite = null, minuteur = null;
  function message() {
    if (!doc?.createElement) return;
    if (!boite) {
      boite = doc.createElement('div');
      boite.style.cssText = 'position:fixed;left:16px;top:16px;z-index:60;padding:6px 12px;background:rgba(0,0,0,0.6);color:#fff;font:bold 14px sans-serif;border-radius:6px;pointer-events:none;display:none;';
      doc.body?.append(boite);
    }
    boite.textContent = `Qualité : ${NIVEAUX[niveau].nom}` + (q.rechargementConseille ? ' (recharge la page pour lisser les bords)' : '');
    boite.style.display = 'block';
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { boite.style.display = 'none'; }, 2200);
  }

  doc?.addEventListener?.('keydown', (e) => { if (e.code === 'F9' && !e.repeat) { e.preventDefault?.(); q.suivant(); } });
  appliquer();
  game.qualite = q;
  return q;
}
