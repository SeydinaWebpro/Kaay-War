// Boîtes de butin (Claude A). Quand un ennemi meurt, il laisse une boîte avec ce qu'il portait : son arme, parfois des
// munitions et des kits. Les caisses larguées par l'avion de B s'ouvrent de la même façon (leur contenu est transféré dans
// une boîte au même endroit). L'affichage est le menu d'objets (src/player/menu-objets.js).
//
// Un objet de la boîte : { type: 'arme', def, chargeur, reserve }
//                      | { type: 'soin', pv, quantite } | { type: 'munitions', variante, quantite } | { type: 'grenade', quantite }
import * as THREE from 'three';
import { loadModel } from '../world/models.js';
import { ARMES } from '../weapons/definitions.js';

const RAYON_OUVERTURE = 2.2; // mètres : à quelle distance on peut ouvrir une boîte
const RAYON_CAISSE = 3;      // mètres : idem pour une caisse larguée
const DUREE_VIE = 120;       // secondes avant qu'une boîte oubliée disparaisse
const DUREE_CAISSE = 900;    // une caisse larguée, à moitié vidée, reste plus longtemps
const MAX_BOITES = 14;       // les plus anciennes disparaissent d'abord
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

// Les caisses de B (kit_medical, munitions_fusil, grenade…) vers les objets du jeu
export function convertirObjetLargage(o) {
  const q = Math.max(1, o.quantite ?? 1);
  if (o.type === 'kit_medical') return { type: 'soin', quantite: q };
  if (typeof o.type === 'string' && o.type.startsWith('munitions')) return { type: 'munitions', variante: o.type.replace('munitions_', ''), quantite: q };
  if (o.type === 'grenade') return { type: 'grenade', quantite: q };
  if (typeof o.type === 'string' && o.type.startsWith('gilet')) return { type: 'gilet', quantite: 1, valeur: o.valeur ?? 100 };
  return null;
}

export function createButin(game, { son } = {}) {
  const boites = []; // { objet, x, z, contenu, age, duree }

  function tirerArme() {
    const total = POIDS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < ARMES.length; i++) {
      r -= POIDS[i] ?? 1;
      if (r <= 0) return ARMES[i];
    }
    return ARMES[0];
  }

  // Ce que portait l'ennemi : toujours une arme, et parfois munitions / kits
  function fabriquerContenu() {
    const def = tirerArme();
    const contenu = [{
      type: 'arme', def,
      chargeur: Math.max(1, Math.floor(def.tailleChargeur * (0.3 + Math.random() * 0.7))),
      reserve: Math.floor(def.reserveDepart * (0.3 + Math.random() * 0.5)),
    }];
    if (Math.random() < 0.6) contenu.push({ type: 'munitions', variante: 'sac', quantite: 1 });
    if (Math.random() < 0.35) contenu.push({ type: 'soin', quantite: 1 });
    if (Math.random() < 0.25) contenu.push({ type: 'grenade', quantite: 1 + Math.floor(Math.random() * 2) });
    if (Math.random() < 0.15) contenu.push({ type: 'gilet', quantite: 1, valeur: 100 });
    return contenu;
  }

  function retirerBoite(b) {
    const i = boites.indexOf(b);
    if (i >= 0) boites.splice(i, 1);
    game.scene.remove(b.objet);
  }

  function poser(x, z, contenu = fabriquerContenu(), { duree = DUREE_VIE } = {}) {
    const objet = creerBoiteSimple();
    const sol = game.world?.groundHeightAt ? game.world.groundHeightAt(x, z, 0) : 0;
    objet.position.set(x, Number.isFinite(sol) ? sol : 0, z);
    objet.rotation.y = Math.random() * Math.PI * 2;
    game.scene.add(objet);
    const b = { objet, x, z, contenu, age: 0, duree };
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

  function boiteProche(x, z, rayon = RAYON_OUVERTURE) {
    let meilleure = null, md = rayon;
    for (const b of boites) {
      const d = Math.hypot(b.x - x, b.z - z);
      if (d <= md) { md = d; meilleure = b; }
    }
    return meilleure;
  }

  const largages = () => game.world?.largages ?? null;
  const caisseProche = (x, z) => largages()?.caisseProche?.(x, z, RAYON_CAISSE) ?? null;

  // Ce qu'on peut ouvrir ici : une boîte de butin, sinon une caisse larguée
  function cible(x, z) {
    const b = boiteProche(x, z);
    if (b) return { genre: 'boite', boite: b };
    const c = caisseProche(x, z);
    return c ? { genre: 'caisse', caisse: c } : null;
  }

  // Ouvre la cible et renvoie la boîte à afficher (une caisse larguée est transférée dans une boîte au même endroit)
  function ouvrir(x, z) {
    const c = cible(x, z);
    if (!c) return null;
    if (c.genre === 'boite') return c.boite;
    const objets = (largages().ouvrir(c.caisse) ?? []).map(convertirObjetLargage).filter(Boolean);
    return poser(c.caisse.x, c.caisse.z, objets, { duree: DUREE_CAISSE });
  }

  // Ajoute un objet dans une boîte (les piles du même genre s'additionnent)
  function ajouter(b, objet) {
    if (objet.type !== 'arme' && objet.type !== 'gilet') { // un gilet n'est pas empilé : chacun a son niveau
      const meme = b.contenu.find((o) => o.type === objet.type && (o.variante ?? '') === (objet.variante ?? ''));
      if (meme) { meme.quantite = (meme.quantite ?? 1) + (objet.quantite ?? 1); return; }
    }
    b.contenu.push({ ...objet });
  }

  // Retire un objet vide ou une pile épuisée ; la boîte disparaît quand elle est vide
  function nettoyer(b) {
    b.contenu = b.contenu.filter((o) => o.type === 'arme' || (o.quantite ?? 1) > 0);
    if (b.contenu.length === 0) retirerBoite(b);
  }

  return {
    poser, ouvrir, cible, ajouter, nettoyer, retirerBoite, boiteProche,
    liste: () => boites.map((b) => ({ x: b.x, z: b.z, nb: b.contenu.length })),
    existe: (b) => boites.includes(b),
    // Le clavier (E) appartient au butin quand une boîte ou une caisse est à portée de main
    clavierPris: (x, z) => !!cible(x, z),
    // Texte à afficher à l'écran quand on peut ouvrir quelque chose (vide sinon)
    invite(x, z) {
      const c = cible(x, z);
      if (!c) return '';
      return c.genre === 'caisse' ? 'E : ouvrir la caisse larguée' : 'E : ouvrir la boîte de butin';
    },
    update(dt) {
      for (const b of [...boites]) {
        b.age += dt;
        if (b.age > b.duree) retirerBoite(b);
      }
    },
    reset() { for (const b of [...boites]) retirerBoite(b); },
  };
}
