// Armes (Claude A). Étape 5 : l'arme simple a maintenant des munitions et se recharge.
import * as THREE from 'three';
import { tirer } from './hitscan.js';

const DEGATS = 25;
const DELAI_ENTRE_TIRS = 0.2; // secondes (5 tirs par seconde en maintenant le clic)
const PORTEE = 100;           // mètres
const DUREE_IMPACT = 0.3;     // secondes
const TAILLE_CHARGEUR = 12;
const RESERVE_DEPART = 36;
const DUREE_RECHARGE = 1.5;   // secondes

export function createWeapons(game) {
  const canvas = game.renderer.domElement;

  // La caméra doit être dans la scène pour que l'arme (qui lui est attachée) s'affiche.
  if (!game.camera.parent) game.scene.add(game.camera);

  // --- L'arme : deux boîtes (corps + canon), à remplacer plus tard par un modèle OBJ ---
  const arme = new THREE.Group();
  const matiere = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.35), matiere);
  const canon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.3), matiere);
  canon.position.set(0, 0.03, -0.3);
  arme.add(corps, canon);
  const BASE = new THREE.Vector3(0.22, -0.2, -0.5);
  arme.position.copy(BASE);
  game.camera.add(arme);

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
  let delai = 0;
  let recul = 0;       // 1 juste après un tir, redescend vers 0
  let chargeur = TAILLE_CHARGEUR;
  let reserve = RESERVE_DEPART;
  let recharge = 0;    // temps restant de rechargement (0 = pas en train de recharger)

  const verrouille = () => document.pointerLockElement === canvas;

  function demarrerRecharge() {
    if (recharge > 0 || chargeur === TAILLE_CHARGEUR || reserve === 0) return;
    recharge = DUREE_RECHARGE;
  }

  function finirRecharge() {
    const prise = Math.min(TAILLE_CHARGEUR - chargeur, reserve);
    chargeur += prise;
    reserve -= prise;
  }

  // Le clic qui capture la souris ne tire pas : à ce moment elle n'est pas encore capturée.
  document.addEventListener('mousedown', (e) => {
    if (e.button === 0 && verrouille()) enTrain = true;
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) enTrain = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && verrouille()) demarrerRecharge();
  });
  document.addEventListener('pointerlockchange', () => {
    if (!verrouille()) enTrain = false;
  });

  function tir() {
    chargeur -= 1;
    delai = DELAI_ENTRE_TIRS;
    recul = 1;
    const impact = tirer(game, PORTEE);
    if (!impact) return;
    marquerImpact(impact.point);
    if (impact.enemy) impact.enemy.takeDamage(DEGATS, { source: 'player' });
  }

  return {
    getState: () => ({ chargeur, reserve, rechargement: recharge > 0 }),

    update(dt) {
      delai = Math.max(0, delai - dt);

      if (recharge > 0) {
        recharge -= dt;
        if (recharge <= 0) {
          recharge = 0;
          finirRecharge();
        }
      } else if (enTrain && verrouille() && delai === 0) {
        if (chargeur > 0) tir();
        else demarrerRecharge(); // chargeur vide : on recharge tout seul
      }

      // Petit mouvement de recul de l'arme
      recul = Math.max(0, recul - dt * 8);
      arme.position.set(BASE.x, BASE.y, BASE.z + recul * 0.08);
      arme.rotation.x = recul * 0.15;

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
