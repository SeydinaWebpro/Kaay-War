// Charte graphique de KAAY WAR (Claude C) : les couleurs, la typographie, les boutons et les panneaux des écrans.
// Les écrans de ce dossier (accueil, pause, réglages, victoire, bandeau des vagues) utilisent tous les classes ci-dessous,
// pour avoir la même identité : mêmes couleurs, mêmes boutons, mêmes animations (rapides et discrètes).
//
// Le style : peu de bordures. Les panneaux sont des surfaces de verre sombre aux coins arrondis, qui se détachent du décor par
// leur dégradé et leur ombre, jamais par un trait. Les séparations sont des dégradés qui s'effacent, et tout apparaît en fondu.
// Sources : le guide d'interface KAAY WAR (palette de la page 2, schéma de l'écran d'accueil de la page 5).
// Aucune image n'est utilisée : les fonds sont des dégradés CSS (et, sur l'accueil, le décor 3D de lobby3d.js).
//
// Pas de police à télécharger : on prend celles de l'ordinateur (Bahnschrift sur Windows 10, sinon Segoe UI, sinon Arial).

// La palette. Le rouge est réservé au danger : dégâts, élimination, défaite. Jamais de décoration.
export const COULEURS = {
  charbon: '#171C20', // arrière-plans et panneaux
  acier: '#303B40', // cartes, surfaces secondaires
  sable: '#B6A36A', // informations secondaires, sélection
  turquoise: '#35D6C8', // action principale et éléments actifs
  rouge: '#A52B2B', // danger, dégâts, élimination uniquement
};

// Des nuances des couleurs ci-dessus (survol, texte discret) : ce ne sont pas de nouvelles couleurs de la charte.
export const TEINTES = {
  acierClair: '#46545A', // boutons au repos, petits obstacles de la carte
  turquoiseClair: '#5FE6DA', // bouton principal survolé
  turquoiseFonce: '#26B3A7', // fin du dégradé du bouton principal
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
  --kw-police: Bahnschrift, "Segoe UI", "DejaVu Sans", Arial, sans-serif;
  --kw-police-titre: "Bahnschrift SemiBold Condensed", "Bahnschrift Condensed", "Arial Narrow", Bahnschrift, "Segoe UI", "DejaVu Sans", Arial, sans-serif;
  --kw-verre: linear-gradient(135deg, rgba(60, 74, 80, 0.62), rgba(23, 28, 32, 0.46));
  --kw-ombre: 0 14px 44px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
.kw-ecran, .kw-ecran *, .kw-bandeau { box-sizing: border-box; }
.kw-ecran, .kw-bandeau { font-family: var(--kw-police); color: var(--kw-texte); user-select: none; }
.kw-ecran { animation: kw-apparition 0.2s ease-out; }
@keyframes kw-apparition { from { opacity: 0; } to { opacity: 1; } }
@keyframes kw-entree { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
@keyframes kw-monte { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

/* Titres */
.kw-titre {
  margin: 0; font-family: var(--kw-police-titre); font-weight: 700; line-height: 1; text-transform: uppercase; letter-spacing: 0.1em;
  font-size: clamp(36px, 7vw, 72px);
}
.kw-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.26em; text-transform: uppercase; color: var(--kw-sable); }

/* Verre : un panneau sans bordure, un dégradé sombre translucide, une ombre douce et un léger flou du décor derrière */
.kw-verre {
  padding: 18px 22px; text-align: left; border-radius: 18px; border: 0;
  background: var(--kw-verre); box-shadow: var(--kw-ombre); backdrop-filter: blur(12px) saturate(1.15);
}
.kw-verre-titre {
  margin: 4px 0 0; font-family: var(--kw-police-titre); font-weight: 800; font-size: 28px; letter-spacing: 0.05em; text-transform: uppercase; line-height: 1.05;
}
.kw-verre p { margin: 8px 0 0; font-size: 14px; line-height: 1.45; color: #CFD9DB; }
.kw-verre p:empty { display: none; }

/* Boutons : au repos un dégradé d'acier, au survol et au clavier une teinte turquoise (pas de trait) */
.kw-bouton {
  display: block; width: 100%; min-width: 240px; margin: 10px 0 0; padding: 15px 32px; border: 0; border-radius: 14px; cursor: pointer;
  font-family: var(--kw-police-titre); font-weight: 700; font-size: 20px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--kw-texte);
  background: linear-gradient(135deg, rgba(86, 104, 111, 0.7), rgba(48, 59, 64, 0.55));
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.07);
  transition: background 0.15s, color 0.15s, transform 0.15s, box-shadow 0.15s;
}
.kw-bouton:hover, .kw-bouton:focus-visible {
  color: #fff; background: linear-gradient(135deg, rgba(53, 214, 200, 0.42), rgba(48, 59, 64, 0.6));
  box-shadow: 0 8px 26px rgba(53, 214, 200, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}
.kw-bouton:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 3px; }
.kw-bouton:active { transform: translateY(1px) scale(0.99); }
.kw-bouton:disabled { opacity: 0.45; cursor: not-allowed; }
.kw-bouton-principal {
  padding: 17px 44px; font-size: 26px; color: var(--kw-charbon);
  background: linear-gradient(100deg, ${TEINTES.turquoiseClair} 0%, var(--kw-turquoise) 48%, ${TEINTES.turquoiseFonce} 100%);
  box-shadow: 0 10px 34px rgba(53, 214, 200, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.45);
}
.kw-bouton-principal:hover, .kw-bouton-principal:focus-visible {
  color: var(--kw-charbon); background: linear-gradient(100deg, #8DF1E8 0%, ${TEINTES.turquoiseClair} 50%, var(--kw-turquoise) 100%);
  box-shadow: 0 12px 44px rgba(53, 214, 200, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.55);
}
.kw-bouton-principal:focus-visible { outline-color: transparent; } /* le bouton principal montre son focus par un éclat plus fort, pas par un trait */
.kw-jouer::before { content: "\\25B6\\FE0E"; margin-right: 14px; font-size: 0.7em; vertical-align: 0.08em; }

/* Réglages et commandes */
.kw-reglage { margin: 12px 0 6px; font-size: 17px; }
.kw-curseur { width: 100%; min-width: 220px; accent-color: var(--kw-turquoise); }
.kw-touches { display: grid; grid-template-columns: auto 1fr; gap: 7px 16px; align-items: center; margin-top: 12px; font-size: 15px; }
.kw-ligne { display: contents; }
.kw-touche {
  min-width: 104px; padding: 3px 12px; border-radius: 8px; color: var(--kw-sable); font-weight: 700; text-align: center;
  background: rgba(255, 255, 255, 0.07);
}
.kw-lien {
  margin: 14px 0 0; padding: 6px 0; font: inherit; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--kw-discret);
  cursor: pointer; background: none; border: 0; transition: color 0.15s;
}
.kw-lien:hover, .kw-lien:focus-visible { color: var(--kw-turquoise); }
.kw-lien:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 3px; border-radius: 4px; }

