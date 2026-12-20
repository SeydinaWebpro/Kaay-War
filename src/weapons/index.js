// Armes (Claude A). Étape 12 : vrais modèles 3D en main (repli sur des boîtes si le fichier est absent) et flash de tir.
// Deux armes (voir definitions.js), changement avec 1 et 2, liste donnée à l'interface.
import * as THREE from 'three';
import { tirer } from './hitscan.js';
import { ARMES } from './definitions.js';
import { loadModel, MODELS } from '../world/models.js';

const PORTEE = 100;        // mètres
const DUREE_IMPACT = 0.3;  // secondes
const DELAI_CHANGEMENT = 0.25; // temps avant de pouvoir tirer après un changement d'arme
const DUREE_FLASH = 0.05;  // secondes d'affichage du flash à la bouche du canon
const POSITION_BOITE = [0.22, -0.2, -0.5]; // où se place la forme en boîtes (repli)
const POSITION_MODELE = [0.2, -0.2, -0.6]; // où se place un vrai modèle (sauf `position` dans la définition)

// options.onHit(ennemi, estMort) est appelée à chaque ennemi touché (pour le marqueur de touche).
export function createWeapons(game, options = {}) {
  const canvas = game.renderer.domElement;

  // La caméra doit être dans la scène pour que l'arme (qui lui est attachée) s'affiche.
  if (!game.camera.parent) game.scene.add(game.camera);

  // --- Flash de tir : une petite boule lumineuse, partagée par toutes les armes ---
  const geoFlash = new THREE.SphereGeometry(0.035, 8, 8);
  const matFlash = new THREE.MeshBasicMaterial({
    color: 0xffd070, transparent: true, opacity: 0.9, depthWrite: false,
  });

  // --- Les armes : un support (attaché à la caméra) contenant la forme de l'arme et son flash ---
  // Au départ la forme est une boîte ; si le vrai modèle se charge, il la remplace.
  const armes = ARMES.map((def) => {
    const modele = new THREE.Group(); // le support : c'est lui qu'on montre, cache et fait reculer
    const base = new THREE.Vector3(...POSITION_BOITE);
    modele.position.copy(base);
    modele.visible = false;
    const boite = def.creerModele();
    modele.add(boite);
    const flash = new THREE.Mesh(geoFlash, matFlash);
    flash.position.set(...def.bouche);
    flash.visible = false;
    modele.add(flash);
    game.camera.add(modele);

    const arme = { def, modele, flash, base, chargeur: def.tailleChargeur, reserve: def.reserveDepart };
    if (def.modeleId) chargerVraiModele(arme, boite);
    return arme;
  });

  // Charge le vrai modèle (en arrière-plan) et remplace la boîte. Si le fichier est absent, on garde la boîte.
  function chargerVraiModele(arme, boite) {
    const id = arme.def.modeleId;
    loadModel(id)
      .then((reel) => {
        // L'arme est collée à la caméra : on évite qu'elle disparaisse si son centre sort de l'écran.
        reel.traverse((o) => { o.frustumCulled = false; });
        arme.modele.remove(boite);
        arme.modele.add(reel);
        arme.base.set(...(arme.def.position ?? POSITION_MODELE));
        const bouche = MODELS[id]?.muzzle;
        if (bouche) arme.flash.position.set(bouche[0], bouche[1], bouche[2] - 0.02);
      })
      .catch((erreur) => {
        console.info(`Modèle d'arme « ${id} » absent ou illisible (on garde la boîte) :`, erreur.message);
      });
  }
  const noms = armes.map((a) => a.def.nom);
  let courante = 0;
  armes[courante].modele.visible = true;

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

  let enTrain = false; // clic gauche maintenu
  let clic = false;    // un clic vient d'être fait (pour les armes à un tir par clic)
  let delai = 0;
  let recul = 0;       // 1 juste après un tir, redescend vers 0
  let flashRestant = 0; // temps restant d'affichage du flash de tir
  let recharge = 0;    // temps restant de rechargement (0 = pas en train de recharger)
  let actif = true;    // faux quand le joueur est mort : plus de tir, de recharge ni de changement

  const verrouille = () => document.pointerLockElement === canvas;
  const arme = () => armes[courante];

  function demarrerRecharge() {
    const a = arme();
    if (recharge > 0 || a.chargeur === a.def.tailleChargeur || a.reserve === 0) return;
    recharge = a.def.dureeRecharge;
  }

  function finirRecharge() {
    const a = arme();
    const prise = Math.min(a.def.tailleChargeur - a.chargeur, a.reserve);
    a.chargeur += prise;
    a.reserve -= prise;
  }

  function changerArme(numero) {
    if (numero === courante || numero < 0 || numero >= armes.length) return;
    armes[courante].modele.visible = false;
    courante = numero;
    armes[courante].modele.visible = true;
    recharge = 0; // changer d'arme annule un rechargement en cours
    delai = DELAI_CHANGEMENT;
    recul = 0;
    cacherFlash();
  }

  function cacherFlash() {
    flashRestant = 0;
    for (const a of armes) a.flash.visible = false;
  }

  // Le clic qui capture la souris ne tire pas : à ce moment elle n'est pas encore capturée.
  document.addEventListener('mousedown', (e) => {
    if (e.button === 0 && verrouille() && actif) {
      enTrain = true;
      clic = true;
    }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) enTrain = false;
  });
  document.addEventListener('keydown', (e) => {
    if (!verrouille() || !actif) return;
    if (e.code === 'KeyR') demarrerRecharge();
    // Touches 1, 2... (la rangée de chiffres, quelle que soit la disposition du clavier)
    const m = /^Digit(\d)$/.exec(e.code);
    if (m) changerArme(Number(m[1]) - 1);
  });
  document.addEventListener('pointerlockchange', () => {
    if (!verrouille()) enTrain = false;
  });

  function tir() {
    const a = arme();
    a.chargeur -= 1;
    delai = a.def.delai;
    recul = 1;
    // Flash à la bouche du canon : taille et angle un peu différents à chaque tir
    flashRestant = DUREE_FLASH;
    a.flash.scale.setScalar(0.7 + Math.random() * 0.8);
    a.flash.visible = true;
    const impact = tirer(game, PORTEE);
    if (!impact) return;
    marquerImpact(impact.point);
    if (impact.enemy) {
      impact.enemy.takeDamage(a.def.degats, { source: 'player' });
      options.onHit?.(impact.enemy, !impact.enemy.alive);
    }
  }

  return {
    setActif(valeur) {
      actif = valeur;
      if (!valeur) {
        enTrain = false;
        clic = false;
        recharge = 0;
      }
    },
    // Munitions pleines et pistolet en main (réapparition).
    reset() {
      for (const a of armes) {
        a.chargeur = a.def.tailleChargeur;
        a.reserve = a.def.reserveDepart;
      }
      armes[courante].modele.visible = false;
      courante = 0;
      armes[courante].modele.visible = true;
      cacherFlash();
      recharge = 0;
      delai = 0;
      recul = 0;
      enTrain = false;
      clic = false;
    },

    getState: () => ({
      noms,            // noms de toutes les armes (pour la barre d'armes)
      index: courante, // numéro de l'arme en main (0 = première)
      nom: arme().def.nom,
      chargeur: arme().chargeur,
      reserve: arme().reserve,
      rechargement: recharge > 0,
    }),

    update(dt) {
      delai = Math.max(0, delai - dt);
      const a = arme();

      if (recharge > 0) {
        recharge -= dt;
        if (recharge <= 0) {
          recharge = 0;
          finirRecharge();
        }
      } else if (actif && verrouille() && delai === 0) {
        const veutTirer = a.def.automatique ? enTrain : clic;
        if (veutTirer) {
          if (a.chargeur > 0) tir();
          else demarrerRecharge(); // chargeur vide : on recharge tout seul
        }
      }
      clic = false; // un clic ne compte que pour l'image où il a lieu

      // Le flash s'éteint très vite
      if (flashRestant > 0) {
        flashRestant -= dt;
        if (flashRestant <= 0) a.flash.visible = false;
      }

      // Petit mouvement de recul de l'arme
      recul = Math.max(0, recul - dt * 8);
      a.modele.position.set(a.base.x, a.base.y, a.base.z + recul * 0.08 * a.def.recul);
      a.modele.rotation.x = recul * 0.15 * a.def.recul;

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
