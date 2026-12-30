// Les réglages du jeu (Claude C) : la section « Réglages » de la page « Paramètres ».
// Chaque ligne ne parle qu'à l'interface de A / du noyau (voir CONTRACT.md) : game.player.setSensibilite / setChampVision / setVolume /
// setRadar et game.qualite.definir. Si une de ces fonctions n'existe pas (version plus ancienne du jeu), la ligne n'est tout simplement
// pas affichée : on ne montre jamais un réglage qui ne ferait rien. A mémorise lui-même les valeurs dans le navigateur.

const virgule = (x, decimales) => x.toFixed(decimales).replace('.', ',');
const nombre = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

// element : la fonction de menus.js (balise, classe, css, texte)
export function creerReglages(element, game) {
  const noeud = element('div', 'kw-reglages', '');
  const rafraichisseurs = [];
  const joueur = () => game?.player;
  const sait = (cible, nom) => typeof cible?.[nom] === 'function';

  // Un curseur : lire() donne la valeur actuelle, ecrire(x) l'applique et renvoie la valeur retenue
  function curseur({ id, nom, min, max, pas, decimales, unite = '', lire, ecrire, facteur = 1 }) {
    const ligne = element('div', 'kw-reglage', '');
    ligne.setAttribute('data-reglage', id);
    const champ = element('input', 'kw-curseur', '');
    champ.setAttribute('type', 'range'); champ.setAttribute('min', min); champ.setAttribute('max', max); champ.setAttribute('step', pas);
    champ.setAttribute('aria-label', nom);
    const valeur = element('span', 'kw-reglage-valeur', '');
    const montrer = (v) => { champ.value = String(v); valeur.textContent = `${virgule(v * facteur, decimales)}${unite}`; };
    champ.addEventListener('input', () => {
      const demande = Number(champ.value);
      if (!Number.isFinite(demande)) return;
      const retenu = nombre(ecrire(demande));
      montrer(retenu ?? demande);
    });
    ligne.append(element('label', 'kw-reglage-nom', '', nom), champ, valeur);
    noeud.append(ligne);
    rafraichisseurs.push(() => { const v = nombre(lire()); if (v !== null) montrer(v); });
    return ligne;
  }

  const j = joueur();
  if (sait(j, 'setSensibilite') && sait(j, 'getSensibilite')) {
    curseur({ id: 'sensibilite', nom: 'Sensibilité de la souris', min: 0.2, max: 3, pas: 0.05, decimales: 2, lire: () => joueur().getSensibilite(), ecrire: (x) => joueur().setSensibilite(x) });
  }
  if (sait(j, 'setChampVision') && sait(j, 'getChampVision')) {
    curseur({ id: 'champ-vision', nom: 'Champ de vision', min: 60, max: 110, pas: 1, decimales: 0, unite: '°', lire: () => joueur().getChampVision(), ecrire: (x) => joueur().setChampVision(x) });
  }
  if (sait(j, 'setVolume') && sait(j, 'getVolume')) {
    curseur({ id: 'volume', nom: 'Volume des sons', min: 0, max: 1, pas: 0.05, decimales: 0, unite: ' %', facteur: 100, lire: () => joueur().getVolume(), ecrire: (x) => joueur().setVolume(x) });
  }

  // Le radar : un interrupteur
  if (sait(j, 'setRadar') && sait(j, 'getRadar')) {
    const ligne = element('div', 'kw-reglage', '');
    ligne.setAttribute('data-reglage', 'radar');
    const bouton = element('button', 'kw-interrupteur', '');
    bouton.setAttribute('role', 'switch');
    bouton.setAttribute('aria-label', 'Radar');
    const montrer = (actif) => { bouton.setAttribute('aria-checked', actif ? 'true' : 'false'); bouton.textContent = actif ? 'Activé' : 'Désactivé'; };
    bouton.addEventListener('click', () => { joueur().setRadar(bouton.getAttribute('aria-checked') !== 'true'); montrer(Boolean(joueur().getRadar())); });
    ligne.append(element('span', 'kw-reglage-nom', '', 'Radar'), bouton);
    noeud.append(ligne);
    rafraichisseurs.push(() => montrer(Boolean(joueur().getRadar())));
  }

  // La qualité graphique : un bouton par niveau (Basse / Moyenne / Haute), comme la touche F9
  const q = game?.qualite;
  if (sait(q, 'definir') && Array.isArray(q.liste) && q.liste.length > 0) {
    const ligne = element('div', 'kw-reglage', '');
    ligne.setAttribute('data-reglage', 'qualite');
    const groupe = element('div', 'kw-segments', '');
    groupe.setAttribute('role', 'group');
    groupe.setAttribute('aria-label', 'Qualité graphique');
    const boutons = {};
    for (const niveau of q.liste) {
      const b = element('button', 'kw-segment', '', niveau.nom);
      b.addEventListener('click', () => { game.qualite.definir(niveau.id); montrer(); });
      boutons[niveau.id] = b;
      groupe.append(b);
    }
    const aide = element('p', 'kw-note kw-note-fixe', '');
    function montrer() {
      for (const [id, b] of Object.entries(boutons)) {
        const actif = id === game.qualite.niveau;
        b.setAttribute('aria-pressed', actif ? 'true' : 'false');
        b.className = actif ? 'kw-segment kw-segment-actif' : 'kw-segment';
      }
      aide.textContent = game.qualite.rechargementConseille ? 'Recharge la page pour lisser les bords.' : '';
    }
    ligne.append(element('span', 'kw-reglage-nom', '', 'Qualité graphique'), groupe);
    noeud.append(ligne, aide);
    rafraichisseurs.push(montrer);
  }

  if (noeud.children.length === 0) noeud.append(element('p', 'kw-note kw-note-fixe', '', 'Aucun réglage disponible pour le moment.'));

  // On relit les valeurs à chaque fois que la page s'ouvre (la touche F9, par exemple, change la qualité en jeu)
  return { noeud, rafraichir: () => rafraichisseurs.forEach((f) => f()), lignes: () => noeud.children.length };
}