/* Le voile des menus : sur l'accueil, il couvre tout (le décor 3D est dedans) ; en pause, c'est le jeu qu'on voit au travers */
.kw-menu { display: flex; overflow: hidden; }
.kw-menu-pause {
  align-items: center; justify-content: center; overflow-y: auto;
  background: radial-gradient(ellipse at center, rgba(14, 19, 22, 0.5) 0%, rgba(14, 19, 22, 0.86) 100%); backdrop-filter: blur(6px);
}
.kw-pause { width: min(440px, calc(100% - 32px)); margin: auto; }
.kw-pause .kw-titre { margin-bottom: 20px; text-align: center; }
.kw-centre { padding: 28px 34px; }
.kw-centre .kw-bouton { min-width: 0; }

/* Le fond de l'accueil : un dégradé (il reste visible si la 3D ne démarre pas), le décor 3D, puis des voiles qui fondent le tout */
.kw-fond {
  position: absolute; inset: 0; overflow: hidden;
  background: radial-gradient(ellipse at 30% 62%, #34454B 0%, #1E2A30 38%, #11171B 72%, #0B0F12 100%);
}
/* L'image de fond : plein écran en 16:9 (elle déborde au lieu de s'étirer), le monument à droite. La brume glisse par-dessus (CSS, très léger pour la carte
   graphique : seulement des déplacements) : une bande de nuages et une bande de brume basse, de gauche à droite, vues à travers un masque FIXE. */
.kw-fond-photo { position: absolute; inset: 0; overflow: hidden; }
.kw-fond-scene { position: absolute; left: 50%; top: 50%; width: max(100%, 177.78vh); aspect-ratio: 16 / 9; transform: translate(-50%, -50%); }
.kw-fond-image {
  position: absolute; inset: 0; width: 100%; height: 100%; display: block; user-select: none; pointer-events: none;
  opacity: 0; transition: opacity 0.3s ease-out;
}
.kw-fond-image.kw-charge { opacity: 1; }
.kw-brume-zone { position: absolute; inset: 0; overflow: hidden; pointer-events: none; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }
.kw-brume-bande {
  position: absolute; top: 0; left: 0; width: 200%; height: 100%; background-repeat: repeat-x; background-size: 50% 100%;
  will-change: transform; animation: kw-brume-glisse 83s linear infinite;
}
.kw-brume-nuages { opacity: 0.105; }
.kw-brume-basse { animation-duration: 116s; }
@keyframes kw-brume-glisse { from { transform: translateX(-50%); } to { transform: translateX(0); } }
.kw-lobby-toile { position: absolute; inset: 0; display: block; width: 100%; height: 100%; animation: kw-apparition 0.6s ease-out; }
.kw-fond-teinte {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(11, 15, 18, 0.72) 0%, rgba(11, 15, 18, 0) 22%),
    linear-gradient(0deg, rgba(11, 15, 18, 0.9) 0%, rgba(11, 15, 18, 0) 30%),
    linear-gradient(90deg, rgba(11, 15, 18, 0.5) 0%, rgba(11, 15, 18, 0) 38%, rgba(11, 15, 18, 0) 62%, rgba(11, 15, 18, 0.45) 100%),
    radial-gradient(ellipse at 32% 48%, rgba(11, 15, 18, 0) 38%, rgba(11, 15, 18, 0.62) 100%);
}

