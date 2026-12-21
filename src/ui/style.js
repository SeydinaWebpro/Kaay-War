// Charte graphique de KAAY WAR (Claude C) : les couleurs, la typographie, les boutons et les panneaux des écrans.
// Les écrans de ce dossier (accueil, pause, réglages, victoire, bandeau des vagues) utilisent tous les classes ci-dessous,
// pour avoir la même identité : mêmes couleurs, mêmes boutons, mêmes animations (rapides et discrètes).
// Source : le guide d'interface KAAY WAR (palette de la page 2).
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

export const CSS = `
:root {
  --kw-charbon: ${COULEURS.charbon};
  --kw-acier: ${COULEURS.acier};
  --kw-sable: ${COULEURS.sable};
  --kw-turquoise: ${COULEURS.turquoise};
  --kw-rouge: ${COULEURS.rouge};
  --kw-texte: #E8EEF0;
}
.kw-ecran, .kw-ecran *, .kw-bandeau { box-sizing: border-box; }
.kw-ecran, .kw-bandeau {
  font-family: Bahnschrift, "Segoe UI", "DejaVu Sans", Arial, sans-serif;
  color: var(--kw-texte);
  user-select: none;
}
.kw-ecran { animation: kw-apparition 0.15s ease-out; }
@keyframes kw-apparition { from { opacity: 0; } to { opacity: 1; } }

/* Titres */
.kw-titre {
  margin: 0; font-weight: 700; line-height: 1; text-transform: uppercase; letter-spacing: 0.14em;
  font-size: clamp(40px, 8vw, 84px);
}
.kw-titre-accent { color: var(--kw-turquoise); }
.kw-sous-titre {
  margin-top: 14px; color: var(--kw-sable); text-transform: uppercase; letter-spacing: 0.22em;
  font-size: clamp(12px, 1.4vw, 16px);
}

/* Panneaux : surface sombre, liseré turquoise à gauche */
.kw-panneau {
  background: rgba(23, 28, 32, 0.92); border: 1px solid var(--kw-acier); border-left: 3px solid var(--kw-turquoise);
  padding: 20px 24px; text-align: left;
}
.kw-panneau-titre {
  margin: 0 0 14px; color: var(--kw-sable); font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.2em;
}

/* Boutons : normal, survol / sélection au clavier, appui, désactivé */
.kw-bouton {
  display: block; width: 100%; min-width: 240px; margin: 10px 0 0; padding: 14px 32px;
  font: inherit; font-weight: 700; font-size: 18px; text-transform: uppercase; letter-spacing: 0.12em;
  color: var(--kw-texte); background: var(--kw-acier); border: 1px solid #46545A; border-radius: 0; cursor: pointer;
  transition: background 0.12s, border-color 0.12s, transform 0.12s;
}
.kw-bouton:hover, .kw-bouton:focus-visible { background: #3A474D; border-color: var(--kw-turquoise); }
.kw-bouton:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }
.kw-bouton:active { transform: translateY(1px); }
.kw-bouton:disabled { opacity: 0.45; cursor: not-allowed; }
.kw-bouton-principal {
  padding: 20px 48px; font-size: 26px; color: var(--kw-charbon); background: var(--kw-turquoise); border-color: var(--kw-turquoise);
}
.kw-bouton-principal:hover, .kw-bouton-principal:focus-visible { background: #5FE6DA; border-color: #5FE6DA; }

/* Rappel des touches : une pastille par touche, puis ce qu'elle fait */
.kw-touches { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; align-items: center; font-size: 16px; }
.kw-ligne { display: contents; }
.kw-touche {
  min-width: 120px; padding: 3px 10px; color: var(--kw-sable); font-weight: 700; text-align: center;
  background: var(--kw-charbon); border: 1px solid var(--kw-acier);
}

/* Réglages */
.kw-reglage { margin: 8px 0 4px; font-size: 18px; }
.kw-curseur { width: 100%; min-width: 280px; accent-color: var(--kw-turquoise); }

/* Un menu plus haut que l'écran se fait défiler (margin: auto centre sans jamais couper le haut) */
.kw-menu > * { margin: auto; }

/* Menus : le fond laisse voir le jeu à gauche et s'assombrit vers la droite, là où sont les commandes */
.kw-menu {
  background: linear-gradient(90deg, rgba(23, 28, 32, 0.4) 0%, rgba(23, 28, 32, 0.78) 45%, rgba(23, 28, 32, 0.95) 100%);
}
.kw-accueil {
  display: grid; grid-template-columns: 1fr minmax(320px, 460px); gap: 32px; align-items: center;
  width: 100%; max-width: 1400px; min-height: 100%; padding: clamp(16px, 4vw, 56px); text-align: left;
}
.kw-accueil .kw-titre { font-size: clamp(28px, 4.6vw, 84px); white-space: nowrap; }
.kw-colonne-droite { display: flex; flex-direction: column; gap: 4px; }
.kw-vue-centre { width: min(420px, calc(100% - 32px)); padding: 28px 32px; text-align: center; }
.kw-vue-centre .kw-titre { margin-bottom: 24px; font-size: clamp(36px, 6vw, 56px); }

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

@media (max-width: 700px) {
  .kw-accueil { grid-template-columns: 1fr; gap: 16px; }
  .kw-accueil .kw-titre { font-size: clamp(36px, 11vw, 56px); }
  .kw-bandeau { font-size: 14px; padding: 4px 10px; }
}
@media (max-height: 700px) {
  .kw-accueil { padding-top: 16px; padding-bottom: 16px; }
  .kw-touches { gap: 4px 14px; font-size: 15px; }
  .kw-panneau { padding: 14px 20px; }
  .kw-bouton-principal { padding: 16px 40px; }
}
@media (max-height: 560px) {
  .kw-accueil { padding: 12px 24px; }
  .kw-vue-centre { padding: 16px 24px; }
  .kw-titre { font-size: 40px; }
  .kw-touches { font-size: 14px; gap: 3px 12px; }
  .kw-panneau { padding: 12px 16px; }
  .kw-bouton { padding: 10px 24px; }
  .kw-bouton-principal { padding: 14px 32px; font-size: 22px; }
}
@media (prefers-reduced-motion: reduce) {
  .kw-ecran { animation: none; }
  .kw-bouton { transition: none; }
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
