// Armes (Claude A). Étape 13 : on porte 2 armes au maximum (touches 1 et 2) ; les autres se ramassent avec E.
// Ramasser une arme remplace celle qu'on tient en main, qui tombe par terre avec ses munitions.
import { zoneTouchee, pireZone, MULTIPLICATEUR } from './zones.js';
import * as THREE from 'three';
import { tirer } from './hitscan.js';
import { ARMES_DEPART } from './definitions.js';
import { creerVisuel } from './visuel.js';
import { createPickups } from './pickups.js';
import { creerMains } from './mains.js';
import { creerEffets } from './effets.js';

const PORTEE = 100;        // mètres
const DUREE_IMPACT = 0.3;  // secondes
const DELAI_CHANGEMENT = 0.25; // temps avant de pouvoir tirer après un changement d'arme
const DUREE_FLASH = 0.05;  // secondes d'affichage du flash à la bouche du canon
const POSITION_BOITE = [0.22, -0.2, -0.5]; // où se place la forme en boîtes (repli)
const POSITION_MODELE = [0.2, -0.2, -0.6]; // où se place un vrai modèle (sauf `position` dans la définition)
const VITESSE_VISEE = 10;   // vitesse de la transition normal <-> visée (1 / seconde)
const FOV_VISEE_DEFAUT = 55; // champ de vision en visée (plus petit = plus de zoom)
const DISTANCE_LACHER = 1;  // l'arme lâchée tombe à 1 m devant le joueur

