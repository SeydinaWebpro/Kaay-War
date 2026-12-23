// Charte graphique de KAAY WAR (Claude C) : les couleurs, la typographie, les boutons et les panneaux des écrans.
// Les écrans de ce dossier (accueil, centre de bataille, pause, réglages, victoire, bandeau des vagues) utilisent tous
// les classes ci-dessous, pour avoir la même identité : mêmes couleurs, mêmes boutons, mêmes animations (rapides et discrètes).
// Sources : le guide d'interface KAAY WAR (palette de la page 2) et la maquette HTML/CSS préparée avec ChatGPT
// (barre du haut, grand titre, colonne de droite, centre de bataille). Aucune image n'est utilisée : le fond de l'accueil,
// c'est le jeu lui-même, vu derrière le menu.
//
// Pas de police à télécharger : on prend celles de l'ordinateur (Bahnschrift sur Windows 10, sinon Segoe UI, sinon Arial).

// La palette. Le rouge est réservé au danger : dégâts, élimination, défaite. Jamais de décoration.
export const COULEURS = {
  charbon: '#171C20', // arrière-plans et panneaux
  acier: '#303B40', // cartes, séparateurs, surfaces secondaires
  sable: '#B6A36A', // informations secondaires, sélection
  turquoise: '#35D6C8', // action principale et éléments actifs
  rouge: '#A52B2B', // danger, dégâts, élimination uniquement
};

// Des nuances des couleurs ci-dessus (survol, texte discret) : ce ne sont pas de nouvelles couleurs de la charte.
export const TEINTES = {
  acierClair: '#46545A', // bord des boutons, petits obstacles de la carte
  acierSurvol: '#3A474D', // bouton survolé
  turquoiseClair: '#5FE6DA', // bouton principal survolé
  discret: '#9BA9AA', // texte secondaire (légendes, pied de page)
};

