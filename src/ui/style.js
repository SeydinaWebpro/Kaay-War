// Charte graphique de KAAY WAR (Claude C) : les couleurs, la typographie, les boutons et les panneaux des écrans.
// Les écrans de ce dossier (accueil, pause, commandes, victoire, bandeau des vagues) utilisent tous les classes ci-dessous,
// pour avoir la même identité : mêmes couleurs, mêmes boutons, mêmes animations (rapides et discrètes).
//
// Le style : peu de bordures. Les panneaux sont des surfaces de verre sombre aux coins arrondis, qui se détachent du décor par
// leur dégradé et leur ombre, jamais par un trait. Les séparations sont des dégradés qui s'effacent, et tout apparaît en fondu.
// Sources : le guide d'interface KAAY WAR (palette de la page 2, schéma de l'écran d'accueil de la page 5).
// Les fonds sont des dégradés CSS (et, sur l'accueil, le décor 3D de lobby3d.js) ; seules les deux cartes de mode de l'accueil
// peuvent avoir une image de fond, privée (public/models/private/images/) : sans elle, leur fond sombre reste.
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

/* Commandes (dans la page Paramètres) : les touches en colonnes, sur toute la largeur */
.kw-touches { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 10px 32px; align-items: center; font-size: 17px; }
.kw-ligne { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 14px; align-items: center; }

/* Les pages pleines : la zone de contenu prend toute la place sous la flèche « Retour » */
.kw-page-zone { display: flex; flex: 1; flex-direction: column; gap: 14px; width: 100%; min-height: 0; margin: 0 auto; }
.kw-page-zone > :not(.kw-kicker) { flex: 1; min-height: 0; }