// options.onHit(ennemi, estMort, { degats, zone, point }) est appelée à chaque ennemi touché (marqueur de touche, chiffre de dégâts).
// zone = 'tete' (x2) | 'torse' | 'jambes' (x0,7) : voir zones.js.
export function createWeapons(game, options = {}) {
  const canvas = game.renderer.domElement;

  // La caméra doit être dans la scène pour que l'arme (qui lui est attachée) s'affiche.
  if (!game.camera.parent) game.scene.add(game.camera);

  // --- Flash de tir : une petite boule lumineuse, partagée par toutes les armes ---
  const geoFlash = new THREE.SphereGeometry(0.035, 8, 8);
  const matFlash = new THREE.MeshBasicMaterial({
    color: 0xffd070, transparent: true, opacity: 0.9, depthWrite: false,
  });

  // Fabrique une arme en main : un support attaché à la caméra (qu'on montre, cache et fait reculer)
  // contenant l'apparence de l'arme et son flash, plus ses munitions.
  function creerArme(def, chargeur = def.tailleChargeur, reserve = def.reserveDepart) {
    const modele = new THREE.Group();
    const base = new THREE.Vector3(...POSITION_BOITE);
    modele.position.copy(base);
    modele.visible = false;
    const flash = new THREE.Mesh(geoFlash, matFlash);
    flash.position.set(...def.bouche);
    flash.visible = false;
    // Quand le vrai modèle est chargé : on le place devant la caméra et le flash va à sa bouche de canon.
    modele.add(
      creerVisuel(def, (reel, bouche) => {
        base.set(...(def.position ?? POSITION_MODELE));
        if (bouche) flash.position.set(bouche[0], bouche[1], bouche[2] - 0.02);
      }),
      flash
    );
    const mains = creerMains(THREE, def); // les bras gantés qui tiennent l'arme
    modele.add(mains.groupe);
    game.camera.add(modele);
    return { def, modele, flash, base, mains, chargeur, reserve, ouverture: 0 }; // ouverture : dispersion gagnée en tirant (radians)
  }

  // Les deux places d'armes. Les deux sont toujours remplies.
  const armes = ARMES_DEPART.map((def) => creerArme(def));
  let courante = 0;
  armes[courante].modele.visible = true;
  // Mains vides : deux poings gantés attachés à la caméra, visibles seulement quand les armes sont rangées
  const poings = creerMains(THREE, { mains: { droite: [0.2, -0.34, -0.42], gauche: [-0.2, -0.34, -0.42] } });
  poings.groupe.visible = false;
  game.camera.add(poings.groupe);

  // Remplace l'arme de la place `i` par `def` (avec ses munitions) et renvoie l'ancienne arme.
  function remplacerPlace(i, def, chargeur, reserve) {
    const ancienne = armes[i];
    game.camera.remove(ancienne.modele);
    const nouvelle = creerArme(def, chargeur, reserve);
    nouvelle.modele.visible = i === courante;
    armes[i] = nouvelle;
    if (i === courante) {
      recharge = 0; // un rechargement en cours est annulé
      delai = DELAI_CHANGEMENT;
      recul = 0;
      cacherFlash();
    }
    return ancienne;
  }

  // --- Armes posées au sol ---
  const pickups = createPickups(game);
  let invite = ''; // message affiché à l'écran quand une arme est à portée

  const effets = creerEffets(game); // traînées de tir et douilles
  const departTraceur = new THREE.Vector3();

  // --- Petites boules jaunes pour voir où le tir arrive ---
  const impacts = [];
  const geoImpact = new THREE.SphereGeometry(0.06, 8, 8);
  const matImpact = new THREE.MeshBasicMaterial({ color: 0xffdd33 });

  function marquerImpact(point) {
    const m = new THREE.Mesh(geoImpact, matImpact);
    m.position.copy(point);
    game.scene.add(m);
    impacts.push({ mesh: m, vie: DUREE_IMPACT });
  }

  let fovBase = game.camera.fov; // champ de vision normal (rétabli en sortant de la visée)
  let visee = false;   // clic droit maintenu : on vise
  let niveauVisee = 0; // 0 = normal, 1 = visée complète (transition douce)
  let enTrain = false; // clic gauche maintenu
  let clic = false;    // un clic vient d'être fait (pour les armes à un tir par clic)
  let delai = 0;
  let recul = 0;       // 1 juste après un tir, redescend vers 0
  let flashRestant = 0; // temps restant d'affichage du flash de tir
  let recharge = 0;    // temps restant de rechargement (0 = pas en train de recharger)
  const son = options.son ?? null;
  let sonVideJoue = false; // le « clic » d'arme vide ne se répète pas en boucle
  let rangee = false;  // armes rangées : mains vides (touche X), on court plus vite mais on ne tire pas
  let actif = true;    // faux quand le joueur est mort : plus de tir, de recharge ni de changement

  const verrouille = () => document.pointerLockElement === canvas;
  const arme = () => armes[courante];

  function demarrerRecharge() {
    const a = arme();
    if (recharge > 0 || a.chargeur === a.def.tailleChargeur || a.reserve === 0) return;
    recharge = a.def.dureeRecharge;
    son?.jouer('recharge');
  }

  function finirRecharge() {
    const a = arme();
    const prise = Math.min(a.def.tailleChargeur - a.chargeur, a.reserve);
    a.chargeur += prise;
    a.reserve -= prise;
  }

  function ranger(valeur) {
    if (rangee === valeur) return;
    rangee = valeur;
    recharge = 0; recul = 0; delai = DELAI_CHANGEMENT; visee = false; enTrain = false;
    cacherFlash();
    armes[courante].modele.visible = !rangee;
    poings.groupe.visible = rangee;
    son?.jouer('changement');
  }

  function changerArme(numero) {
    if (numero < 0 || numero >= armes.length) return;
    if (rangee) { // les armes étaient rangées : on sort celle demandée
      armes[courante].modele.visible = false;
      courante = numero;
      ranger(false);
      return;
    }
    if (numero === courante) return;
    armes[courante].modele.visible = false;
    courante = numero;
    armes[courante].modele.visible = true;
    son?.jouer('changement');
    recharge = 0; // changer d'arme annule un rechargement en cours
    delai = DELAI_CHANGEMENT;
    recul = 0;
    cacherFlash();
  }

  // Champ de vision de la caméra selon le niveau de visée (zoom plus ou moins fort selon l'arme).
  function appliquerFov() {
    if (fovBase === undefined) return;
    const fov = fovBase + ((arme().def.fovVisee ?? FOV_VISEE_DEFAUT) - fovBase) * niveauVisee;
    if (Math.abs(game.camera.fov - fov) < 1e-3) return;
    game.camera.fov = fov;
    game.camera.updateProjectionMatrix?.();
  }

  // Réserve maximum qu'on peut porter : 3 fois la réserve de départ de l'arme.
  const reserveMax = (a) => a.def.reserveDepart * 3;

  function cacherFlash() {
    flashRestant = 0;
    for (const a of armes) a.flash.visible = false;
  }

  // Où tombe l'arme lâchée : 1 m devant le joueur, sauf si c'est dans un mur (alors à ses pieds).
  const direction = new THREE.Vector3();
  function pointDeLacher() {
    const p = game.camera.position;
    game.camera.getWorldDirection(direction);
    const longueur = Math.hypot(direction.x, direction.z) || 1;
    const x = p.x + (direction.x / longueur) * DISTANCE_LACHER;
    const z = p.z + (direction.z / longueur) * DISTANCE_LACHER;
    const test = new THREE.Vector3(x, 0.5, z);
    const dansUnMur = game.world.colliders.some((b) => b.containsPoint(test));
    return dansUnMur ? { x: p.x, z: p.z } : { x, z };
  }

  // E : ramasse l'arme posée la plus proche.
  //  - même arme que l'une des nôtres : on prend seulement ses munitions ;
  //  - sinon : elle remplace l'arme en main, qui tombe par terre avec ses munitions.
  function ramasser() {
    const item = pickups.plusProche(game.camera.position.x, game.camera.position.z);
    if (!item) return;
    pickups.retirer(item);
    prendreArme(item.def, item.chargeur, item.reserve);
  }

  // Prend une arme (du sol ou d'une boîte de butin), en main sans la poser avant :
  //  - même arme que l'une des nôtres : on prend seulement ses munitions ;
  //  - sinon : elle remplace l'arme en main, qui tombe par terre avec ses munitions.
  function prendreArme(def, chargeur, reserve) {
    son?.jouer('ramasser');
    const possedee = armes.find((a) => a.def === def);
    if (possedee) {
      possedee.reserve += chargeur + reserve;
      return;
    }
    const ancienne = remplacerPlace(courante, def, chargeur, reserve);
    const { x, z } = pointDeLacher();
    pickups.poser(ancienne.def, ancienne.chargeur, ancienne.reserve, x, z);
    if (rangee) ranger(false); // on prend une arme : on la sort
  }

  // Le clic qui capture la souris ne tire pas : à ce moment elle n'est pas encore capturée.
  document.addEventListener('mousedown', (e) => {
    if (e.button === 0 && verrouille() && actif && !rangee) {
      enTrain = true;
      clic = true;
    }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) enTrain = false;
    if (e.button === 2) visee = false;
  });
  // Clic droit maintenu = viser. Pas de menu du navigateur pendant le jeu.
  document.addEventListener('mousedown', (e) => {
    if (e.button === 2 && verrouille() && actif && !rangee) visee = true;
  });
  document.addEventListener('contextmenu', (e) => {
    if (verrouille()) e.preventDefault();
  });
  window.addEventListener('blur', () => { visee = false; });
  document.addEventListener('keydown', (e) => {
    if (!verrouille() || !actif) return;
    if (e.code === 'KeyX') { ranger(!rangee); return; } // ranger / sortir l'arme
    if (e.code === 'KeyR' && !rangee) demarrerRecharge();
    if (options.clavierPris?.(e.code)) return; // une boîte de butin utilise E et les chiffres
    if (e.code === 'KeyE') ramasser();
    // Touches 1, 2... (la rangée de chiffres, quelle que soit la disposition du clavier)
    const m = /^Digit(\d)$/.exec(e.code);
    if (m) changerArme(Number(m[1]) - 1);
  });
  document.addEventListener('pointerlockchange', () => {
    if (!verrouille()) {
      enTrain = false;
      visee = false;
    }
  });

  function tir() {
    const a = arme();
    a.chargeur -= 1;
    son?.jouer('tir', { arme: a.def.nom, puissance: Math.min(1, a.def.degats / 100 + (a.def.plombs ? 0.4 : 0)), grave: a.def.plombs ? 0.9 : Math.min(1, a.def.degats / 100) });
    delai = a.def.delai;
    recul = 1;
    // Flash à la bouche du canon : taille un peu différente à chaque tir
    flashRestant = DUREE_FLASH;
    a.flash.scale.setScalar(0.7 + Math.random() * 0.8);
    a.flash.visible = true;
    if (!a.def.plombs) effets.douille(a.modele); // le fusil à pompe n'éjecte pas à chaque tir
    // Un tir = un ou plusieurs rayons (plombs). En visée, la dispersion est deux fois plus serrée.
    const plombs = a.def.plombs ?? 1;
    const dispersion = dispersionActuelle(a);
    const degatsParEnnemi = new Map(); // un ennemi touché par plusieurs plombs ne reçoit qu'un seul coup
    for (let i = 0; i < plombs; i++) {
      const impact = tirer(game, PORTEE, dispersion);
      if (!impact) continue;
      marquerImpact(impact.point);
      if (i < 3) { a.flash.getWorldPosition(departTraceur); effets.traceur(departTraceur, impact.point); } // traînée : au plus 3 par tir (fusil à pompe)
      if (impact.enemy) {
        const zone = zoneTouchee(impact.point.y - (impact.enemy.object3D?.position?.y ?? 0));
        const cumul = degatsParEnnemi.get(impact.enemy) ?? { total: 0, zone: null, point: impact.point };
        cumul.total += a.def.degats * MULTIPLICATEUR[zone];
        cumul.zone = pireZone(cumul.zone, zone);
        cumul.point = impact.point;
        degatsParEnnemi.set(impact.enemy, cumul);
      }
    }
    // Le cône s'ouvre à chaque tir (il se referme tout seul quand on arrête de tirer)
    if (a.def.dispersionParTir) {
      a.ouverture = Math.min(a.def.dispersionMax ?? Infinity, a.ouverture + a.def.dispersionParTir);
    }
    for (const [ennemi, { total, zone, point }] of degatsParEnnemi) {
      ennemi.takeDamage(total, { source: 'player', zone });
      options.onHit?.(ennemi, !ennemi.alive, { degats: total, zone, point });
    }
  }

  // --- Mouvement des mains : balancement en marchant, arme baissée en courant, glissade, rechargement ---
  let phase = 0;
  function animerMains(a, dt, v) {
    const m = options.mouvement?.() ?? {};
    const vit = m.auSol ? Math.min(1, (m.vitesse ?? 0) / 8) : 0;
    const amp = vit * (1 - 0.85 * v); // en visée, presque plus de balancement
    if (amp > 0.01) phase += dt * (m.court ? 12 : 8.5);
    let x = Math.cos(phase) * 0.012 * amp;
    let y = Math.sin(phase * 2) * 0.01 * amp;
    let rz = Math.cos(phase) * 0.03 * amp;
    let rx = 0;
    if (m.court) { y -= 0.025 * amp; rx -= 0.12 * amp; rz *= 1.6; } // en courant, l'arme est tenue plus bas, penchée
    if (m.glisse) { y -= 0.06; rz += 0.35; rx -= 0.1; }                // en glissade, elle bascule sur le côté
    if (m.grimpe) { const p = m.progresGrimpe ?? 0, bas = Math.min(1, p * 5, (1 - p) * 5); y -= 0.32 * bas; rx += 0.6 * bas; }  // en escaladant, l'arme plonge hors de vue (les deux mains sont au bord)
    // Rechargement : l'arme plonge, la main gauche descend vers la ceinture puis revient
    let gaucheY = 0;
    if (recharge > 0 && a === arme()) {
      const p = 1 - recharge / (a.def.dureeRecharge || 1);
      const plongee = Math.sin(p * Math.PI);
      y -= 0.12 * plongee; rx += 0.5 * plongee; rz -= 0.25 * plongee;
      gaucheY = -0.2 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
    }
    a.modele.position.x += x;
    a.modele.position.y += y;
    a.modele.rotation.x += rx;
    a.modele.rotation.z += rz;
    // Les mains elles-mêmes (étape 72) : elles bougent par rapport à l'arme, en plus du mouvement de l'arme.
    const D = a.mains.droite, G = a.mains.gauche;
    let dRx = 0, dRz = 0, dZ = 0, gRx = 0, gRz = 0, gX = 0, gZ = 0;
    const tirActuel = a === arme() ? recul * (1 - 0.5 * v) * Math.min(1.5, a.def.recul) : 0;
    dRx -= 0.1 * tirActuel; dZ += 0.008 * tirActuel;   // tir : le poignet de la main droite se cabre, la main serre la crosse
    gRx -= 0.05 * tirActuel; gZ += 0.012 * tirActuel;  // la main gauche encaisse le recul et recule un peu
    if (recharge > 0 && a === arme()) {
      const p = 1 - recharge / (a.def.dureeRecharge || 1);
      const fenetre = (d, f) => Math.max(0, Math.sin(Math.max(0, Math.min(1, (p - d) / (f - d))) * Math.PI)); // 0 -> 1 -> 0 entre les instants d et f
      const chargeur = fenetre(0.25, 0.7);   // la main gauche fait entrer le nouveau chargeur : petit coup vers le haut
      const armement = fenetre(0.78, 0.98);  // puis elle tire sur la culasse : va-et-vient vers l'arrière
      gRx += 0.35 * fenetre(0.05, 0.4) - 0.2 * chargeur;
      gZ += 0.07 * fenetre(0.05, 0.4) + 0.08 * armement;
      gX += 0.03 * fenetre(0.05, 0.4);
      dRz -= 0.18 * fenetre(0.1, 0.9); dRx -= 0.12 * fenetre(0.1, 0.9);   // la main droite tourne l'arme pendant que l'autre travaille
    }
    D.position.z = (D.userData.reposZ ?? D.position.z) + dZ;
    D.rotation.x = dRx; D.rotation.z = dRz;
    G.position.z = (G.userData.reposZ ?? G.position.z) + gZ;
    G.position.x = (G.userData.reposX ?? G.position.x) + gX;
    G.rotation.x = gRx; G.rotation.z = gRz;
    G.position.y = G.userData.reposY + gaucheY;
  }

  // Mains vides : les bras se balancent en alternance quand on marche ou court (comme un vrai sprint)
  let phasePoings = 0;
  function animerPoings(dt) {
    if (!rangee) return;
    const m = options.mouvement?.() ?? {};
    const amp = m.auSol ? Math.min(1, (m.vitesse ?? 0) / 8) : 0;
    if (amp > 0.01) phasePoings += dt * (m.court ? 13 : 9);
    const balance = Math.sin(phasePoings) * (m.court ? 0.2 : 0.11) * amp;
    const base = { droite: [0.2, -0.34, -0.42], gauche: [-0.2, -0.34, -0.42] };
    poings.droite.position.set(base.droite[0], base.droite[1] + Math.abs(Math.cos(phasePoings)) * 0.03 * amp, base.droite[2] + balance);
    poings.gauche.position.set(base.gauche[0], base.gauche[1] + Math.abs(Math.sin(phasePoings)) * 0.03 * amp, base.gauche[2] - balance);
    if (m.glisse) { poings.droite.position.y -= 0.05; poings.gauche.position.y -= 0.05; }
  }

  // Écart maximum du prochain tir (radians) : base + ouverture due aux tirs précédents, deux fois plus serré en visée.
  function dispersionActuelle(a) {
    return ((a.def.dispersion ?? 0) + a.ouverture) * (1 - 0.5 * niveauVisee);
  }

  return {
    listePickups: () => pickups.liste(),
    prendreArme,
    ranger, // ranger(true) : mains vides ; ranger(false) : sortir l'arme
    // Pour le sac : [{ nom, chargeur, reserve, courante }]
    listeArmes: () => armes.map((a, i) => ({ nom: a.def.nom, chargeur: a.chargeur, reserve: a.reserve, courante: i === courante })),
    // Nouveau champ de vision normal (réglage du joueur) ; appliqué tout de suite si on ne vise pas.
    setFovBase(v) {
      fovBase = v;
      if (niveauVisee === 0) appliquerFov();
    },
    setActif(valeur) {
      actif = valeur;
      if (!valeur) {
        enTrain = false;
        clic = false;
        recharge = 0;
        visee = false;
      }
    },
    // Réapparition : armes de départ avec munitions pleines, arme 1 en main, armes du sol remises en place.
    reset() {
      rangee = false; poings.groupe.visible = false;
      ARMES_DEPART.forEach((def, i) => {
        if (armes[i].def === def) {
          armes[i].chargeur = def.tailleChargeur;
          armes[i].reserve = def.reserveDepart;
          armes[i].ouverture = 0;
        } else {
          remplacerPlace(i, def, def.tailleChargeur, def.reserveDepart);
        }
      });
      armes[courante].modele.visible = false;
      courante = 0;
      armes[courante].modele.visible = true;
      pickups.reset();
      invite = '';
      cacherFlash();
      recharge = 0;
      delai = 0;
      recul = 0;
      enTrain = false;
      clic = false;
      visee = false;
      niveauVisee = 0;
      appliquerFov();
    },

    // Une caisse de munitions donne la moitié de la réserve de départ à chacune des armes portées.
    peutRecevoirMunitions: () => armes.some((a) => a.reserve < reserveMax(a)),
    ajouterMunitions() {
      let ajoute = false;
      for (const a of armes) {
        const avant = a.reserve;
        a.reserve = Math.min(reserveMax(a), a.reserve + Math.ceil(a.def.reserveDepart / 2));
        if (a.reserve > avant) ajoute = true;
      }
      return ajoute;
    },

    getState: () => ({
      noms: armes.map((a) => a.def.nom), // noms des 2 armes portées (pour la barre d'armes)
      index: courante, // numéro de l'arme en main (0 = première)
      nom: arme().def.nom,
      chargeur: arme().chargeur,
      reserve: arme().reserve,
      rechargement: recharge > 0,
      rangee, // true = mains vides
      progressionRecharge: recharge > 0 ? 1 - recharge / (arme().def.dureeRecharge || 1) : 0, // 0 -> 1 pendant le rechargement (cercle au centre)
      armes: armes.map((a) => ({ nom: a.def.nom, chargeur: a.chargeur, reserve: a.reserve, tailleChargeur: a.def.tailleChargeur })),
      visee: niveauVisee, // 0 = normal, 1 = en pleine visée (pour le viseur)
      lunette: arme().def.lunette ? niveauVisee : 0, // > 0 : le HUD dessine la lunette (sniper)
      dispersion: dispersionActuelle(arme()), // écart du prochain tir en radians (le viseur s'ouvre avec)
      invite,          // ex. « E : ramasser Fusil à pompe » (vide si rien à portée)
    }),

    update(dt) {
      delai = Math.max(0, delai - dt);
      const a = arme();
      // Les cônes de dispersion se referment peu à peu
      for (const x of armes) {
        if (x.ouverture > 0) x.ouverture = Math.max(0, x.ouverture - (x.def.dispersionRetour ?? 0) * dt);
      }

      if (recharge > 0) {
        recharge -= dt;
        if (recharge <= 0) {
          recharge = 0;
          finirRecharge();
        }
      } else if (actif && !rangee && verrouille() && delai === 0 && !options.mouvement?.().grimpe) {
        const veutTirer = a.def.automatique ? enTrain : clic;
        if (veutTirer) {
          if (a.chargeur > 0) tir();
          else if (a.reserve === 0) { if (!sonVideJoue) { son?.jouer('vide'); sonVideJoue = true; } }
          else demarrerRecharge(); // chargeur vide : on recharge tout seul
        }
      }
      if (!enTrain && !clic) sonVideJoue = false;
      clic = false; // un clic ne compte que pour l'image où il a lieu

      // Armes au sol : elles tournent ; si l'une est à portée, on l'indique à l'écran
      pickups.update(dt);
      const proche = actif ? pickups.plusProche(game.camera.position.x, game.camera.position.z) : null;
      if (!proche) invite = '';
      else if (armes.some((x) => x.def === proche.def)) invite = 'E : prendre les munitions (' + proche.def.nom + ')';
      else invite = 'E : ramasser ' + proche.def.nom;

      // Le flash s'éteint très vite
      if (flashRestant > 0) {
        flashRestant -= dt;
        if (flashRestant <= 0) a.flash.visible = false;
      }

      // Visée : transition douce, zoom de la caméra, arme ramenée au centre de l'écran
      const cible = visee && actif && !rangee ? 1 : 0;
      const pas = VITESSE_VISEE * dt;
      niveauVisee += Math.max(-pas, Math.min(pas, cible - niveauVisee));
      appliquerFov();
      const v = niveauVisee;
      // Arme à lunette en pleine visée : on regarde à travers la lunette (dessinée par le HUD), l'arme disparaît
      a.modele.visible = !rangee && !(a.def.lunette && v > 0.85);
      // Position de l'arme en visée : au centre (x = 0), un peu plus haut. `positionVisee` dans la
      // définition de l'arme peut la régler à la main ([droite, haut, devant]).
      const pv = a.def.positionVisee ?? [0, a.base.y + 0.07, a.base.z + 0.05];

      // Petit mouvement de recul de l'arme (deux fois plus faible en visée)
      recul = Math.max(0, recul - dt * 8);
      const reculEffectif = recul * (1 - 0.5 * v);
      a.modele.position.set(
        a.base.x + (pv[0] - a.base.x) * v,
        a.base.y + (pv[1] - a.base.y) * v,
        a.base.z + (pv[2] - a.base.z) * v + reculEffectif * 0.08 * a.def.recul
      );
      a.modele.rotation.x = reculEffectif * 0.15 * a.def.recul;
      a.modele.rotation.z = 0;
      animerMains(a, dt, v);
      animerPoings(dt);

      effets.update(dt);
      // Les impacts disparaissent vite
      for (let i = impacts.length - 1; i >= 0; i--) {
        impacts[i].vie -= dt;
        if (impacts[i].vie <= 0) {
          game.scene.remove(impacts[i].mesh);
          impacts.splice(i, 1);
        }
      }
    },
  };
}