/* L'accueil : une barre en haut, la colonne d'action en bas à droite, l'aide en bas à gauche ; le personnage occupe le reste */
.kw-lobby { position: relative; display: grid; grid-template-rows: auto 1fr; width: 100%; min-height: 100%; text-align: left; }
.kw-barre {
  display: flex; align-items: center; gap: 40px; min-height: 78px; padding: 12px 3.2%;
  background: linear-gradient(180deg, rgba(11, 15, 18, 0.55), rgba(11, 15, 18, 0));
}
.kw-marque {
  display: flex; flex-direction: column; gap: 5px; flex: none; margin: 0; padding: 0; cursor: pointer;
  font: inherit; color: var(--kw-texte); text-align: left; background: none; border: 0;
}
.kw-marque:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 5px; border-radius: 4px; }
.kw-marque-nom {
  display: flex; gap: 0.28em; font-family: var(--kw-police-titre); font-weight: 900; font-size: 34px; line-height: 0.9;
  letter-spacing: 0.06em; text-transform: uppercase; transform: skew(-8deg); text-shadow: 0 2px 14px rgba(0, 0, 0, 0.6);
}
.kw-marque-accent { color: var(--kw-sable); }
.kw-marque-sous { font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--kw-discret); }
.kw-nav { display: flex; flex: 1; justify-content: center; gap: 4px; padding-right: 160px; }
.kw-nav-lien {
  position: relative; padding: 12px 22px; margin: 0; font-family: var(--kw-police-titre); font-weight: 700; font-size: 17px; letter-spacing: 0.1em;
  text-transform: uppercase; white-space: nowrap; color: var(--kw-discret); cursor: pointer; background: none; border: 0; border-radius: 10px;
  transition: color 0.15s, background 0.15s;
}
.kw-nav-lien::after {
  content: ""; position: absolute; left: 14%; right: 14%; bottom: 3px; height: 2px; opacity: 0; transition: opacity 0.15s;
  background: linear-gradient(90deg, transparent, var(--kw-turquoise), transparent);
}
.kw-nav-lien:hover, .kw-nav-lien:focus-visible { color: var(--kw-texte); background: rgba(255, 255, 255, 0.05); }
.kw-nav-lien:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: -2px; }
.kw-nav-lien[aria-current="page"] { color: var(--kw-turquoise); text-shadow: 0 0 18px rgba(53, 214, 200, 0.45); }
.kw-nav-lien[aria-current="page"]::after { opacity: 1; }

.kw-corps { position: relative; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding: 8px 3.2% 30px; }
.kw-aide { align-self: flex-end; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--kw-discret); text-shadow: 0 1px 8px #000; }
.kw-colonne { display: flex; flex-direction: column; justify-content: flex-end; gap: 16px; width: min(410px, 100%); margin-left: auto; }
.kw-vues { display: flex; flex-direction: column; gap: 12px; }
.kw-vue-lobby { display: flex; flex-direction: column; gap: 12px; animation: kw-entree 0.22s ease-out; }
.kw-colonne .kw-bouton-principal { margin: 0; animation: kw-monte 0.3s ease-out; }

