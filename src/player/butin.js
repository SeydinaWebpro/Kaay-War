// Boîtes de butin (Claude A). Quand un ennemi meurt, il laisse une boîte avec ce qu'il portait :
// son arme, parfois des munitions et une trousse de soins. On s'approche, E ouvre la boîte,
// puis les touches 1, 2, 3… prennent chaque objet. E referme. La boîte disparaît quand elle est vide
// ou après un certain temps.
import * as THREE from 'three';
import { loadModel } from '../world/models.js';
import { ARMES } from '../weapons/definitions.js';

const RAYON_OUVERTURE = 2.2; // mètres : à quelle distance on peut ouvrir la boîte
const RAYON_FERMETURE = 3.6; // si on s'éloigne plus que ça, la boîte se referme toute seule
const DUREE_VIE = 120;       // secondes avant qu'une boîte oubliée disparaisse
const MAX_BOITES = 12;       // les plus anciennes disparaissent d'abord
const SOIN = 30;             // points de vie rendus par la trousse du butin
// Plus le poids est grand, plus l'arme est fréquente chez les ennemis (même ordre que ARMES)
const POIDS = [3, 3, 3, 2, 2, 1, 1, 2, 1, 2, 1];

const matBoite = new THREE.MeshStandardMaterial({ color: 0x8a5a1c });
const matBande = new THREE.MeshStandardMaterial({ color: 0xffb21e, emissive: 0x553300 });

function creerBoiteSimple() {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.5), matBoite);
  corps.position.y = 0.225;
  const bande = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.47, 0.52), matBande);
  bande.position.y = 0.235;
  g.add(corps, bande);
  return g;
}

