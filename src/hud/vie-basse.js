// Bords rouges qui pulsent quand la vie est basse (étape 77, Claude A). Sous `seuil` points de vie : plus la vie est basse, plus c'est fort et rapide.
//   const v = createVieBasse(racine);  v.maj(vie, tempsEnSecondes);   // à chaque image (vie = 0 ou plus de 30 : invisible)
export function createVieBasse(racine, seuil = 30) {
  const element = document.createElement('div');
  element.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none;box-shadow:inset 0 0 160px 60px rgba(170,0,0,0.9);';
  racine.prepend(element);
  element.style.opacity = '0';
  let dernier = '0';
  return {
    element,
    maj(vie, t) {
      let o = 0;
      if (vie > 0 && vie <= seuil) {
        const gravite = 1 - vie / seuil;                      // 0 (à 30) -> 1 (presque mort)
        const vitesse = 2.2 + 3.2 * gravite;                  // battements par seconde x 2π
        const pouls = 0.5 + 0.5 * Math.sin(t * vitesse * Math.PI); // 0..1
        o = (0.25 + 0.55 * gravite) * (0.45 + 0.55 * pouls);
      }
      const s = o.toFixed(2);
      if (s !== dernier) { dernier = s; element.style.opacity = s; }
    },
  };
}
