// Indicateur de direction des ennemis proches (Claude A), comme dans Farlight : des traces de pas rouges autour du viseur
// qui montrent de quel côté se trouve un ennemi proche (devant = en haut, derrière = en bas). Plus il est près, plus la trace est visible.
//   const d = createDirection();  racine.append(d.element);  d.maj([{ angle, distance }], portee);
// angle : en radians, 0 = devant toi, positif = vers la droite (sens des aiguilles d'une montre).
const MAX = 6;       // traces affichées en même temps
const RAYON = 118;   // pixels entre le centre de l'écran et les traces

function dessinerPas(c) { // une empreinte de botte, pointe vers le haut
  const x = c.getContext?.('2d');
  if (!x) return;
  x.clearRect(0, 0, 64, 64);
  x.fillStyle = '#ff4a3a'; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.lineWidth = 3;
  x.beginPath(); x.ellipse(32, 24, 13, 18, 0, 0, Math.PI * 2); x.fill(); x.stroke();      // la semelle avant
  x.beginPath(); x.ellipse(32, 50, 9, 9, 0, 0, Math.PI * 2); x.fill(); x.stroke();        // le talon
  x.fillStyle = 'rgba(0,0,0,0.35)';
  for (const [px, py] of [[26, 16], [38, 16], [32, 26]]) { x.beginPath(); x.arc(px, py, 2.4, 0, Math.PI * 2); x.fill(); }
}

export function createDirection() {
  const element = document.createElement('div');
  element.style.cssText = 'position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;';
  const pas = [];
  for (let i = 0; i < MAX; i++) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    c.style.cssText = 'position:absolute;left:-20px;top:-20px;width:40px;height:40px;display:none;filter:drop-shadow(0 0 4px rgba(255,60,40,0.8));';
    dessinerPas(c);
    element.append(c);
    pas.push(c);
  }
  return {
    element,
    maj(liste = [], portee = 35) {
      const tri = [...liste].sort((a, b) => a.distance - b.distance).slice(0, MAX);
      pas.forEach((c, i) => {
        const e = tri[i];
        if (!e) { if (c.style.display !== 'none') c.style.display = 'none'; return; }
        const x = Math.sin(e.angle) * RAYON, y = -Math.cos(e.angle) * RAYON;
        c.style.display = 'block';
        c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${e.angle.toFixed(3)}rad) scale(${(0.8 + 0.5 * (1 - Math.min(1, e.distance / portee))).toFixed(2)})`;
        c.style.opacity = String((0.3 + 0.7 * (1 - Math.min(1, e.distance / portee))).toFixed(2));
      });
    },
  };
}