export function createButin(game, { prendreArme, ajouterLot, ajouterKit, son } = {}) {
  const boites = []; // { objet, x, z, contenu: [{ type, ... }], age }
  let ouverte = null;

  // --- Panneau d'affichage ---
  const panneau = document.createElement('div');
  panneau.style.cssText =
    'position:fixed;left:50%;top:58%;transform:translateX(-50%);z-index:40;display:none;min-width:260px;padding:12px 18px;' +
    'background:rgba(0,0,0,0.72);color:#fff;font:15px sans-serif;border:2px solid #ffb21e;border-radius:8px;pointer-events:none;';
  document.body.append(panneau);

  function tirerArme() {
    const total = POIDS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < ARMES.length; i++) {
      r -= POIDS[i] ?? 1;
      if (r <= 0) return ARMES[i];
    }
    return ARMES[0];
  }

  // Ce que portait l'ennemi : toujours une arme, et parfois munitions / soins
  function fabriquerContenu() {
    const def = tirerArme();
    const contenu = [{
      type: 'arme', def,
      chargeur: Math.max(1, Math.floor(def.tailleChargeur * (0.3 + Math.random() * 0.7))),
      reserve: Math.floor(def.reserveDepart * (0.3 + Math.random() * 0.5)),
    }];
    if (Math.random() < 0.6) contenu.push({ type: 'munitions' });
    if (Math.random() < 0.35) contenu.push({ type: 'soin', pv: SOIN });
    return contenu;
  }

  const libelle = (o) =>
    o.type === 'arme' ? `${o.def.nom}  (${o.chargeur} / ${o.reserve})` :
    o.type === 'munitions' ? 'Lot de munitions (pour le sac)' : `Kit médical (+${o.pv}, pour le sac)`;

  function afficher() {
    if (!ouverte) { panneau.style.display = 'none'; return; }
    panneau.style.display = 'block';
    panneau.replaceChildren();
    const t = document.createElement('div');
    t.textContent = 'Butin';
    t.style.cssText = 'font-weight:bold;color:#ffb21e;margin-bottom:6px;';
    panneau.append(t);
    ouverte.contenu.forEach((o, i) => {
      const l = document.createElement('div');
      l.textContent = `${i + 1} — ${libelle(o)}`;
      panneau.append(l);
    });
    const aide = document.createElement('div');
    aide.textContent = 'E : fermer';
    aide.style.cssText = 'opacity:0.7;font-size:12px;margin-top:6px;';
    panneau.append(aide);
  }

  function retirerBoite(b) {
    const i = boites.indexOf(b);
    if (i >= 0) boites.splice(i, 1);
    game.scene.remove(b.objet);
    if (ouverte === b) { ouverte = null; afficher(); }
  }

  function poser(x, z, contenu = fabriquerContenu()) {
    const objet = creerBoiteSimple();
    const sol = game.world?.groundHeightAt ? game.world.groundHeightAt(x, z, 0) : 0;
    objet.position.set(x, Number.isFinite(sol) ? sol : 0, z);
    objet.rotation.y = Math.random() * Math.PI * 2;
    game.scene.add(objet);
    const b = { objet, x, z, contenu, age: 0 };
    boites.push(b);
    // Le vrai modèle (caisse de ravitaillement de B) remplace la boîte s'il est présent sur ce PC
    loadModel('supply_drop_crate').then((m) => {
      if (!boites.includes(b)) return;
      m.traverse((o) => { o.frustumCulled = false; });
      while (objet.children.length) objet.remove(objet.children[0]);
      objet.add(m);
    }).catch(() => { /* on garde la boîte simple */ });
    while (boites.length > MAX_BOITES) retirerBoite(boites[0]);
    return b;
  }

  // Un ennemi meurt : une boîte apparaît à ses pieds
  game.events?.on?.('enemy:killed', ({ enemy }) => {
    const p = enemy?.object3D?.position;
    if (p) poser(p.x, p.z);
  });

  function plusProche(x, z, rayon = RAYON_OUVERTURE) {
    let meilleure = null, md = rayon;
    for (const b of boites) {
      const d = Math.hypot(b.x - x, b.z - z);
      if (d <= md) { md = d; meilleure = b; }
    }
    return meilleure;
  }

  function prendre(i) {
    if (!ouverte) return false;
    const o = ouverte.contenu[i];
    if (!o) return false;
    // Kits et munitions vont dans le sac ; si le sac est plein, l'objet reste dans la boîte
    if (o.type === 'arme') prendreArme?.(o.def, o.chargeur, o.reserve);
    else if (o.type === 'munitions') { if (ajouterLot && !ajouterLot()) return false; }
    else if (o.type === 'soin') { if (ajouterKit && !ajouterKit()) return false; }
    ouverte.contenu.splice(i, 1);
    son?.jouer('ramasser');
    if (ouverte.contenu.length === 0) retirerBoite(ouverte);
    else afficher();
    return true;
  }

  function fermer() { ouverte = null; afficher(); }

  // E : ouvre la boîte la plus proche, ou referme celle qui est ouverte
  function basculer(x, z) {
    if (ouverte) { fermer(); return true; }
    const b = plusProche(x, z);
    if (!b) return false;
    ouverte = b;
    son?.jouer('ramasser');
    afficher();
    return true;
  }

  // Touches : tant que le panneau est ouvert, 1-9 prennent les objets et E referme ; le reste du jeu n'y touche pas.
  document.addEventListener('keydown', (e) => {
    if (!ouverte) return;
    const m = /^Digit(\d)$/.exec(e.code);
    if (m) prendre(Number(m[1]) - 1);
  });

  return {
    poser, plusProche, prendre, basculer, fermer,
    estOuverte: () => !!ouverte,
    liste: () => boites.map((b) => ({ x: b.x, z: b.z, nb: b.contenu.length })),
    contenuOuvert: () => (ouverte ? ouverte.contenu.slice() : null),
    // Le clavier (1-9, E) appartient au butin quand le panneau est ouvert ou qu'une boîte est à portée de main
    clavierPris: (x, z) => !!ouverte || !!plusProche(x, z),
    // Texte à afficher à l'écran quand une boîte est à portée (vide sinon)
    invite(x, z) {
      if (ouverte) return '';
      return plusProche(x, z) ? 'E : ouvrir la boîte de butin' : '';
    },
    update(dt, x, z) {
      for (const b of [...boites]) {
        b.age += dt;
        if (b.age > DUREE_VIE) retirerBoite(b);
      }
      if (ouverte && Math.hypot(ouverte.x - x, ouverte.z - z) > RAYON_FERMETURE) fermer();
    },
    reset() { for (const b of [...boites]) retirerBoite(b); ouverte = null; afficher(); },
  };
}
