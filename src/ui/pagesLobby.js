// Les pages « Armurerie », « Armoire » et « Héros » du lobby (Claude C).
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
function panneau(element, kicker, titre) {
  const p = element('div', 'kw-verre', '');
  p.append(element('div', 'kw-kicker', '', kicker), element('h1', 'kw-verre-titre', '', titre));
  return p;
}

export function creerArmurerie(element, armes, depart) {
  const p = panneau(element, 'Tout ce que tu peux porter', 'Armurerie');
  const liste = element('div', 'kw-armes', '');
  for (const f of fichesArmes(armes, depart)) {
    const carte = element('div', 'kw-arme', '');
    carte.setAttribute('data-arme', f.nom);
    const tete = element('div', 'kw-arme-tete', '');
    tete.append(element('span', 'kw-arme-nom', '', f.nom), element('span', 'kw-arme-etiquette', '', f.depart ? 'Au départ' : 'À ramasser'));
    carte.append(tete);
    const stat = (nom, barre, texte) => {
      const l = element('div', 'kw-stat', '');
      const piste = element('span', 'kw-stat-piste', '');
      const rempli = element('span', 'kw-stat-rempli', `width:${Math.round(barre * 100)}%;`);
      piste.append(rempli);
      l.append(element('span', 'kw-stat-nom', '', nom), piste, element('span', 'kw-stat-valeur', '', texte));
      return l;
    };
    carte.append(
      stat('Dégâts', f.barres.degats, f.degats === null ? '—' : String(Math.round(f.degats))),
      stat('Cadence', f.barres.cadence, f.cadence === null ? '—' : `${un(f.cadence)}/s`),
      stat('Chargeur', f.barres.chargeur, f.chargeur === null ? '—' : String(f.chargeur)),
    );
    const pied = [f.automatique ? 'Rafale' : 'Coup par coup'];
    if (f.recharge !== null) pied.push(`recharge ${un(f.recharge)} s`);
    if (f.tirsPourTuer !== null) pied.push(`${f.tirsPourTuer} ${f.tirsPourTuer > 1 ? 'tirs' : 'tir'} pour un bot`);
    carte.append(element('div', 'kw-arme-pied', '', pied.join(' · ')));
    liste.append(carte);
  }
  p.append(liste);
  return p;
}

// Armoire et Héros : une carte par choix possible ; celui qui est porté a l'étiquette « Équipé ».
function creerChoix(element, kicker, titre, choix, note) {
  const p = panneau(element, kicker, titre);
  const liste = element('div', 'kw-choix', '');
  choix.forEach((c, i) => {
    const carte = element('div', 'kw-choix-carte', '');
    carte.setAttribute('data-choix', c.id);
    carte.append(element('span', 'kw-arme-nom', '', c.nom));
    if (i === 0) carte.append(element('span', 'kw-arme-etiquette kw-equipe', '', 'Équipé'));
    liste.append(carte);
  });
  p.append(liste, element('p', 'kw-note kw-note-fixe', '', note));
  return p;
}

export const creerArmoire = (element) =>
  creerChoix(element, 'Ton apparence', 'Armoire', TENUES, 'Une seule tenue pour le moment. Les nouvelles tenues s’ajouteront ici dès qu’elles seront prêtes.');
export const creerHeros = (element) =>
  creerChoix(element, 'Qui joues-tu ?', 'Héros', HEROS, 'Un seul héros pour le moment. Les autres s’ajouteront ici dès qu’ils seront prêts.');
