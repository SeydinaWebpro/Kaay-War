// Barre de score du mode Classique (Claude C) : en haut au centre, le score en manches, et 5 petites barres par équipe, en ligne
// (à gauche ton équipe, à droite les ennemis). Comme dans Free Fire :
//   barre pleine (proportionnelle à la vie) = debout · carré vide = à terre, en attente d'être réanimé · barre disparue = mort.
// C'est un simple élément HTML posé par-dessus le jeu, comme le bandeau des vagues (waveBanner.js) : il ne gêne ni le viseur (centre),
// ni la vie (bas gauche), ni les munitions (bas droite).

import { injecterStyles } from './style.js';

const NOMBRE_BARRES = 5;

const minutes = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Le petit texte sous le score : la manche et le temps, ou le compte à rebours, ou le résultat de la manche.
export function texteInfo(etat) {
  if (etat.phase === 'preparation') return `Manche ${etat.manche} · ${etat.secondes}`;
  if (etat.phase === 'en_cours') return `Manche ${etat.manche} · ${minutes(etat.tempsRestant)}`;
  return etat.message || `Manche ${etat.manche}`;
}

// La classe d'une barre selon l'état du combattant
export function classeBarre(membre) {
  if (membre.etat === 'mort') return 'kw-score-barre kw-score-mort';
  if (membre.etat === 'aterre') return 'kw-score-barre kw-score-aterre';
  return 'kw-score-barre kw-score-debout';
}

// etat = { type: 'classique', manche, phase, scoreEquipe, scoreAdverse, equipes: [[{ etat, vie }]×5, [...]×5], message, secondes, tempsRestant }
//        (voir getState() dans modes/classique.js)
export function createScoreHud() {
  injecterStyles(); // l'apparence est dans style.js
  const element = (tag, classe, css = '', texte) => {
    const e = document.createElement(tag);
    e.className = classe;
    e.style.cssText = css;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  const racine = element('div', 'kw-score', 'position:fixed;top:14px;left:50%;transform:translateX(-50%);pointer-events:none;display:none;');
  racine.setAttribute('aria-live', 'polite');
  const groupes = [];
  const barres = [[], []];
  for (let camp = 0; camp < 2; camp += 1) {
    const g = element('div', `kw-score-equipe kw-score-equipe-${camp === 0 ? 'amie' : 'ennemie'}`);
    g.setAttribute('role', 'img');
    for (let i = 0; i < NOMBRE_BARRES; i += 1) {
      const b = element('span', 'kw-score-barre kw-score-debout');
      const remplissage = element('i', 'kw-score-vie');
      b.append(remplissage);
      barres[camp].push({ b, remplissage });
      g.append(b);
    }
    groupes.push(g);
  }
  const nombres = element('div', 'kw-score-nombres');
  const gauche = element('span', 'kw-score-nb kw-score-nb-amie', '', '0');
  const tiret = element('span', 'kw-score-tiret', '', '–');
  const droite = element('span', 'kw-score-nb kw-score-nb-ennemie', '', '0');
  nombres.append(gauche, tiret, droite);
  const info = element('div', 'kw-score-info');
  const centre = element('div', 'kw-score-centre');
  centre.append(nombres, info);
  racine.append(groupes[0], centre, groupes[1]);
  document.body.append(racine);

  let cle = null; // on ne touche à la page que si quelque chose a changé
  let visible = false;

  return {
    // Montre ou cache la barre (elle n'existe qu'en mode Classique).
    visible(v) {
      if (v === visible) return;
      visible = v;
      racine.style.display = v ? 'flex' : 'none';
    },
    update(etat) {
      if (!etat?.equipes) return;
      const vies = etat.equipes.map((eq) => eq.map((m) => `${m.etat}${Math.round(m.vie * 100)}`).join(',')).join('|');
      const nouvelle = `${etat.scoreEquipe}-${etat.scoreAdverse}|${texteInfo(etat)}|${vies}`;
      if (nouvelle === cle) return;
      cle = nouvelle;
      gauche.textContent = String(etat.scoreEquipe);
      droite.textContent = String(etat.scoreAdverse);
      info.textContent = texteInfo(etat);
      for (let camp = 0; camp < 2; camp += 1) {
        let debout = 0;
        for (let i = 0; i < NOMBRE_BARRES; i += 1) {
          const m = etat.equipes[camp][i] ?? { etat: 'mort', vie: 0 };
          const { b, remplissage } = barres[camp][i];
          b.className = classeBarre(m);
          remplissage.style.width = `${Math.round(Math.max(0, Math.min(1, m.vie)) * 100)}%`;
          if (m.etat === 'debout') debout += 1;
        }
        groupes[camp].setAttribute('aria-label', `${camp === 0 ? 'Ton équipe' : 'Équipe adverse'} : ${debout} debout sur ${NOMBRE_BARRES}`);
      }
    },
  };
}