export const CSS = `
:root {
  --kw-charbon: ${COULEURS.charbon};
  --kw-acier: ${COULEURS.acier};
  --kw-sable: ${COULEURS.sable};
  --kw-turquoise: ${COULEURS.turquoise};
  --kw-rouge: ${COULEURS.rouge};
  --kw-acier-clair: ${TEINTES.acierClair};
  --kw-discret: ${TEINTES.discret};
  --kw-texte: #E8EEF0;
  --kw-ligne: rgba(177, 205, 209, 0.22);
  --kw-police: Bahnschrift, "Segoe UI", "DejaVu Sans", Arial, sans-serif;
  --kw-police-titre: "Bahnschrift SemiBold Condensed", "Bahnschrift Condensed", "Arial Narrow", Bahnschrift, "Segoe UI", "DejaVu Sans", Arial, sans-serif;
}
.kw-ecran, .kw-ecran *, .kw-bandeau { box-sizing: border-box; }
.kw-ecran, .kw-bandeau {
  font-family: var(--kw-police);
  color: var(--kw-texte);
  user-select: none;
}
.kw-ecran { animation: kw-apparition 0.15s ease-out; }
@keyframes kw-apparition { from { opacity: 0; } to { opacity: 1; } }

/* Titres */
.kw-titre {
  margin: 0; font-family: var(--kw-police-titre); font-weight: 700; line-height: 1; text-transform: uppercase; letter-spacing: 0.08em;
  font-size: clamp(40px, 8vw, 84px);
}
.kw-sous-titre {
  margin-top: 14px; color: var(--kw-sable); text-transform: uppercase; letter-spacing: 0.22em;
  font-size: clamp(12px, 1.4vw, 16px);
}

/* Panneaux : surface sombre, liseré turquoise à gauche */
.kw-panneau {
  background: rgba(23, 28, 32, 0.9); border: 1px solid var(--kw-ligne); border-left: 3px solid var(--kw-turquoise);
  padding: 16px 20px; text-align: left;
}
.kw-panneau-titre {
  margin: 0 0 12px; padding-bottom: 8px; border-bottom: 1px solid var(--kw-ligne);
  color: var(--kw-sable); font-family: var(--kw-police-titre); font-size: 17px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em;
}

/* Boutons : normal, survol / sélection au clavier, appui, désactivé */
.kw-bouton {
  display: block; width: 100%; min-width: 240px; margin: 10px 0 0; padding: 14px 32px;
  font-family: var(--kw-police-titre); font-weight: 700; font-size: 20px; text-transform: uppercase; letter-spacing: 0.1em;
  color: var(--kw-texte); background: var(--kw-acier); border: 1px solid var(--kw-acier-clair); border-radius: 0; cursor: pointer;
  transition: background 0.12s, border-color 0.12s, transform 0.12s;
}
.kw-bouton:hover, .kw-bouton:focus-visible { background: ${TEINTES.acierSurvol}; border-color: var(--kw-turquoise); }
.kw-bouton:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }
.kw-bouton:active { transform: translateY(1px); }
.kw-bouton:disabled { opacity: 0.45; cursor: not-allowed; }
.kw-bouton-principal {
  padding: 16px 40px; font-size: 28px; color: var(--kw-charbon); background: var(--kw-turquoise); border-color: var(--kw-turquoise);
}
.kw-bouton-principal:hover, .kw-bouton-principal:focus-visible { background: ${TEINTES.turquoiseClair}; border-color: ${TEINTES.turquoiseClair}; }
.kw-jouer::before { content: "\\25B6\\FE0E"; margin-right: 14px; font-size: 0.8em; vertical-align: 0.05em; }

/* Rappel des touches : une pastille par touche, puis ce qu'elle fait */
.kw-touches { display: grid; grid-template-columns: auto 1fr; gap: 5px 14px; align-items: center; font-size: 15px; }
.kw-ligne { display: contents; }
.kw-touche {
  min-width: 108px; padding: 2px 10px; color: var(--kw-sable); font-weight: 700; text-align: center;
  background: var(--kw-charbon); border: 1px solid var(--kw-acier);
}

/* Réglages */
.kw-reglage { margin: 8px 0 4px; font-size: 18px; }
.kw-curseur { width: 100%; min-width: 280px; accent-color: var(--kw-turquoise); }

/* Un menu plus haut que l'écran se fait défiler (margin: auto centre sans jamais couper le haut) */
.kw-menu { display: flex; backdrop-filter: blur(3px); background: rgba(23, 28, 32, 0.74); }
.kw-menu > * { margin: auto; }
/* Accueil et centre de bataille : le jeu reste visible au milieu, le fond s'assombrit sur les côtés, là où est le texte */
.kw-menu-accueil, .kw-menu-bataille {
  background: linear-gradient(90deg, rgba(23, 28, 32, 0.86) 0%, rgba(23, 28, 32, 0.5) 50%, rgba(23, 28, 32, 0.9) 100%);
}
.kw-vue-centre { width: min(420px, calc(100% - 32px)); padding: 28px 32px; text-align: center; }
.kw-vue-centre .kw-titre { margin-bottom: 24px; font-size: clamp(36px, 6vw, 56px); }

/* Les deux grands écrans : une barre en haut, le contenu, un pied de page */
.kw-accueil, .kw-bataille {
  display: grid; grid-template-rows: auto 1fr auto; width: 100%; min-height: 100%; text-align: left;
}
.kw-barre {
  display: flex; align-items: center; gap: 34px; min-height: 76px; padding: 10px 3.2%;
  background: linear-gradient(180deg, rgba(23, 28, 32, 0.92), rgba(23, 28, 32, 0.4)); border-bottom: 1px solid var(--kw-ligne);
}
.kw-marque {
  display: flex; flex-direction: column; gap: 6px; flex: none; margin: 0; padding: 0; cursor: pointer;
  font: inherit; color: var(--kw-texte); text-align: left; background: none; border: 0;
}
.kw-marque:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 4px; }
.kw-marque-nom {
  display: flex; gap: 0.28em; font-family: var(--kw-police-titre); font-weight: 900; font-size: 34px; line-height: 0.9;
  letter-spacing: 0.06em; text-transform: uppercase; transform: skew(-8deg);
}
.kw-marque-accent { color: var(--kw-sable); }
.kw-marque-sous { font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--kw-discret); }
.kw-nav { display: flex; flex: 1; gap: 6px; }
.kw-nav-lien {
  padding: 12px 17px; font-family: var(--kw-police-titre); font-weight: 700; font-size: 16px; letter-spacing: 0.08em;
  text-transform: uppercase; white-space: nowrap; color: var(--kw-texte); cursor: pointer;
  background: none; border: 0; border-bottom: 2px solid transparent; border-radius: 0;
  transition: color 0.12s, border-color 0.12s, background 0.12s;
}
.kw-nav-lien:hover, .kw-nav-lien:focus-visible { color: var(--kw-turquoise); }
.kw-nav-lien:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: -2px; }
.kw-nav-lien[aria-current="page"] {
  color: var(--kw-turquoise); border-bottom-color: var(--kw-turquoise);
  background: linear-gradient(180deg, rgba(53, 214, 200, 0.13), transparent);
}

.kw-pied {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 16px; padding: 10px 3.2%;
  font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--kw-discret);
  background: rgba(23, 28, 32, 0.6); border-top: 1px solid var(--kw-ligne);
}
.kw-pied-lien {
  margin: 0; padding: 4px 0; font: inherit; letter-spacing: inherit; text-transform: inherit; color: var(--kw-texte);
  cursor: pointer; background: none; border: 0;
}
.kw-pied-lien:hover, .kw-pied-lien:focus-visible { color: var(--kw-turquoise); }
.kw-pied-lien:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }

/* Accueil : le grand titre à gauche, la colonne d'action à droite */
.kw-corps {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 400px); gap: 32px; align-items: center;
  padding: 24px 3.2% 28px;
}
.kw-hero { max-width: 660px; text-shadow: 0 3px 18px #000; }
.kw-kicker { font-size: 13px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--kw-discret); }
.kw-kicker::before { content: ""; display: inline-block; width: 28px; height: 1px; margin-right: 10px; vertical-align: middle; background: var(--kw-turquoise); }
.kw-h1 {
  margin: 16px 0 14px; font-family: var(--kw-police-titre); font-weight: 900; font-size: clamp(36px, 6vw, 88px);
  line-height: 0.95; letter-spacing: 0.02em; text-transform: uppercase;
}
.kw-h1 span, .kw-h1 em { display: block; }
.kw-h1 em { font-style: normal; color: var(--kw-sable); }
.kw-hero-texte { margin: 0; max-width: 420px; font-size: 18px; color: var(--kw-texte); }
.kw-chiffres { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.kw-chiffre { min-width: 110px; padding: 8px 16px; background: rgba(23, 28, 32, 0.78); border: 1px solid var(--kw-acier); text-shadow: none; }
.kw-chiffre b { display: block; font-family: var(--kw-police-titre); font-size: 32px; line-height: 1.1; color: var(--kw-sable); }
.kw-chiffre span { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--kw-discret); }
.kw-rail { display: flex; flex-direction: column; gap: 12px; }
.kw-rail .kw-bouton { margin: 0; min-width: 0; }
.kw-promo {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px 10px 16px;
  text-align: left; background: rgba(23, 28, 32, 0.9); border: 1px solid var(--kw-ligne); border-left: 3px solid var(--kw-turquoise);
}
.kw-promo:hover, .kw-promo:focus-visible { background: rgba(48, 59, 64, 0.95); }
.kw-promo-texte { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.kw-promo-texte b { font-family: var(--kw-police-titre); font-size: 20px; letter-spacing: 0.06em; color: var(--kw-turquoise); text-transform: uppercase; }
.kw-promo-texte small { font-size: 13px; letter-spacing: 0.04em; text-transform: none; font-weight: 400; color: var(--kw-texte); }
.kw-promo-toile { flex: none; width: 72px; height: 72px; border: 1px solid var(--kw-acier); }

/* Centre de bataille : le mode, la carte, les informations */
.kw-bataille-corps {
  display: grid; grid-template-columns: 230px minmax(0, 1fr) 300px; grid-template-rows: auto 1fr; gap: 20px 22px;
  padding: 22px 3.2% 26px;
}
.kw-bataille-titre { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; }
.kw-retour {
  margin: 0; padding: 0 10px 4px; font-family: var(--kw-police); font-size: 44px; line-height: 1; color: var(--kw-turquoise);
  cursor: pointer; background: none; border: 0;
}
.kw-retour:hover, .kw-retour:focus-visible { color: ${TEINTES.turquoiseClair}; }
.kw-retour:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }
.kw-bataille-titre small { display: block; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--kw-discret); }
.kw-bataille-titre h1 { margin: 0; font-family: var(--kw-police-titre); font-weight: 800; font-size: 32px; letter-spacing: 0.06em; text-transform: uppercase; }
.kw-modes { align-self: start; background: rgba(23, 28, 32, 0.85); border: 1px solid var(--kw-ligne); }
.kw-mode {
  padding: 16px 14px; font-family: var(--kw-police-titre); font-weight: 700; font-size: 16px; letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--kw-turquoise); background: linear-gradient(90deg, rgba(53, 214, 200, 0.25), transparent); box-shadow: inset 3px 0 var(--kw-turquoise);
}
.kw-mode::before { content: "\\25CE"; display: inline-block; width: 32px; }
.kw-section-titre { margin-bottom: 12px; font-family: var(--kw-police-titre); font-weight: 700; font-size: 17px; letter-spacing: 0.1em; text-transform: uppercase; }
.kw-section-titre small { display: block; margin-top: 2px; font-family: var(--kw-police); font-weight: 400; font-size: 11px; letter-spacing: 0.14em; color: var(--kw-discret); }
.kw-carte {
  display: grid; grid-template-columns: min(46vh, 52%) minmax(0, 1fr); width: 100%; max-width: 760px;
  background: var(--kw-charbon); border: 2px solid var(--kw-turquoise); box-shadow: 0 0 18px rgba(53, 214, 200, 0.18);
}
.kw-carte-toile { display: block; width: 100%; height: auto; aspect-ratio: 1 / 1; }
.kw-carte-info { align-self: center; padding: 12px 16px; border-left: 1px solid var(--kw-ligne); }
.kw-carte-info b { display: block; font-family: var(--kw-police-titre); font-size: 24px; letter-spacing: 0.06em; text-transform: uppercase; }
.kw-carte-info p { margin: 6px 0 0; font-size: 14px; color: var(--kw-texte); }
.kw-carte-info p:empty { display: none; }
.kw-legende { margin-top: 8px; font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--kw-discret); }
.kw-legende::before { content: ""; display: inline-block; width: 9px; height: 9px; margin-right: 8px; border-radius: 50%; background: var(--kw-turquoise); }
.kw-infos { align-self: start; }
.kw-infos h2 { margin: 0 0 6px; font-family: var(--kw-police-titre); font-size: 22px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--kw-turquoise); }
.kw-infos p { margin: 0 0 10px; font-size: 14px; line-height: 1.4; }
.kw-info-ligne { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--kw-ligne); font-size: 14px; }
.kw-info-ligne span { font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--kw-discret); }
.kw-info-ligne b { text-align: right; color: var(--kw-sable); }
.kw-infos .kw-bouton { margin-top: 16px; }

/* Écran de victoire */
.kw-victoire { background: radial-gradient(ellipse at center, rgba(23, 28, 32, 0.8) 0%, rgba(23, 28, 32, 0.95) 100%); }
.kw-victoire .kw-titre { color: var(--kw-turquoise); font-size: clamp(40px, 8vw, 72px); }
.kw-victoire-details { margin-top: 18px; color: var(--kw-sable); font-size: 20px; text-transform: uppercase; letter-spacing: 0.12em; }
.kw-victoire-score { margin-top: 16px; font-size: clamp(32px, 5vw, 48px); font-weight: 700; letter-spacing: 0.06em; }
.kw-victoire .kw-bouton { width: auto; margin: 28px 0 0; }
.kw-consigne { margin-top: 12px; color: var(--kw-sable); font-size: 16px; letter-spacing: 0.08em; }

/* Bandeau des vagues (haut de l'écran) : invisible tant qu'il n'a rien à dire */
.kw-bandeau:empty { display: none; }
.kw-bandeau {
  padding: 6px 18px; font-size: 17px; font-weight: 700; letter-spacing: 0.06em; white-space: nowrap;
  background: rgba(23, 28, 32, 0.78); border: 1px solid var(--kw-acier); border-bottom: 2px solid var(--kw-turquoise);
  text-shadow: 0 0 3px #000;
}
.kw-bandeau-victoire { color: var(--kw-turquoise); }
.kw-bandeau-alerte { border-bottom-color: var(--kw-rouge); }

@media (max-width: 1100px) {
  .kw-barre { gap: 16px; }
  .kw-nav-lien { padding: 10px 9px; font-size: 14px; }
  .kw-bataille-corps { grid-template-columns: 190px minmax(0, 1fr) 260px; gap: 16px; }
}
@media (max-width: 900px) {
  .kw-corps { grid-template-columns: 1fr; gap: 20px; }
  .kw-hero { max-width: none; }
  .kw-bataille-corps { grid-template-columns: 1fr; grid-template-rows: none; }
  .kw-carte { grid-template-columns: 1fr; width: min(100%, 60vh); max-width: none; }
  .kw-carte-info { border-left: 0; border-top: 1px solid var(--kw-ligne); }
}
@media (max-width: 700px) {
  .kw-barre { flex-wrap: wrap; gap: 6px 14px; padding: 10px 16px; }
  .kw-nav { order: 3; flex-basis: 100%; overflow-x: auto; }
  .kw-nav-lien { padding: 8px 10px; font-size: 13px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps, .kw-bataille-corps { padding-left: 16px; padding-right: 16px; }
  .kw-pied { padding-left: 16px; padding-right: 16px; }
  .kw-bandeau { font-size: 14px; padding: 4px 10px; }
}
@media (max-height: 700px) {
  .kw-barre { min-height: 60px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps { padding-top: 12px; padding-bottom: 14px; }
  .kw-h1 { margin: 10px 0 8px; font-size: clamp(32px, 5vw, 64px); }
  .kw-chiffres { margin-top: 14px; }
  .kw-touches { gap: 2px 12px; font-size: 13px; }
  .kw-touche { padding: 0 8px; }
  .kw-panneau { padding: 10px 16px; }
  .kw-panneau-titre { margin-bottom: 6px; padding-bottom: 6px; }
  .kw-rail { gap: 8px; }
  .kw-promo { padding: 6px 10px 6px 14px; }
  .kw-promo-toile { width: 54px; height: 54px; }
  .kw-bouton-principal { padding: 10px 28px; font-size: 22px; }
  .kw-bataille-corps { padding-top: 12px; padding-bottom: 14px; row-gap: 10px; }
  .kw-mode { padding: 12px 14px; }
}
@media (max-height: 560px) {
  .kw-vue-centre { padding: 16px 24px; }
  .kw-titre { font-size: 40px; }
  .kw-touches { font-size: 13px; gap: 2px 10px; }
  .kw-bouton { padding: 8px 24px; }
  .kw-bouton-principal { padding: 10px 28px; font-size: 22px; }
  .kw-chiffre b { font-size: 24px; }
  .kw-hero-texte { font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .kw-ecran { animation: none; }
  .kw-bouton, .kw-nav-lien { transition: none; }
}
`;

let injectee = false;

// Ajoute la feuille de style à la page (une seule fois, même si plusieurs écrans la demandent).
export function injecterStyles() {
  if (injectee) return;
  injectee = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  (document.head ?? document.body).append(style);
}