/* Le mode et la carte (accueil) */
.kw-chiffres { display: flex; gap: 22px; margin-top: 14px; }
.kw-chiffre b { display: block; font-family: var(--kw-police-titre); font-size: 30px; line-height: 1.05; color: var(--kw-sable); }
.kw-chiffre span { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--kw-discret); }
.kw-carte-ligne { display: flex; align-items: center; gap: 16px; }
.kw-carte-toile { flex: none; width: 84px; height: 84px; border-radius: 14px; background: rgba(11, 15, 18, 0.55); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05); }
.kw-carte-ligne .kw-verre-titre { font-size: 24px; }
.kw-carte-ligne p { margin-top: 4px; font-size: 13px; }
.kw-legende { margin-top: 8px; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--kw-discret); }
.kw-legende::before { content: ""; display: inline-block; width: 8px; height: 8px; margin-right: 8px; border-radius: 50%; background: var(--kw-turquoise); box-shadow: 0 0 8px var(--kw-turquoise); }

/* Le choix du match : une ligne sous « Jouer », puis une liste ; l'icône d'équipe est faite de petites personnes dessinées en CSS */
.kw-mode-ligne {
  display: flex; align-items: center; gap: 16px; width: 100%; margin: 0; padding: 14px 18px; cursor: pointer; text-align: left;
  font-family: var(--kw-police); color: var(--kw-texte); border: 0; border-radius: 18px;
  background: var(--kw-verre); backdrop-filter: blur(14px); box-shadow: var(--kw-ombre);
  transition: background 0.2s, transform 0.15s;
}
.kw-mode-ligne:hover { transform: translateY(-1px); background: linear-gradient(135deg, rgba(75, 92, 99, 0.7), rgba(28, 35, 40, 0.55)); }
.kw-mode-ligne:active { transform: translateY(1px); }
.kw-mode-ligne:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 3px; }
.kw-mode-textes { display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }
.kw-mode-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--kw-sable); }
.kw-mode-nom {
  display: flex; align-items: center; gap: 10px; font-family: var(--kw-police-titre); font-weight: 700; font-size: 21px;
  letter-spacing: 0.06em; text-transform: uppercase;
}
.kw-mode-desc { font-size: 12.5px; line-height: 1.4; color: #CFD9DB; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.kw-mode-fleche { flex: none; font-size: 28px; line-height: 1; color: var(--kw-turquoise); }
.kw-bientot {
  padding: 2px 9px; border-radius: 99px; font-family: var(--kw-police); font-size: 10px; font-weight: 700; letter-spacing: 0.14em;
  color: var(--kw-sable); background: rgba(182, 163, 106, 0.16);
}
.kw-titre-compact { font-size: 20px; margin: 0 0 4px; }
.kw-modes { display: flex; flex-direction: column; gap: 6px; margin: 6px 0 2px; }
.kw-groupe-titre { margin-top: 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--kw-sable); }
.kw-cartes { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0 2px; }
.kw-carte-choix .kw-bientot { padding: 1px 7px; font-size: 9px; }
.kw-carte-choix {
  display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 0; padding: 9px 11px; cursor: pointer; text-align: left;
  font-family: var(--kw-police-titre); font-weight: 700; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--kw-texte); background: rgba(255, 255, 255, 0.04); border: 0; border-radius: 14px; transition: background 0.2s, box-shadow 0.2s;
}
.kw-carte-choix:hover { background: rgba(255, 255, 255, 0.08); }
.kw-carte-choix:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: -3px; }
.kw-carte-choix.kw-choisi { background: linear-gradient(135deg, rgba(53, 214, 200, 0.2), rgba(53, 214, 200, 0.04)); box-shadow: inset 3px 0 0 var(--kw-turquoise); }
.kw-note { min-height: 1.3em; margin: 8px 0 0; font-size: 12.5px; color: var(--kw-sable); }
.kw-mode-item { position: relative; border-radius: 16px; background: rgba(255, 255, 255, 0.04); transition: background 0.2s, box-shadow 0.2s; }
.kw-mode-item:hover { background: rgba(255, 255, 255, 0.07); }
.kw-mode-item.kw-choisi { background: linear-gradient(135deg, rgba(53, 214, 200, 0.2), rgba(53, 214, 200, 0.04)); box-shadow: inset 3px 0 0 var(--kw-turquoise), 0 0 26px rgba(53, 214, 200, 0.12); }
.kw-mode-choix {
  display: flex; flex-direction: column; gap: 5px; width: 100%; margin: 0; padding: 9px 16px; cursor: pointer; text-align: left;
  font-family: var(--kw-police); color: var(--kw-texte); background: none; border: 0; border-radius: 16px;
}
.kw-mode-choix:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: -3px; }
.kw-mode-choix .kw-mode-nom { font-size: 18px; flex-wrap: wrap; gap: 4px 10px; }
.kw-mode-choix .kw-mode-desc { display: block; overflow: visible; }
.kw-bouton-principal:disabled { background: var(--kw-verre); color: var(--kw-discret); box-shadow: none; }
.kw-jouer:disabled::before { display: none; }

