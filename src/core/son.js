// Sons du jeu (Claude A). Pas de fichiers audio : tout est fabriqué par le navigateur (Web Audio).
// Si le navigateur n'a pas d'audio (ou avant le premier clic), les appels ne font rien et ne plantent pas.
//
//   const son = createSon();
//   son.jouer('tir', { arme: 'Sniper' });                // chaque arme a son bruit
//   son.jouer('pas', { x, y, z, gain: 2 });              // avec x, y, z : le son vient de cette direction (audio 3D)
//   son.ecouteur(x, y, z, avantX, avantZ);               // position et direction de l'oreille (le joueur), à chaque image
//   son.setVolume(0.5) / son.getVolume()                // 0 (muet) à 1, mémorisé
//
// Noms : tir, coup, coup_touche, lancer, rebond, explosion, ouverture, vide, recharge, changement, touche, mort_ennemi, degats, mort, soin, munitions, ramasser, pas, atterrissage
const CLE_VOLUME = 'kaaywar.volume';
const VOLUME_DEFAUT = 0.6;

export function createSon() {
  let ctx = null;
  let maitre = null;
  let echo = null; // réverbération partagée
  let sortie = null; // où le son en cours de fabrication se branche
  const oreille = { x: 0, y: 0, z: 0 };
  let bruit = null;
  let boucles = null; // sons continus (moteur d'avion, vent), créés au premier besoin
  const cible = { moteur: 0, vent: 0 }; // niveaux voulus, 0..1 // un tampon de bruit blanc réutilisé par tous les sons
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
      // Écho (réverbération) partagé : un bruit qui s'éteint en 1,4 s, un peu différent à gauche et à droite
      const dureeEcho = Math.floor(ctx.sampleRate * 1.4);
      const impulsion = ctx.createBuffer(2, dureeEcho, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const donnees = impulsion.getChannelData(c);
        for (let i = 0; i < dureeEcho; i++) donnees[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dureeEcho, 3);
      }
      echo = ctx.createConvolver();
      echo.buffer = impulsion;
      const retourEcho = ctx.createGain();
      retourEcho.gain.value = 0.5;
      echo.connect(retourEcho); retourEcho.connect(maitre);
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
    src.connect(f); f.connect(g); g.connect(sortie);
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
    o.connect(g); g.connect(sortie);
    o.start(t);
    o.stop(t + duree + 0.02);
  }

  // Réglages par arme : crack = claquement, corps = fréquence du bruit (Hz), duree = longueur (s), boom = grave (Hz), queue = écho (s), niveau = force
  const PROFILS_TIR = {
    'Pistolet': { crack: 0.9, corps: 2200, duree: 0.09, boom: 140, queue: 0.25, niveau: 0.7 },
    'Revolver': { crack: 1.0, corps: 1100, duree: 0.2, boom: 75, queue: 0.55, niveau: 0.95 },
    'Fusil automatique': { crack: 0.9, corps: 2300, duree: 0.07, boom: 120, queue: 0.25, niveau: 0.65 },
    'Mitraillette': { crack: 0.8, corps: 2600, duree: 0.06, boom: 130, queue: 0.2, niveau: 0.6 },
    'Mini UZI': { crack: 0.9, corps: 2800, duree: 0.055, boom: 150, queue: 0.18, niveau: 0.55 },
    'Fusil à pompe': { crack: 0.7, corps: 700, duree: 0.28, boom: 60, queue: 0.7, niveau: 1.0 },
    'Fusil d’assaut': { crack: 1.0, corps: 1500, duree: 0.13, boom: 95, queue: 0.45, niveau: 0.85 },
    'AK-28': { crack: 1.0, corps: 1200, duree: 0.15, boom: 80, queue: 0.5, niveau: 0.9 },
    'Mitrailleuse lourde': { crack: 0.9, corps: 900, duree: 0.15, boom: 65, queue: 0.5, niveau: 1.0 },
    'Fusil de précision': { crack: 1.0, corps: 800, duree: 0.25, boom: 55, queue: 1.0, niveau: 1.0 },
    'Sniper': { crack: 1.0, corps: 650, duree: 0.35, boom: 45, queue: 1.3, niveau: 1.0 },
  };

  // Sons continus : un moteur d'avion (grondement grave qui vibre) et le vent (souffle plus aigu quand on va vite)
  function creerBoucles() {
    const c = ctx;
    const bruitBoucle = () => { const src = c.createBufferSource(); src.buffer = bruit; src.loop = true; src.start(0); return src; };
    // Moteur : bruit grave + deux notes graves un peu désaccordées + un tremblement lent
    const moteur = c.createGain(); moteur.gain.value = 0; moteur.connect(maitre);
    const bm = bruitBoucle(); const fm = c.createBiquadFilter(); fm.type = 'lowpass'; fm.frequency.value = 220;
    const gbm = c.createGain(); gbm.gain.value = 0.9; bm.connect(fm); fm.connect(gbm); gbm.connect(moteur);
    for (const f of [47, 71, 94]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const fo = c.createBiquadFilter(); fo.type = 'lowpass'; fo.frequency.value = 260;
      const go = c.createGain(); go.gain.value = 0.25;
      o.connect(fo); fo.connect(go); go.connect(moteur); o.start(0);
    }
    const lfo = c.createOscillator(); lfo.frequency.value = 6.5;
    const gl = c.createGain(); gl.gain.value = 0.12; lfo.connect(gl); gl.connect(moteur.gain); lfo.start(0);
    // Vent : deux souffles (moyen et aigu)
    const vent = c.createGain(); vent.gain.value = 0; vent.connect(maitre);
    const bv = bruitBoucle(); const fv = c.createBiquadFilter(); fv.type = 'bandpass'; fv.frequency.value = 700; fv.Q && (fv.Q.value = 0.6);
    bv.connect(fv); fv.connect(vent);
    const bw = bruitBoucle(); const fw = c.createBiquadFilter(); fw.type = 'highpass'; fw.frequency.value = 2500;
    const gw = c.createGain(); gw.gain.value = 0.35; bw.connect(fw); fw.connect(gw); gw.connect(vent);
    boucles = { moteur, vent, fv };
  }

  const SONS = {
    // Un coup de feu en 4 couches : le claquement sec, le corps du bruit, le « boum » grave, puis la queue (écho au loin).
    tir(t, { arme, puissance = 0.5, grave = 0.4 } = {}) {
      const pr = PROFILS_TIR[arme] ?? { crack: 0.5 + 0.4 * puissance, corps: 3000 - 2000 * grave, duree: 0.08 + 0.18 * puissance, boom: 150 - 90 * grave, queue: 0.3 + 0.5 * puissance, niveau: 0.6 + 0.4 * puissance };
      const v = 0.92 + Math.random() * 0.16; // chaque tir est un peu différent
      souffle(t, 0.02, { filtre: 'highpass', freq: 3500 * v, niveau: pr.crack * pr.niveau });
      souffle(t, pr.duree, { filtre: 'bandpass', freq: pr.corps * v, freq2: pr.corps * 0.25, niveau: 0.9 * pr.niveau });
      note(t, 0.08 + pr.duree, pr.boom * 1.6 * v, pr.boom * 0.4, { type: 'sine', niveau: 0.9 * pr.niveau });
      souffle(t + 0.02, pr.queue, { filtre: 'lowpass', freq: 1400, freq2: 150, niveau: 0.28 * pr.niveau });
    },
    // Battement de coeur (vie basse) : deux coups sourds rapprochés
    coeur(t) {
      note(t, 0.14, 70, 38, { type: 'sine', niveau: 0.7 });
      note(t + 0.17, 0.12, 62, 36, { type: 'sine', niveau: 0.5 });
    },
    atterrissage(t, { force = 0.5 } = {}) {
      souffle(t, 0.1 + 0.1 * force, { freq: 500, freq2: 90, niveau: 0.25 + 0.4 * force });
      note(t, 0.1, 110, 50, { type: 'triangle', niveau: 0.2 + 0.3 * force });
    },
    // Le parachute s'ouvre : un « fouet » de toile qui claque, puis un grave sourd
    ouverture(t) {
      souffle(t, 0.35, { filtre: 'bandpass', freq: 3000, freq2: 500, niveau: 0.8 });
      note(t, 0.25, 120, 40, { type: 'triangle', niveau: 0.7 });
      souffle(t + 0.05, 0.12, { filtre: 'highpass', freq: 4000, niveau: 0.4 });
    },
    // Mêlée : le souffle du coup (couteau ou poing), puis le choc quand il touche
    coup(t) { souffle(t, 0.12, { filtre: 'bandpass', freq: 900, freq2: 3200, niveau: 0.3 }); },
    coup_touche(t) { note(t, 0.09, 190, 70, { type: 'triangle', niveau: 0.3 }); souffle(t, 0.05, { filtre: 'lowpass', freq: 1200, niveau: 0.25 }); },
    // Grenade : la goupille (clic métallique) et le jet (souffle), le rebond (tintement), puis l'explosion (grondement qui s'étire)
    lancer(t) { note(t, 0.03, 2600, 1800, { type: 'square', niveau: 0.12 }); souffle(t + 0.04, 0.18, { filtre: 'bandpass', freq: 500, freq2: 1800, niveau: 0.35 }); },
    rebond(t) { note(t, 0.05, 1400, 900, { type: 'triangle', niveau: 0.18 }); souffle(t, 0.04, { filtre: 'highpass', freq: 3000, niveau: 0.15 }); },
    explosion(t) {
      souffle(t, 0.05, { filtre: 'highpass', freq: 2500, niveau: 1.0 });
      souffle(t, 0.45, { filtre: 'lowpass', freq: 1800, freq2: 120, niveau: 1.0 });
      note(t, 0.6, 90, 28, { type: 'sine', niveau: 1.0 });
      souffle(t + 0.1, 1.4, { filtre: 'lowpass', freq: 700, freq2: 60, niveau: 0.45 });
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
    // Position et direction de l'oreille du joueur : à appeler à chaque image.
    ecouteur(x, y, z, avantX = 0, avantZ = -1) {
      oreille.x = x; oreille.y = y; oreille.z = z;
      const L = ctx?.listener;
      if (!L) return;
      try {
        if (L.positionX) {
          L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z;
          L.forwardX.value = avantX; L.forwardY.value = 0; L.forwardZ.value = avantZ;
          L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
        } else {
          L.setPosition?.(x, y, z);
          L.setOrientation?.(avantX, 0, avantZ, 0, 1, 0);
        }
      } catch { /* pas grave */ }
    },
    // options.x / y / z : le son vient de ce point (audio 3D, plus faible et plus sourd quand c'est loin).
    // options.gain : multiplie la force du son.
    jouer(nom, options = {}) {
      if (volume <= 0 || !SONS[nom]) return false;
      const c = contexte();
      if (!c || c.state === 'suspended') return false; // pas encore autorisé par le navigateur
      try {
        const entree = c.createGain();
        entree.gain.value = options.gain ?? 1;
        const envoiEcho = c.createGain();
        envoiEcho.gain.value = 0.35;
        entree.connect(envoiEcho); envoiEcho.connect(echo);
        if (Number.isFinite(options.x) && c.createPanner) {
          const distance = Math.hypot(options.x - oreille.x, (options.y ?? oreille.y) - oreille.y, options.z - oreille.z);
          const p = c.createPanner();
          p.panningModel = 'HRTF';
          p.distanceModel = 'inverse';
          p.refDistance = 3; p.maxDistance = 120; p.rolloffFactor = 1.3;
          if (p.positionX) { p.positionX.value = options.x; p.positionY.value = options.y ?? oreille.y; p.positionZ.value = options.z; }
          else p.setPosition?.(options.x, options.y ?? oreille.y, options.z);
          // Loin : le son devient plus sourd
          const sourd = c.createBiquadFilter();
          sourd.type = 'lowpass';
          sourd.frequency.value = Math.max(1500, 12000 - distance * 120);
          entree.connect(sourd); sourd.connect(p); p.connect(maitre);
        } else {
          entree.connect(maitre);
        }
        sortie = entree;
        SONS[nom](c.currentTime, options);
      } catch { return false; }
      return true;
    },
    // Sons continus du vol. moteur : 0..1 (dans l'avion) ; vent : 0..1 (plus on va vite, plus c'est fort).
    // À appeler à chaque image pendant le vol (ça glisse doucement vers le niveau voulu) ; { moteur: 0, vent: 0 } les coupe.
    ambiance({ moteur = 0, vent = 0 } = {}) {
      cible.moteur = Math.min(1, Math.max(0, moteur));
      cible.vent = Math.min(1, Math.max(0, vent));
      if (!boucles && cible.moteur === 0 && cible.vent === 0) return false;
      const c = contexte();
      if (!c || c.state === 'suspended') return false;
      try {
        if (!boucles) creerBoucles();
        const t = c.currentTime;
        boucles.moteur.gain.setTargetAtTime(cible.moteur * 0.55, t, 0.25);
        boucles.vent.gain.setTargetAtTime(cible.vent * 0.8, t, 0.2);
        boucles.fv.frequency.setTargetAtTime(500 + cible.vent * 1800, t, 0.2); // plus aigu quand on va vite
      } catch { return false; }
      return true;
    },
    niveauxAmbiance: () => ({ ...cible }),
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
