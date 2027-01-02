// Interface en jeu (Claude A) : viseur, barre de vie, munitions, barre d'armes, retours visuels.
// Ce sont de simples éléments HTML posés par-dessus le jeu.
import { createVieBasse } from './vie-basse.js';
import { createEliminations } from './eliminations.js';
import { createCarte } from './carte.js';
import { createBarreArmes } from './barre-armes.js';
import { createProgression } from './progression.js';
import { createDegats } from './degats.js';
import { createDirection } from './direction.js';
import { preparerImages } from './icones.js';

export function createHud(game) {
  const carte = createCarte(game); // la grande carte (touche M) ; ses repères s'affichent aussi sur le radar
  const racine = document.createElement('div');
  racine.style.cssText =
    'position:fixed;inset:0;pointer-events:none;font-family:sans-serif;color:#fff;' +
    'text-shadow:0 0 4px #000;user-select:none;';

  // --- Viseur : une petite croix au centre ---
  const barre = (css) => {
    const b = document.createElement('div');
    b.style.cssText = 'position:absolute;background:#fff;box-shadow:0 0 2px #000;' + css;
    return b;
  };
  const viseur = [
    barre('left:50%;top:50%;width:14px;height:2px;transform:translate(-50%,-50%);'),
    barre('left:50%;top:50%;width:2px;height:14px;transform:translate(-50%,-50%);'),
  ];
  racine.append(...viseur);

  // --- Lunette de sniper : un cercle de vue entouré de noir, avec une fine croix et un point rouge ---
  const lunette = document.createElement('div');
  lunette.style.cssText =
    'position:absolute;inset:0;opacity:0;display:none;' +
    'background:radial-gradient(circle at 50% 50%, transparent 0, transparent 34vmin, #000 34.5vmin);';
  const filLunette = (css) => {
    const f = document.createElement('div');
    f.style.cssText = 'position:absolute;background:#000;' + css;
    return f;
  };
  lunette.append(
    filLunette('left:calc(50% - 34vmin);top:calc(50% - 0.5px);width:68vmin;height:1px;'),
    filLunette('top:calc(50% - 34vmin);left:calc(50% - 0.5px);height:68vmin;width:1px;'),
    (() => {
      const point = filLunette('left:calc(50% - 2px);top:calc(50% - 2px);width:4px;height:4px;border-radius:50%;');
      point.style.background = '#e22';
      return point;
    })()
  );
  racine.append(lunette);
  let derniereLunette = -1;
  let derniereVisee = null;
  let derniereDispersion = null;

  // --- Mini-carte (radar) en haut à droite : les murs, les ennemis vivants (points rouges), toi au centre ---
  // La carte tourne : ce que tu regardes est toujours vers le haut. Portée : 40 m.
  const RADAR_TAILLE = 160;   // pixels
  const RADAR_PORTEE = 40;    // mètres du centre au bord
  const radar = document.createElement('canvas');
  radar.width = radar.height = RADAR_TAILLE;
  radar.style.cssText =
    'position:absolute;right:16px;top:16px;width:' + RADAR_TAILLE + 'px;height:' + RADAR_TAILLE + 'px;' +
    'border-radius:50%;border:2px solid rgba(255,255,255,0.7);box-shadow:0 0 6px #000;';
  racine.append(radar);
  const texteRepere = document.createElement('div'); // « Repère 2 : 143 m » sous la mini-carte
  texteRepere.style.cssText = 'position:absolute;right:16px;top:' + (RADAR_TAILLE + 22) + 'px;width:' + RADAR_TAILLE + 'px;text-align:center;font-size:14px;color:#5aa8ff;text-shadow:0 1px 3px #000;display:none;';
  racine.append(texteRepere);
  let dernierTexteRepere = null;
  const ctxRadar = radar.getContext ? radar.getContext('2d') : null; // absent hors navigateur (tests)

  // r = { x, z, yaw } : position du joueur et direction du regard
  function dessinerRadar(r) {
    const ctx = ctxRadar;
    if (!ctx) return;
    const c = RADAR_TAILLE / 2;
    const echelle = c / RADAR_PORTEE; // pixels par mètre
    const cos = Math.cos(r.yaw), sin = Math.sin(r.yaw);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, RADAR_TAILLE, RADAR_TAILLE);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(10,20,10,0.55)';
    ctx.fillRect(0, 0, RADAR_TAILLE, RADAR_TAILLE);
    // Murs et bâtiments : on dessine les boîtes du monde vues de dessus, la carte tournée autour du joueur
    ctx.setTransform(
      echelle * cos, echelle * sin, -echelle * sin, echelle * cos,
      c - echelle * (cos * r.x - sin * r.z), c - echelle * (sin * r.x + cos * r.z)
    );
    ctx.fillStyle = 'rgba(190,200,190,0.45)';
    const boites = game.world?.colliders ?? [];
    for (const b of boites) {
      if (b.max.x < r.x - RADAR_PORTEE || b.min.x > r.x + RADAR_PORTEE || b.max.z < r.z - RADAR_PORTEE || b.min.z > r.z + RADAR_PORTEE) continue;
      ctx.fillRect(b.min.x, b.min.z, b.max.x - b.min.x, b.max.z - b.min.z);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Ennemis vivants à portée
    ctx.fillStyle = '#ff3b3b';
    for (const e of game.enemies?.list ?? []) {
      if (!e.alive) continue;
      const dx = e.object3D.position.x - r.x, dz = e.object3D.position.z - r.z;
      const px = c + echelle * (cos * dx - sin * dz), py = c + echelle * (sin * dx + cos * dz);
      if (Math.hypot(px - c, py - c) > c - 2) continue;
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Repères posés sur la grande carte : un losange jaune ; s'il est trop loin, collé au bord du radar dans sa direction
    ctx.fillStyle = '#2f8cff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    for (const rep of carte.reperes) {
      const dx = rep.x - r.x, dz = rep.z - r.z;
      let px = c + echelle * (cos * dx - sin * dz), py = c + echelle * (sin * dx + cos * dz);
      const d = Math.hypot(px - c, py - c), maxi = c - 7;
      if (d > maxi) { px = c + (px - c) * maxi / d; py = c + (py - c) * maxi / d; }
      ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px + 5, py); ctx.lineTo(px, py + 6); ctx.lineTo(px - 5, py); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // Toi : un triangle blanc au centre, pointe vers le haut (= là où tu regardes)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(c, c - 7);
    ctx.lineTo(c + 5, c + 6);
    ctx.lineTo(c - 5, c + 6);
    ctx.closePath();
    ctx.fill();
  }

  // --- Barre de vie (en bas à gauche) ---
  const blocVie = document.createElement('div');
  blocVie.style.cssText = 'position:absolute;left:24px;bottom:24px;width:220px;';
  const texteVie = document.createElement('div');
  texteVie.style.cssText = 'font-size:14px;margin-bottom:4px;';
  const fondVie = document.createElement('div');
  fondVie.style.cssText = 'height:14px;background:rgba(0,0,0,0.5);border:1px solid #fff;';
  const remplissageVie = document.createElement('div');
  remplissageVie.style.cssText = 'height:100%;background:#3ecf4a;';
  fondVie.append(remplissageVie);
  // Protection (gilet) : une 2e ligne sous la vie, visible seulement quand on porte un gilet
  const blocArmure = document.createElement('div');
  blocArmure.style.cssText = 'display:none;margin-top:8px;';
  const texteArmure = document.createElement('div');
  texteArmure.style.cssText = 'font-size:14px;margin-bottom:4px;';
  const fondArmure = document.createElement('div');
  fondArmure.style.cssText = 'height:10px;background:rgba(0,0,0,0.5);border:1px solid #fff;';
  const remplissageArmure = document.createElement('div');
  remplissageArmure.style.cssText = 'height:100%;background:#4aa3ff;';
  fondArmure.append(remplissageArmure);
  blocArmure.append(texteArmure, fondArmure);
  let derniereArmure = -1;
  blocVie.append(texteVie, fondVie, blocArmure);
  racine.append(blocVie);

  // --- Armes, munitions, kits et grenades (en bas à droite) et cercle de rechargement / soin (au centre) ---
  preparerImages(game);
  const barreArmes = createBarreArmes();
  racine.append(barreArmes.element);
  const progression = createProgression();
  racine.append(progression.element);
  const degats = createDegats(game, racine);
  const vieBasse = createVieBasse(racine); // bords rouges qui pulsent sous 30 points de vie
  const eliminations = createEliminations(racine); // « Bot éliminé · arme » en haut à gauche
  const direction = createDirection(); // traces de pas : d'où vient un ennemi proche
  racine.append(direction.element);

  // --- Flash rouge sur les bords de l'écran quand le joueur est touché ---
  const flash = document.createElement('div');
  flash.style.cssText =
    'position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 140px 50px rgba(200,0,0,0.85);';
  racine.prepend(flash);

  // --- Marqueur de touche : une petite croix en X autour du viseur ---
  const marqueur = document.createElement('div');
  marqueur.style.cssText = 'position:absolute;left:50%;top:50%;width:0;height:0;opacity:0;';
  const diagonale = (angle) =>
    barre('left:-11px;top:-1px;width:22px;height:2px;transform:rotate(' + angle + 'deg);');
  const diagonales = [diagonale(45), diagonale(-45)];
  marqueur.append(...diagonales);
  racine.append(marqueur);

  // Montre un élément d'un coup puis le fait disparaître en douceur.
  function pulse(element, opacite, duree) {
    element.style.transition = 'none';
    element.style.opacity = String(opacite);
    void element.offsetWidth; // force le navigateur à prendre en compte le changement
    element.style.transition = 'opacity ' + duree + 's ease-out';
    element.style.opacity = '0';
  }

  function flashDegats(quantite) {
    pulse(flash, Math.min(1, 0.35 + quantite / 60), 0.5);
  }

  // Flash vert sur les bords de l'écran quand on ramasse une trousse de soins
  const flashVert = document.createElement('div');
  flashVert.style.cssText =
    'position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 140px 50px rgba(40,200,70,0.6);';
  racine.prepend(flashVert);
  function flashSoin() {
    pulse(flashVert, 0.8, 0.6);
  }

  // Flash jaune sur les bords de l'écran quand on ramasse une caisse de munitions
  const flashJaune = document.createElement('div');
  flashJaune.style.cssText =
    'position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 140px 50px rgba(240,200,40,0.55);';
  racine.prepend(flashJaune);
  function flashMunitions() {
    pulse(flashJaune, 0.8, 0.6);
  }

  function marqueurTouche(mort) {
    for (const d of diagonales) d.style.background = mort ? '#ff4444' : '#fff';
    pulse(marqueur, 1, 0.2);
  }

  // Le flash se déclenche tout seul à chaque événement 'player:damaged' (voir CONTRACT.md).
  game?.events.on('player:damaged', ({ amount }) => flashDegats(amount));

  // --- Message d'invite (au-dessus de la barre d'armes) : « E : ramasser ... » ---
  const texteInvite = document.createElement('div');
  texteInvite.style.cssText =
    'position:absolute;left:50%;bottom:72px;transform:translateX(-50%);font-size:18px;' +
    'font-weight:bold;white-space:nowrap;';
  racine.append(texteInvite);
  let derniereInvite = null;

  // --- Écran de mort : un voile rouge sombre avec un message au centre ---
  const voileMort = document.createElement('div');
  voileMort.style.cssText =
    'position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;' +
    'background:rgba(60,0,0,0.55);text-align:center;';
  const titreMort = document.createElement('div');
  titreMort.style.cssText = 'font-size:56px;font-weight:bold;letter-spacing:2px;';
  titreMort.textContent = 'Tu es mort';
  const consigneMort = document.createElement('div');
  consigneMort.style.cssText = 'font-size:22px;margin-top:16px;min-height:28px;';
  voileMort.append(titreMort, consigneMort);
  racine.append(voileMort);

  // visible : montre ou cache l'écran ; consigne : la phrase sous le titre (ex. « Appuie sur Entrée pour rejouer »).
  function ecranMort(visible, consigne = '') {
    voileMort.style.display = visible ? 'flex' : 'none';
    consigneMort.textContent = consigne;
  }

  document.body.append(racine);

  // On ne touche à la page que si une valeur a changé.
  let derniereVie = null;

  let radarVoulu = true; // réglage du joueur : radar affiché ou non
  return {
    setRadarVisible(v) {
      radarVoulu = !!v;
      if (!radarVoulu) { radar.style.display = 'none'; texteRepere.textContent = ''; dernierTexteRepere = ''; }
    },
    carte, // carte.ouvrir() / fermer() / estOuverte() / reperes
    flashDegats,
    flashSoin, // petit flash vert quand on est soigné
    flashMunitions, // petit flash jaune quand on prend des munitions
    ecranMort, // ecranMort(true, 'consigne') montre l'écran de mort, ecranMort(false) le cache
    chiffreDegats: (point, valeur, zone) => degats.afficher(point, valeur, zone), // chiffre qui sort de l'ennemi touché
    elimination: (cause, zone) => eliminations.ajouter(cause, zone), // une ligne « Bot éliminé · cause » + le compteur
    eliminationsTotal: () => eliminations.total(),
    remettreEliminations: () => eliminations.remettre(), // nouvelle partie : compteur à zéro
    marqueurTouche, // marqueurTouche(true) = l'ennemi est mort (croix rouge)
    // etat = { vie, noms, index, nom, chargeur, reserve, rechargement }
    update(etat) {
      // La croix s'écarte quand le tir est moins précis (rafale, fusil à pompe)
      if (etat.dispersion !== undefined) {
        const echelle = (1 + Math.min(etat.dispersion, 0.08) * 25).toFixed(2);
        if (echelle !== derniereDispersion) {
          derniereDispersion = echelle;
          for (const b of viseur) b.style.transform = 'translate(-50%,-50%) scale(' + echelle + ')';
        }
      }
      // En visée, la croix s'estompe (le tir part toujours du centre de l'écran)
      // (avec une lunette, la croix du jeu disparaît : la lunette a la sienne)
      const niveauLunette = etat.lunette ?? 0;
      const cleVisee = niveauLunette > 0.05 ? -1 : etat.visee;
      if (cleVisee !== undefined && cleVisee !== derniereVisee) {
        derniereVisee = cleVisee;
        for (const b of viseur) b.style.opacity = String(cleVisee < 0 ? 0 : 1 - 0.8 * cleVisee);
      }
      // Radar : caché quand on regarde dans la lunette du sniper
      if (etat.radar) {
        const cache = niveauLunette > 0.05 || !radarVoulu;
        if (radar.style.display !== (cache ? 'none' : 'block')) radar.style.display = cache ? 'none' : 'block';
        if (!cache) dessinerRadar(etat.radar);
        const proche = carte.plusProche(etat.radar.x, etat.radar.z);
        const texte = proche && !cache ? 'Repère : ' + Math.round(proche.distance) + ' m' : '';
        if (texte !== dernierTexteRepere) {
          dernierTexteRepere = texte;
          texteRepere.textContent = texte;
          texteRepere.style.display = texte ? 'block' : 'none';
        }
      }
      // Lunette : apparaît en fondu quand la visée est presque complète
      const opaciteLunette = Math.max(0, Math.min(1, (niveauLunette - 0.5) / 0.4));
      if (opaciteLunette !== derniereLunette) {
        derniereLunette = opaciteLunette;
        lunette.style.display = opaciteLunette > 0 ? 'block' : 'none';
        lunette.style.opacity = String(opaciteLunette);
      }
      if (etat.vie !== derniereVie) {
        derniereVie = etat.vie;
        texteVie.textContent = 'Vie : ' + Math.round(etat.vie);
        remplissageVie.style.width = Math.max(0, Math.min(100, etat.vie)) + '%';
        remplissageVie.style.background = etat.vie <= 30 ? '#d93a3a' : '#3ecf4a';
      }
      degats.maj();
      eliminations.maj();
      vieBasse.maj(etat.vie, (globalThis.performance?.now?.() ?? Date.now()) / 1000);
      const arm = Math.round(etat.armure ?? 0);
      if (arm !== derniereArmure) {
        derniereArmure = arm;
        blocArmure.style.display = arm > 0 ? 'block' : 'none';
        texteArmure.textContent = 'Protection : ' + arm;
        remplissageArmure.style.width = Math.min(100, arm) + '%';
      }
      direction.maj(etat.ennemisProches ?? [], etat.porteeEnnemis);
      barreArmes.maj(etat.rangee ? { ...etat, index: -1 } : etat); // mains vides : aucune arme n'est mise en avant
      progression.maj(etat.progression?.type ?? (etat.rechargement ? 'recharge' : null), etat.progression?.valeur ?? etat.progressionRecharge ?? 0);
      if (etat.invite !== undefined && etat.invite !== derniereInvite) {
        derniereInvite = etat.invite;
        texteInvite.textContent = etat.invite;
      }
    },
  };
}