/* Écran de victoire */
.kw-victoire {
  background: radial-gradient(ellipse at center, rgba(14, 19, 22, 0.72) 0%, rgba(14, 19, 22, 0.94) 100%); backdrop-filter: blur(5px);
}
.kw-victoire .kw-titre { color: var(--kw-turquoise); font-size: clamp(40px, 8vw, 76px); text-shadow: 0 0 40px rgba(53, 214, 200, 0.45); }
.kw-victoire-details { margin-top: 18px; color: var(--kw-sable); font-size: 19px; text-transform: uppercase; letter-spacing: 0.14em; }
.kw-victoire-score { margin-top: 14px; font-size: clamp(30px, 5vw, 46px); font-weight: 700; letter-spacing: 0.06em; }
.kw-victoire .kw-bouton { width: auto; margin: 30px 0 0; }
.kw-consigne { margin-top: 14px; color: var(--kw-discret); font-size: 14px; letter-spacing: 0.1em; }

/* Bandeau des vagues (haut de l'écran) : une pastille de verre, invisible tant qu'elle n'a rien à dire */
.kw-bandeau:empty { display: none; }
.kw-bandeau {
  padding: 8px 22px; border-radius: 999px; font-size: 16px; font-weight: 700; letter-spacing: 0.06em; white-space: nowrap;
  background: linear-gradient(135deg, rgba(48, 59, 64, 0.72), rgba(23, 28, 32, 0.6)); backdrop-filter: blur(8px);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.04);
  text-shadow: 0 0 3px #000; transition: box-shadow 0.2s, color 0.2s;
}
.kw-bandeau-victoire { color: var(--kw-turquoise); box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35), 0 0 26px rgba(53, 214, 200, 0.35); }
.kw-bandeau-alerte { box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35), 0 0 26px rgba(165, 43, 43, 0.5); }

@media (max-width: 1100px) {
  .kw-barre { gap: 16px; }
  .kw-nav { padding-right: 0; }
  .kw-nav-lien { padding: 10px 14px; font-size: 15px; }
}
@media (max-width: 800px) {
  .kw-corps { flex-direction: column; justify-content: flex-end; align-items: stretch; }
  .kw-aide { display: none; }
  .kw-colonne { width: 100%; margin: 0; }
}
@media (max-width: 700px) {
  .kw-barre { flex-wrap: wrap; gap: 6px 14px; padding: 10px 16px; }
  .kw-nav { order: 3; flex-basis: 100%; justify-content: flex-start; overflow-x: auto; }
  .kw-nav-lien { padding: 8px 12px; font-size: 14px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps { padding-left: 16px; padding-right: 16px; }
  .kw-bandeau { font-size: 13px; padding: 5px 14px; }
}
@media (max-height: 760px) {
  .kw-barre { min-height: 62px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps { padding-bottom: 18px; }
  .kw-colonne { gap: 10px; }
  .kw-verre { padding: 13px 18px; }
  .kw-verre-titre { font-size: 24px; }
  .kw-chiffres { margin-top: 10px; }
  .kw-chiffre b { font-size: 24px; }
  .kw-touches { gap: 3px 14px; font-size: 13px; margin-top: 8px; }
  .kw-carte-toile { width: 64px; height: 64px; }
  .kw-bouton-principal { padding: 13px 34px; font-size: 23px; }
}
@media (max-height: 580px) {
  .kw-verre p { display: none; }
  .kw-centre { padding: 16px 24px; }
  .kw-titre { font-size: 40px; }
  .kw-bouton { padding: 9px 24px; }
}
@media (prefers-reduced-motion: reduce) {
  .kw-ecran, .kw-vue-lobby, .kw-colonne .kw-bouton-principal, .kw-lobby-toile { animation: none; }
  .kw-fond-image { transition: none; }
  .kw-brume-bande { animation: none; }
  .kw-mode-ligne, .kw-mode-item, .kw-carte-choix { transition: none; }
  .kw-bouton, .kw-nav-lien, .kw-nav-lien::after, .kw-bandeau { transition: none; }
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
