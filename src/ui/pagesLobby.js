// Le contenu des pages « Armurerie », « Armoire » et « Héros » (Claude C) : chacune est une PAGE PLEINE, sans logo ni barre (voir menus.js).
// Rien n'est inventé ici : l'Armurerie lit la vraie liste des armes de A (src/weapons/definitions.js) et calcule les chiffres à partir
// des vraies valeurs ; l'Armoire et les Héros montrent ce qui existe vraiment (une seule tenue, un seul héros pour l'instant).
// Quand B livrera d'autres personnages ou tenues, il suffira de les ajouter aux listes HEROS / TENUES ci-dessous.

export const HEROS = [{ id: 'base', nom: 'Héros de base' }];
export const TENUES = [{ id: 'base', nom: 'Tenue de base' }];
export const PV_BOT = 100; // la vie d'un bot (voir les commentaires de definitions.js)

const nombre = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const un = (x) => String(Math.round(x * 10) / 10).replace('.', ','); // 5.5 -> « 5,5 »

// Pour chaque arme : ses chiffres utiles et la longueur (0 à 1) des barres, par rapport à la meilleure arme de la liste.
export function fichesArmes(armes, depart = []) {
  const brutes = armes.map((a) => {
    const plombs = nombre(a.plombs) > 0 ? a.plombs : 1;
    const degats = nombre(a.degats) !== null ? a.degats * plombs : null; // dégâts d'un tir (tous les plombs)
    const cadence = nombre(a.delai) > 0 ? 1 / a.delai : null; // tirs par seconde
    return {
      nom: String(a.nom ?? '?'),
      depart: depart.includes(a),
      automatique: Boolean(a.automatique),
      degats,
      cadence,
      chargeur: nombre(a.tailleChargeur),
      recharge: nombre(a.dureeRecharge),
      tirsPourTuer: degats > 0 ? Math.ceil(PV_BOT / degats) : null,
    };
  });
  const max = (cle) => Math.max(0, ...brutes.map((f) => f[cle] ?? 0));
  const [mDegats, mCadence, mChargeur] = [max('degats'), max('cadence'), max('chargeur')];
  const part = (v, m) => (v === null || m <= 0 ? 0 : Math.min(1, Math.max(0.04, v / m)));
  return brutes.map((f) => ({ ...f, barres: { degats: part(f.degats, mDegats), cadence: part(f.cadence, mCadence), chargeur: part(f.chargeur, mChargeur) } }));
}

