// Sons du jeu (Claude A). Pas de fichiers audio : tout est fabriqué par le navigateur (Web Audio).
// Si le navigateur n'a pas d'audio (ou avant le premier clic), les appels ne font rien et ne plantent pas.
//
//   const son = createSon();
//   son.jouer('tir', { puissance: 0.6, grave: 0.5 });   // puissance 0..1, grave 0..1
//   son.setVolume(0.5) / son.getVolume()                // 0 (muet) à 1, mémorisé
//
// Noms : tir, vide, recharge, changement, touche, mort_ennemi, degats, mort, soin, munitions, ramasser, pas
const CLE_VOLUME = 'kaaywar.volume';
const VOLUME_DEFAUT = 0.6;

export function createSon() {
  let ctx = null;
  let maitre = null;
  let bruit = null; // un tampon de bruit blanc réutilisé par tous les sons
  let volume = VOLUME_DEFAUT;
  try {
    const m = localStorage.getItem(CLE_VOLUME);
    if (m !== null && Number.isFinite(Number(m))) volume = Math.min(1, Math.max(0, Number(m)));
  } catch { /* stockage indisponible */ }

  function contexte() {
    if (ctx) return ctx;
    const Classe = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Classe) return null;
    try {
      ctx = new Classe();
      maitre = ctx.createGain();
      maitre.gain.value = volume;
      maitre.connect(ctx.destination);
      bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  // Les navigateurs n'autorisent le son qu'après un clic ou une touche : on réveille l'audio à ce moment.
  function reveiller() {
    const c = contexte();
    if (c && c.state === 'suspended') c.resume?.();
  }
  for (const nom of ['pointerdown', 'keydown', 'mousedown']) globalThis.document?.addEventListener?.(nom, reveiller);

  // Un souffle de bruit filtré (coups de feu, pas, clics)
  function souffle(t, duree, { filtre = 'lowpass', freq = 2000, freq2, niveau = 0.5 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = bruit;
    const f = ctx.createBiquadFilter();
    f.type = filtre;
    f.frequency.setValueAtTime(freq, t);
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + duree);
    const g = ctx.createGain();
    g.gain.setValueAtTime(niveau, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    src.connect(f); f.connect(g); g.connect(maitre);
    src.start(t, Math.random() * 0.5);
    src.stop(t + duree + 0.02);
  }

  // Une note qui glisse d'une fréquence à une autre
  function note(t, duree, f1, f2, { type = 'sine', niveau = 0.4 } = {}) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
    const g = ctx.createGain();
    g.gain.setValueAtTime(niveau, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g); g.connect(maitre);
    o.start(t);
    o.stop(t + duree + 0.02);
  }

  const SONS = {
    // puissance : 0 petite arme … 1 sniper / mitrailleuse ; grave : 0 aigu … 1 très grave (fusil à pompe, sniper)
    tir(t, { puissance = 0.5, grave = 0.4 } = {}) {
      souffle(t, 0.08 + 0.18 * puissance, { freq: 5000 - 3000 * grave, freq2: 300, niveau: 0.5 + 0.4 * puissance });
      note(t, 0.1 + 0.12 * grave, 170 - 90 * grave, 40, { type: 'triangle', niveau: 0.5 + 0.3 * puissance });
    },
    vide(t) { note(t, 0.04, 1800, 1200, { type: 'square', niveau: 0.12 }); },
    recharge(t) {
      souffle(t, 0.05, { filtre: 'bandpass', freq: 2500, niveau: 0.3 });
      note(t + 0.04, 0.05, 700, 400, { type: 'square', niveau: 0.1 });
      souffle(t + 0.28, 0.07, { filtre: 'bandpass', freq: 1500, niveau: 0.35 });
    },
    changement(t) { souffle(t, 0.09, { filtre: 'bandpass', freq: 1200, freq2: 2400, niveau: 0.25 }); },
    touche(t) { note(t, 0.06, 1500, 1100, { type: 'sine', niveau: 0.3 }); },
    mort_ennemi(t) { note(t, 0.07, 1500, 1100, { niveau: 0.3 }); note(t + 0.08, 0.12, 1000, 700, { niveau: 0.35 }); },
    degats(t) { souffle(t, 0.15, { freq: 600, freq2: 120, niveau: 0.6 }); note(t, 0.15, 120, 50, { type: 'triangle', niveau: 0.4 }); },
    mort(t) { note(t, 1.2, 220, 35, { type: 'sawtooth', niveau: 0.25 }); souffle(t, 0.6, { freq: 500, freq2: 60, niveau: 0.4 }); },
    soin(t) { note(t, 0.15, 523, 523, { niveau: 0.25 }); note(t + 0.1, 0.15, 659, 659, { niveau: 0.25 }); note(t + 0.2, 0.3, 784, 784, { niveau: 0.25 }); },
    munitions(t) { souffle(t, 0.06, { filtre: 'bandpass', freq: 1800, niveau: 0.4 }); souffle(t + 0.09, 0.06, { filtre: 'bandpass', freq: 1200, niveau: 0.4 }); note(t + 0.1, 0.12, 300, 200, { type: 'square', niveau: 0.1 }); },
    ramasser(t) { souffle(t, 0.07, { filtre: 'bandpass', freq: 900, freq2: 1800, niveau: 0.35 }); note(t + 0.05, 0.08, 500, 350, { type: 'square', niveau: 0.1 }); },
    pas(t) { souffle(t, 0.07, { freq: 400 + Math.random() * 200, freq2: 100, niveau: 0.18 }); },
  };

  return {
    NOMS: Object.keys(SONS),
    jouer(nom, options) {
      if (volume <= 0 || !SONS[nom]) return false;
      const c = contexte();
      if (!c || c.state === 'suspended') return false; // pas encore autorisé par le navigateur
      try { SONS[nom](c.currentTime, options); } catch { return false; }
      return true;
    },
    // Volume général de 0 (muet) à 1. Retourne la valeur retenue ; mémorisé.
    setVolume(v) {
      const n = Number(v);
      volume = Math.min(1, Math.max(0, Number.isFinite(n) ? n : VOLUME_DEFAUT));
      if (maitre) maitre.gain.value = volume;
      try { localStorage.setItem(CLE_VOLUME, String(volume)); } catch { /* pas grave */ }
      return volume;
    },
    getVolume: () => volume,
    getVolumeDefaut: () => VOLUME_DEFAUT,
    reveiller,
  };
}
