// Liste des éliminations (étape 76, Claude A) : à chaque bot éliminé, une ligne s'affiche en haut à gauche avec l'arme utilisée
// (et « Tête » si c'était un tir à la tête), puis s'efface au bout de 4 secondes. Un compteur total reste affiché.
//   const e = createEliminations(racine);  e.ajouter('Sniper', 'tete');  e.maj();  // maj() à chaque image
//   e.total()  -> nombre d'éliminations depuis le début (ou depuis remettre())
const DUREE = 4;        // secondes d'affichage d'une ligne
const FONDU = 0.6;      // dernières secondes : la ligne s'efface en douceur
const MAX_LIGNES = 5;

export function createEliminations(racine, maintenant = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000) {
  const boite = document.createElement('div');
  boite.style.cssText = 'position:absolute;left:16px;top:56px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;pointer-events:none;font-size:15px;';
  const compteur = document.createElement('div');
  compteur.style.cssText = 'font-size:13px;font-weight:bold;color:#cfd6de;text-shadow:0 1px 3px #000;display:none;margin-bottom:2px;';
  compteur.style.display = 'none'; // caché tant qu'il n'y a aucune élimination
  const lignes = document.createElement('div');
  lignes.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  boite.append(compteur, lignes);
  racine.append(boite);

  let nb = 0;
  const actives = []; // { element, debut }

  return {
    ajouter(cause = 'Tir', zone = 'torse') {
      nb++;
      compteur.textContent = `Éliminations : ${nb}`;
      compteur.style.display = 'block';
      const element = document.createElement('div');
      element.style.cssText = 'padding:3px 10px;background:rgba(0,0,0,0.55);border-left:3px solid ' + (zone === 'tete' ? '#ff3b30' : '#ffd34d') + ';border-radius:3px;color:#fff;text-shadow:0 1px 2px #000;';
      element.textContent = 'Bot éliminé · ' + cause + (zone === 'tete' ? ' · Tête' : '');
      lignes.append(element);
      actives.push({ element, debut: maintenant() });
      while (actives.length > MAX_LIGNES) { actives.shift().element.remove?.(); }
    },
    maj() {
      const t = maintenant();
      for (let i = actives.length - 1; i >= 0; i--) {
        const age = t - actives[i].debut;
        if (age >= DUREE) { actives[i].element.remove?.(); actives.splice(i, 1); }
        else actives[i].element.style.opacity = age > DUREE - FONDU ? String((DUREE - age) / FONDU) : '1';
      }
    },
    total: () => nb,
    remettre() {
      nb = 0; compteur.style.display = 'none';
      for (const a of actives) a.element.remove?.();
      actives.length = 0;
    },
    element: boite,
    _actives: actives,
  };
}
