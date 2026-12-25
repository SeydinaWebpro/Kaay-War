// Chiffres de dégâts (Claude A) : quand tu touches un ennemi, le nombre de dégâts sort de l'endroit touché, monte et s'efface.
// Tête : rouge et gros. Torse : blanc. Jambes : petit et pâle. Le chiffre reste accroché au point touché (le point du monde où la balle a frappé).
//   const d = createDegats(game, racine);  d.afficher({ x, y, z }, degats, zone);  d.maj();   // maj() à chaque image
const DUREE = 0.9;      // secondes
const MONTEE = 46;      // pixels gagnés pendant la durée
const STYLES = {
  tete:   { couleur: '#ff3b30', taille: 38, poids: 'bold' },
  torse:  { couleur: '#ffffff', taille: 26, poids: 'bold' },
  jambes: { couleur: '#cfd6de', taille: 19, poids: 'normal' },
};
const MAX = 14; // pas plus de 14 chiffres à la fois

export function createDegats(game, racine, maintenant = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000) {
  const actifs = []; // { element, point, debut, dx }
  const V = game?.THREE?.Vector3;

  function projeter(point) { // point du monde -> pixels (ou null s'il est derrière nous)
    if (!V || !game.camera) return null;
    const v = new V(point.x, point.y, point.z);
    if (typeof v.project !== 'function') return null; // (repère simplifié des tests)
    v.project(game.camera);
    if (v.z > 1) return null;
    const l = globalThis.innerWidth || 1280, h = globalThis.innerHeight || 720;
    return [(v.x * 0.5 + 0.5) * l, (-v.y * 0.5 + 0.5) * h];
  }

  return {
    afficher(point, degats, zone = 'torse') {
      if (!point || !(degats > 0)) return;
      const st = STYLES[zone] ?? STYLES.torse;
      const e = document.createElement('div');
      e.textContent = String(Math.round(degats));
      e.style.cssText =
        'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font-family:sans-serif;' +
        `color:${st.couleur};font-size:${st.taille}px;font-weight:${st.poids};` +
        'text-shadow:0 0 3px #000,0 2px 6px #000;will-change:transform,opacity;';
      racine.append(e);
      actifs.push({ element: e, point: { x: point.x, y: point.y, z: point.z }, debut: maintenant(), dx: (Math.random() - 0.5) * 36 });
      while (actifs.length > MAX) { const v = actifs.shift(); v.element.remove?.(); }
      this.maj();
    },
    maj() {
      const t = maintenant();
      for (let i = actifs.length - 1; i >= 0; i--) {
        const a = actifs[i];
        const age = (t - a.debut) / DUREE;
        if (age >= 1) { a.element.remove?.(); actifs.splice(i, 1); continue; }
        const p = projeter(a.point);
        if (!p) { a.element.style.opacity = '0'; continue; }
        const monte = MONTEE * (1 - Math.pow(1 - age, 2)); // monte vite puis ralentit
        a.element.style.transform = `translate(${p[0] + a.dx}px,${p[1] - monte}px) translate(-50%,-50%) scale(${age < 0.12 ? 0.7 + age * 2.5 : 1})`;
        a.element.style.opacity = String(age < 0.6 ? 1 : 1 - (age - 0.6) / 0.4);
      }
    },
    nombre: () => actifs.length,
  };
}