/* Armurerie : la liste des armes à gauche, le détail de l'arme choisie à droite */
.kw-armurerie { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 24px; }
.kw-armes-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); grid-auto-rows: max-content; gap: 12px; align-content: start; min-height: 0; padding-right: 8px; overflow-y: auto; }
.kw-arme-bouton {
  display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-height: 92px; margin: 0; padding: 14px 16px; text-align: left; cursor: pointer;
  color: var(--kw-texte); border: 0; border-radius: 14px; background: rgba(15, 20, 24, 0.55); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06); transition: background 0.15s;
}
.kw-arme-bouton:hover { background: rgba(255, 255, 255, 0.1); }
.kw-arme-bouton:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }
.kw-arme-actif, .kw-arme-actif:hover { background: rgba(53, 214, 200, 0.16); box-shadow: inset 0 0 0 2px var(--kw-turquoise); }
.kw-arme-detail { display: flex; flex-direction: column; gap: 12px; min-height: 0; padding: 20px 28px; border-radius: 18px; background: var(--kw-verre); box-shadow: var(--kw-ombre); overflow-y: auto; }
.kw-arme-grand { margin: 0; font-family: var(--kw-police-titre); font-weight: 800; font-size: clamp(30px, 3.4vw, 52px); letter-spacing: 0.03em; text-transform: uppercase; line-height: 1.05; }
.kw-arme-nom { font-family: var(--kw-police-titre); font-weight: 800; font-size: 19px; letter-spacing: 0.04em; text-transform: uppercase; }
.kw-arme-etiquette { font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap; color: var(--kw-discret); }
.kw-arme-etiquette.kw-equipe { color: var(--kw-turquoise); }
.kw-stats { display: flex; flex-direction: column; gap: 12px; }
.kw-stat { display: grid; grid-template-columns: 90px minmax(0, 1fr) 60px; align-items: center; gap: 12px; font-size: 16px; }
.kw-stat-nom { color: var(--kw-discret); }
.kw-stat-piste { display: block; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, 0.1); overflow: hidden; }
.kw-stat-rempli { display: block; height: 100%; border-radius: 4px; background: var(--kw-turquoise); transition: width 0.3s ease; }
.kw-stat-valeur { text-align: right; font-weight: 700; }
.kw-arme-pied { font-size: 15px; color: var(--kw-discret); }
.kw-arme-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin-top: auto; padding-top: 6px; }
.kw-arme-actions .kw-bouton { width: auto; min-width: 0; margin: 0; padding: 12px 26px; font-size: 17px; }
.kw-arme-accueil-actif, .kw-arme-accueil-actif:hover { color: var(--kw-charbon); background: linear-gradient(100deg, #8DF1E8 0%, var(--kw-turquoise) 100%); cursor: default; }
.kw-arme-accueil-note { margin: 0; }
/* L'arme en 3D (on la fait tourner) et les vignettes de la liste */
.kw-arme-scene { position: relative; flex: none; height: clamp(170px, calc(100vh - 500px), 460px); border-radius: 14px; background: radial-gradient(ellipse at 50% 60%, rgba(120, 90, 200, 0.28), rgba(10, 14, 18, 0.5) 70%); outline: none; overflow: hidden; }
.kw-arme-scene:focus-visible { box-shadow: 0 0 0 2px var(--kw-turquoise); }
.kw-arme-canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.kw-arme-canvas:active { cursor: grabbing; }
.kw-arme-aide { position: absolute; left: 14px; bottom: 10px; font-size: 12px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--kw-discret); pointer-events: none; }
.kw-arme-scene-message { margin: 0; padding: 20px; text-align: center; color: var(--kw-discret); }
.kw-arme-vignette { display: block; width: 100%; height: 56px; object-fit: contain; pointer-events: none; }
.kw-arme-vignette[hidden] { display: none; }

/* Armoire et Héros : de grandes cartes, une par choix */
.kw-choix-page { display: flex; flex-direction: column; gap: 14px; }
.kw-choix { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; align-content: start; }
.kw-choix-carte { display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; min-height: 200px; padding: 20px 22px; border-radius: 18px; background: var(--kw-verre); box-shadow: var(--kw-ombre); }
.kw-note-fixe { margin: 6px 0 0; }

/* Paramètres : un menu à gauche (Réglages / Commandes), la section choisie à droite, le tout sur tout l'écran */
.kw-onglet, .kw-segment, .kw-interrupteur {
  padding: 8px 16px; margin: 0; font-family: var(--kw-police-titre); font-weight: 700; font-size: 14px; letter-spacing: 0.1em; text-transform: uppercase;
  color: var(--kw-discret); background: rgba(255, 255, 255, 0.06); border: 0; border-radius: 999px; cursor: pointer; transition: color 0.15s, background 0.15s;
}
.kw-onglet:hover, .kw-segment:hover, .kw-interrupteur:hover { color: var(--kw-texte); background: rgba(255, 255, 255, 0.1); }
.kw-onglet:focus-visible, .kw-segment:focus-visible, .kw-interrupteur:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 2px; }
.kw-onglet-actif, .kw-segment-actif { color: var(--kw-turquoise); background: rgba(53, 214, 200, 0.14); }
.kw-interrupteur[aria-checked="true"] { color: #06201d; background: var(--kw-turquoise); }
.kw-param { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 28px; }
.kw-param-menu { display: flex; flex-direction: column; gap: 8px; align-self: start; }
.kw-param-menu .kw-onglet { padding: 14px 18px; text-align: left; font-size: 16px; border-radius: 14px; }
.kw-param-contenu { min-height: 0; padding-right: 8px; overflow-y: auto; }
.kw-section { padding: 22px 30px; border-radius: 18px; background: var(--kw-verre); box-shadow: var(--kw-ombre); }
.kw-groupe .kw-note:empty { display: none; }
.kw-reglages { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; align-content: start; }
.kw-groupe { display: flex; flex-direction: column; gap: 22px; padding: 24px 30px; border-radius: 18px; background: var(--kw-verre); box-shadow: var(--kw-ombre); }
.kw-groupe-titre { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--kw-sable); }
.kw-reglage { display: grid; grid-template-columns: 240px minmax(0, 1fr) 72px; align-items: center; gap: 18px; font-size: 18px; }
.kw-reglage-valeur { text-align: right; font-weight: 700; }
.kw-curseur { width: 100%; margin: 0; accent-color: var(--kw-turquoise); cursor: pointer; }
.kw-interrupteur { justify-self: start; font-size: 13px; }
.kw-segments { grid-column: 2 / 4; display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
.kw-segment { flex: 1; }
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
.kw-lobby { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; width: 100%; min-height: 100%; text-align: left; }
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

/* Les deux « pages » du lobby : l'accueil et la page des modes. Celle qu'on quitte glisse de 64 px et s'estompe, l'autre arrive en glissant ;
   le fond (Monument et brume) ne bouge pas. L'accueil sort vers la droite et la page des modes arrive par la gauche ; au retour, l'inverse.
   Une page cachée est aussi « visibility: hidden » (après la transition) : ni clic, ni Tab, ni lecteur d'écran. */
.kw-page { transition: opacity 0.34s ease, transform 0.46s cubic-bezier(0.22, 0.8, 0.26, 1); }
.kw-page.kw-hors {
  opacity: 0; visibility: hidden; pointer-events: none;
  transition: opacity 0.26s ease, transform 0.34s cubic-bezier(0.4, 0, 0.8, 0.4), visibility 0s linear 0.34s;
}
.kw-page.kw-hors-droite { transform: translateX(64px); }
.kw-page.kw-hors-gauche { transform: translateX(-64px); }

/* La page des modes : sans logo ni barre, une flèche « Retour » en haut à gauche, les grandes cartes au milieu. La grille s'adapte au
   nombre de cartes (deux aujourd'hui, côte à côte ; d'autres viendront : elles passent à la ligne). */
.kw-page-plein { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 16px; padding: 18px 3.2% 28px; overflow: hidden; text-align: left; }
.kw-fleche {
  display: inline-flex; align-items: center; gap: 12px; align-self: flex-start; margin: 0; padding: 10px 22px 10px 16px; border: 0; border-radius: 999px; cursor: pointer;
  font-family: var(--kw-police-titre); font-weight: 700; font-size: 16px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--kw-texte);
  background: rgba(11, 15, 18, 0.55); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 4px 18px rgba(0, 0, 0, 0.35);
  transition: background 0.15s, color 0.15s, transform 0.15s;
}
.kw-fleche-signe { display: inline-block; font-size: 24px; line-height: 1; transition: transform 0.18s; }
.kw-fleche:hover, .kw-fleche:focus-visible { color: var(--kw-charbon); background: var(--kw-turquoise); }
.kw-fleche:hover .kw-fleche-signe, .kw-fleche:focus-visible .kw-fleche-signe { transform: translateX(-4px); }
.kw-fleche:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.kw-fleche:active { transform: translateY(1px) scale(0.98); }
.kw-modes-zone { display: flex; flex: 1; flex-direction: column; justify-content: center; gap: 12px; width: min(1180px, 100%); min-height: 0; margin: 0 auto; }
.kw-bouton-choisir { margin-top: 0; font-size: 18px; padding: 13px 32px; }
.kw-modes-cartes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 22px; }
@keyframes kw-carte-entree { from { opacity: 0; transform: translateY(18px) scale(0.985); } to { opacity: 1; transform: none; } }
/* les cartes arrivent l'une après l'autre (« backwards » : après l'animation, le survol reprend la main) */
.kw-page-modes:not(.kw-hors) .kw-mode-carte { animation: kw-carte-entree 0.5s cubic-bezier(0.22, 0.8, 0.26, 1) backwards; }
.kw-page-modes:not(.kw-hors) .kw-mode-carte:nth-child(2) { animation-delay: 0.08s; }
.kw-page-modes:not(.kw-hors) .kw-mode-carte:nth-child(3) { animation-delay: 0.16s; }
.kw-page-modes:not(.kw-hors) .kw-mode-carte:nth-child(n + 4) { animation-delay: 0.24s; }
.kw-mode-carte {
  position: relative; display: flex; align-items: flex-end; min-height: clamp(260px, 58vh, 560px); margin: 0; padding: 0; overflow: hidden;
  cursor: pointer; text-align: left; font-family: var(--kw-police); color: var(--kw-texte); border: 0; border-radius: 22px;
  background: linear-gradient(160deg, #26333A 0%, #151C21 55%, #0D1215 100%); box-shadow: var(--kw-ombre);
  transition: transform 0.18s, box-shadow 0.18s;
}
.kw-mode-carte:hover, .kw-mode-carte:focus-visible {
  transform: translateY(-3px); box-shadow: 0 18px 50px rgba(53, 214, 200, 0.22), inset 0 0 0 2px rgba(53, 214, 200, 0.55);
}
.kw-mode-carte:focus-visible { outline: 2px solid var(--kw-turquoise); outline-offset: 3px; }
.kw-mode-carte:active { transform: translateY(1px) scale(0.995); }
.kw-mode-carte:disabled { cursor: progress; transform: none; }
.kw-mode-carte.kw-choisi { box-shadow: var(--kw-ombre), inset 0 0 0 2px rgba(53, 214, 200, 0.75); }
.kw-mode-image {
  position: absolute; inset: 0; background-size: cover; background-position: center; opacity: 0; transition: opacity 0.35s ease-out;
}
.kw-mode-image.kw-charge { opacity: 1; }
.kw-mode-voile {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(0deg, rgba(11, 15, 18, 0.94) 0%, rgba(11, 15, 18, 0.55) 38%, rgba(11, 15, 18, 0) 72%);
}
.kw-mode-textes { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 22px 24px 24px; }
.kw-mode-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.26em; text-transform: uppercase; color: var(--kw-sable); }
.kw-mode-nom {
  font-family: var(--kw-police-titre); font-weight: 800; font-size: clamp(28px, 3.6vw, 52px); line-height: 1.02;
  letter-spacing: 0.05em; text-transform: uppercase; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.7);
}
.kw-mode-desc { font-size: 14px; line-height: 1.4; color: #E0E8EA; text-shadow: 0 1px 8px rgba(0, 0, 0, 0.8); }
.kw-mode-etat {
  position: absolute; top: 16px; right: 18px; padding: 5px 14px; border-radius: 99px; font-size: 12px; font-weight: 700; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--kw-charbon); background: var(--kw-turquoise); box-shadow: 0 4px 18px rgba(53, 214, 200, 0.4);
}
.kw-mode-etat:empty { display: none; }
.kw-kicker-photo { color: #D9C98F; text-shadow: 0 1px 3px #000, 0 0 12px #000; } /* lisible même sur les nuages clairs de la photo */
.kw-note { min-height: 1.3em; margin: 4px 0 0; font-size: 13px; color: var(--kw-sable); text-shadow: 0 1px 8px #000; }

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
/* Barre de score du mode Classique : [5 barres de ton équipe] [score] [5 barres des ennemis], toutes sur une ligne */
.kw-score { align-items: center; gap: 22px; padding: 8px 22px 10px; border-radius: 16px; font-family: var(--kw-police); color: var(--kw-texte); user-select: none;
  background: linear-gradient(135deg, rgba(48, 59, 64, 0.72), rgba(23, 28, 32, 0.6)); backdrop-filter: blur(8px);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.04); text-shadow: 0 0 3px #000; }
.kw-score, .kw-score * { box-sizing: border-box; }
.kw-score-equipe { display: flex; align-items: center; gap: 6px; }
.kw-score-barre { position: relative; display: block; width: 34px; height: 10px; flex: none; border-radius: 3px; overflow: hidden;
  background: rgba(0, 0, 0, 0.45); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22); transition: width 0.15s, height 0.15s, opacity 0.2s; }
.kw-score-vie { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: var(--kw-turquoise); transition: width 0.15s; }
.kw-score-equipe-ennemie .kw-score-vie { background: #D04545; }
/* à terre : la barre devient un carré dont l'intérieur est vide */
.kw-score-aterre { width: 14px; height: 14px; border-radius: 2px; background: transparent; box-shadow: inset 0 0 0 2px var(--kw-turquoise); }
.kw-score-equipe-ennemie .kw-score-aterre { box-shadow: inset 0 0 0 2px #D04545; }
.kw-score-aterre .kw-score-vie { display: none; }
/* mort : la barre disparaît (sa place reste, pour que les autres ne bougent pas) */
.kw-score-mort { opacity: 0; }
.kw-score-centre { display: flex; flex-direction: column; align-items: center; min-width: 150px; }
.kw-score-nombres { display: flex; align-items: baseline; gap: 12px; font-family: var(--kw-police-titre); font-weight: 800; font-size: 36px; line-height: 1; letter-spacing: 0.04em; }
.kw-score-nb-amie { color: var(--kw-turquoise); }
.kw-score-nb-ennemie { color: #E06060; }
.kw-score-tiret { color: var(--kw-discret); font-size: 26px; }
.kw-score-info { margin-top: 4px; font-size: 12px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--kw-sable); white-space: nowrap; }

@media (max-width: 1100px) {
  .kw-barre { gap: 16px; }
  .kw-nav { padding-right: 0; }
  .kw-nav-lien { padding: 10px 14px; font-size: 15px; }
}
@media (max-width: 800px) {
  .kw-corps { flex-direction: column; justify-content: flex-end; align-items: stretch; }
  .kw-aide { display: none; }
  .kw-colonne { width: 100%; margin: 0; min-width: 0; } /* (sans min-width, une liste longue élargit tout le panneau au-delà de l'écran) */
}
@media (max-width: 700px) {
  .kw-page-plein { padding: 12px 16px 16px; overflow-y: auto; }
  .kw-page-zone, .kw-page-zone > :not(.kw-kicker) { flex: none; }
  .kw-armurerie, .kw-param { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .kw-armes-liste, .kw-arme-detail, .kw-param-contenu { overflow: visible; }
  .kw-armes-liste { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kw-arme-detail { padding: 18px 18px; }
  .kw-param-menu { flex-direction: row; }
  .kw-param-menu .kw-onglet { padding: 10px 16px; font-size: 14px; }
  .kw-groupe { padding: 18px 18px; }
  .kw-reglage { grid-template-columns: minmax(0, 1fr) 56px; gap: 6px 10px; }
  .kw-reglage-nom, .kw-interrupteur, .kw-segments { grid-column: 1 / -1; }
  .kw-ligne { grid-template-columns: 110px minmax(0, 1fr); }
  .kw-touches { grid-template-columns: minmax(0, 1fr); font-size: 15px; }
  .kw-fleche { padding: 8px 18px 8px 14px; font-size: 14px; }
  .kw-modes-cartes { grid-template-columns: 1fr; gap: 12px; }
  .kw-mode-carte { min-height: 150px; }
  .kw-barre { flex-wrap: wrap; gap: 6px 14px; padding: 10px 16px; }
  .kw-nav { order: 3; flex-basis: 100%; justify-content: flex-start; overflow-x: auto; }
  .kw-nav-lien { padding: 8px 12px; font-size: 14px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps { padding-left: 16px; padding-right: 16px; }
  .kw-bandeau { font-size: 13px; padding: 5px 14px; }
  .kw-score { gap: 10px; padding: 6px 12px 8px; }
  .kw-score-barre { width: 20px; height: 8px; }
  .kw-score-aterre { width: 11px; height: 11px; }
  .kw-score-equipe { gap: 4px; }
  .kw-score-centre { min-width: 96px; }
  .kw-score-nombres { font-size: 28px; gap: 8px; }
  .kw-score-info { font-size: 10px; letter-spacing: 0.14em; }
}
@media (max-height: 760px) {
  .kw-barre { min-height: 62px; }
  .kw-marque-nom { font-size: 28px; }
  .kw-corps { padding-bottom: 18px; }
  .kw-colonne { gap: 10px; }
  .kw-verre { padding: 13px 18px; }
  .kw-verre-titre { font-size: 24px; }
  .kw-touches { gap: 6px 24px; font-size: 15px; }
  .kw-arme-detail { padding: 16px 20px; gap: 10px; }
  .kw-groupe { padding: 14px 18px; gap: 12px; }
  .kw-mode-carte { min-height: clamp(200px, 46vh, 360px); }
  .kw-mode-textes { padding: 16px 20px 18px; }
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
  .kw-mode-carte, .kw-mode-image { transition: none; }
  .kw-brume-bande { animation: none; }
  .kw-bouton, .kw-fleche, .kw-fleche-signe, .kw-nav-lien, .kw-nav-lien::after, .kw-bandeau { transition: none; }
  /* mouvement réduit : les pages ne glissent plus, elles se fondent simplement ; les cartes n'arrivent plus l'une après l'autre */
  .kw-page, .kw-page.kw-hors { transition: opacity 0.2s linear; }
  .kw-page.kw-hors-droite, .kw-page.kw-hors-gauche { transform: none; }
  .kw-page-modes:not(.kw-hors) .kw-mode-carte { animation: none; }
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