// element : la fonction de menus.js (balise, classe, css, texte)
// Armurerie : à gauche la liste des armes (un bouton par arme, avec sa vignette), à droite l'arme choisie en 3D (on la fait tourner) et ses chiffres.
// `apercu` (apercuArme.js) est facultatif : sans lui (pas de 3D), la page reste en texte. Renvoie { noeud, activer, desactiver }.
// `accueil` (facultatif, étape 25) : le bouton « Afficher à l'accueil » ; { armeId() : l'identifiant du modèle affiché à l'accueil,
// definir(arme) : promesse qui change l'arme du personnage de l'accueil et répond 'modele' | 'simple' | 'inchangee' }. Absent : pas de bouton.
export function creerArmurerie(element, armes, depart, apercu = null, accueil = null) {
  const racine = element('div', 'kw-armurerie', '');
  const fiches = fichesArmes(armes, depart);
  const liste = element('div', 'kw-armes-liste', '');
  liste.setAttribute('role', 'group');
  liste.setAttribute('aria-label', 'Armes');
  const detail = element('div', 'kw-arme-detail', '');
  detail.setAttribute('aria-live', 'polite');
  const nomGrand = element('h2', 'kw-arme-grand', '');
  const etiquette = element('span', 'kw-arme-etiquette', '');
  const stats = {};
  const bloc = element('div', 'kw-stats', '');
  for (const [cle, nom] of [['degats', 'Dégâts'], ['cadence', 'Cadence'], ['chargeur', 'Chargeur']]) {
    const l = element('div', 'kw-stat', '');
    const piste = element('span', 'kw-stat-piste', '');
    const rempli = element('span', 'kw-stat-rempli', '');
    piste.append(rempli);
    const valeur = element('span', 'kw-stat-valeur', '');
    l.append(element('span', 'kw-stat-nom', '', nom), piste, valeur);
    stats[cle] = { rempli, valeur };
    bloc.append(l);
  }
  const pied = element('div', 'kw-arme-pied', '');
  let scene = null;
  if (apercu) {
    scene = element('div', 'kw-arme-scene', '');
    scene.setAttribute('tabindex', '0');
    scene.setAttribute('role', 'img');
    scene.setAttribute('aria-label', 'Aperçu en 3D de l’arme : glisse avec la souris ou le doigt, ou utilise les flèches gauche et droite, pour la faire tourner');
    scene.append(element('span', 'kw-arme-aide', '', '↔ Glisse pour tourner'));
    apercu.monter(scene);
  }
  // Le bouton « Afficher à l'accueil » : l'arme choisie est tenue par le personnage de l'accueil (et retenue pour la prochaine fois)
  const actions = element('div', 'kw-arme-actions', '');
  const choisir = element('button', 'kw-bouton kw-arme-accueil', '');
  choisir.setAttribute('type', 'button');
  const noteAccueil = element('p', 'kw-note kw-arme-accueil-note', '');
  actions.append(choisir, noteAccueil);
  detail.append(...(scene ? [scene] : []), etiquette, nomGrand, bloc, pied, ...(accueil ? [actions] : []));
  let courant = 0;
  let enCours = false; // un changement d'arme est en train de se faire (le bouton attend)
  let retour = { i: -1, texte: '' }; // le dernier message utile, pour l'arme à laquelle il se rapporte
  function majAccueil() {
    if (!accueil) return;
    const def = armes[courant];
    const possible = Boolean(def?.modeleId);
    actions.style.display = possible ? '' : 'none';
    const choisie = possible && accueil.armeId() === def.modeleId;
    choisir.className = choisie ? 'kw-bouton kw-arme-accueil kw-arme-accueil-actif' : 'kw-bouton kw-arme-accueil';
    choisir.setAttribute('aria-pressed', choisie ? 'true' : 'false');
    choisir.textContent = enCours ? 'Chargement…' : choisie ? '✓ Affichée à l’accueil' : 'Afficher à l’accueil';
    if (enCours) choisir.setAttribute('disabled', ''); else choisir.removeAttribute('disabled');
    const info = retour.i === courant ? retour.texte : '';
    noteAccueil.textContent = info || (choisie ? 'Retourne à l’accueil (← Retour) pour voir ton personnage la tenir.' : '');
  }
  choisir.addEventListener('click', async () => {
    const i = courant;
    const def = armes[i];
    if (!accueil || enCours || !def?.modeleId || accueil.armeId() === def.modeleId) return;
    enCours = true;
    majAccueil();
    let resultat = 'erreur';
    try { resultat = await accueil.definir(def); } catch { /* on le dit juste en dessous */ }
    enCours = false;
    const textes = {
      simple: 'Le modèle 3D de cette arme n’est pas disponible ici : un fusil simple est affiché à l’accueil à la place.',
      erreur: 'Impossible de changer l’arme pour le moment.',
    };
    retour = { i, texte: textes[resultat] ?? '' };
    majAccueil();
  });

  const boutons = [];
  const vignettes = [];
  let vignettesDemandees = false;
  function montrer(i) {
    const f = fiches[i];
    boutons.forEach((b, k) => { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); b.className = k === i ? 'kw-arme-bouton kw-arme-actif' : 'kw-arme-bouton'; });
    nomGrand.textContent = f.nom;
    etiquette.textContent = f.depart ? 'Au départ' : 'À ramasser';
    const texte = { degats: f.degats === null ? '—' : String(Math.round(f.degats)), cadence: f.cadence === null ? '—' : `${un(f.cadence)}/s`, chargeur: f.chargeur === null ? '—' : String(f.chargeur) };
    for (const cle of Object.keys(stats)) { stats[cle].valeur.textContent = texte[cle]; stats[cle].rempli.style.width = `${Math.round(f.barres[cle] * 100)}%`; }
    const lignes = [f.automatique ? 'Rafale' : 'Coup par coup'];
    if (f.recharge !== null) lignes.push(`recharge ${un(f.recharge)} s`);
    if (f.tirsPourTuer !== null) lignes.push(`${f.tirsPourTuer} ${f.tirsPourTuer > 1 ? 'tirs' : 'tir'} pour un bot`);
    pied.textContent = lignes.join(' · ');
    detail.setAttribute('data-arme', f.nom);
    apercu?.afficher(armes[i]);
    courant = i;
    majAccueil();
  }
  fiches.forEach((f, i) => {
    const b = element('button', 'kw-arme-bouton', '');
    b.setAttribute('data-arme', f.nom);
    if (apercu) {
      const img = element('img', 'kw-arme-vignette', '');
      img.setAttribute('alt', '');
      img.setAttribute('hidden', '');
      vignettes[i] = img;
      b.append(img);
    }
    b.append(element('span', 'kw-arme-nom', '', f.nom), element('span', 'kw-arme-etiquette', '', f.depart ? 'Au départ' : 'À ramasser'));
    b.addEventListener('click', () => montrer(i));
    boutons.push(b);
    liste.append(b);
  });
  racine.append(liste, detail);
  if (fiches.length > 0) montrer(0);
  return {
    noeud: racine,
    // À l'ouverture de la page : on lance l'aperçu 3D, et (une seule fois) les vignettes
    activer() {
      if (!apercu) return;
      apercu.activer();
      if (vignettesDemandees) return;
      vignettesDemandees = true;
      apercu.vignettes(armes, (i, url) => { if (vignettes[i] && url) { vignettes[i].setAttribute('src', url); vignettes[i].removeAttribute('hidden'); } });
    },
    desactiver() { apercu?.desactiver(); },
  };
}

// Armoire et Héros : une grande carte par choix possible ; celui qui est porté a l'étiquette « Équipé ».
function creerChoix(element, choix, note) {
  const racine = element('div', 'kw-choix-page', '');
  const liste = element('div', 'kw-choix', '');
  choix.forEach((c, i) => {
    const carte = element('div', 'kw-choix-carte', '');
    carte.setAttribute('data-choix', c.id);
    carte.append(element('span', 'kw-arme-nom', '', c.nom));
    if (i === 0) carte.append(element('span', 'kw-arme-etiquette kw-equipe', '', 'Équipé'));
    liste.append(carte);
  });
  racine.append(liste, element('p', 'kw-note kw-note-fixe', '', note));
  return racine;
}

export const creerArmoire = (element) =>
  creerChoix(element, TENUES, 'Une seule tenue pour le moment. Les nouvelles tenues s’ajouteront ici dès qu’elles seront prêtes.');
export const creerHeros = (element) =>
  creerChoix(element, HEROS, 'Un seul héros pour le moment. Les autres s’ajouteront ici dès qu’ils seront prêts.');
