// Les largages de caisses (Claude B). Toutes les 60 s, l'avion traverse le ciel et lâche une grosse caisse en parachute ;
// un fumigène rouge sort de la caisse jusqu'au sol. La caisse n'existe (et n'apparaît sur la carte) qu'à partir du largage.
// Utilisation (modes de jeu, Claude C) :
//   game.world.largages.demarrer({ premier: 15, intervalle: 60 });   // le 1er avion passe dans 15 s, puis toutes les 60 s
//   game.world.largages.arreter();
// Le joueur (Claude A) :
//   const c = game.world.largages.caisseProche(x, z, 3);              // une caisse posée à moins de 3 m, ou null
//   const objets = game.world.largages.ouvrir(c);                     // [{ type, quantite }, ...] ; la caisse est alors vide
//   game.world.largages.positions()                                   // [{ x, z, ouverte, posee }] pour la grande carte (M)
// Types d'objets : 'kit_medical', 'munitions_fusil', 'munitions_pistolet', 'munitions_pompe', 'grenade'.
// Pour tester sans mode de jeu : ajouter ?largage=1 à l'adresse (premier avion après 10 s).
import * as THREE from 'three';

const CAISSE = [2.4, 1.9, 2.4];   // largeur, hauteur, profondeur en mètres (grosse caisse, comme celle de l'image)
const HAUTEUR_LACHER = 170;
const VITESSE_CHUTE = 7;          // m/s sous le parachute
const FUMEE_VIE = 6;              // durée de vie d'une bouffée de fumée (s)
const FUMEE_APRES_OUVERTURE = 25; // la fumée continue un peu après l'ouverture
const NB_FUMEE = 36;              // bouffées par caisse

function tirer(rand) { return rand; }

export function createLargages(game, avion, colliders, collision, hauteurSol = () => 0) { // hauteurSol(x, z) : altitude du terrain (collines)
  const scene = game.scene;
  const caisses = [];
  const options = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
  let actif = false, compte = 0, intervalle = 60, aLache = false, cibleT = 0.5;

  // --- matières ---
  const bois = new THREE.MeshStandardMaterial({ color: 0x9a2c1a, roughness: 0.85 });   // planches rouille (image caisse_largage.jpg)
  new THREE.TextureLoader().load('./models/private/textures/caisse_largage.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; bois.map = t; bois.color.set(0xffffff); bois.needsUpdate = true; }, undefined, () => {});
  const bandes = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 });   // sangles noires
  const bache = new THREE.MeshStandardMaterial({ color: 0x28a8d8, roughness: 0.35, metalness: 0.1 }); // bâche bleue
  const voile = new THREE.MeshLambertMaterial({ color: 0xe8e8e0, side: THREE.DoubleSide });
  const voileRouge = new THREE.MeshLambertMaterial({ color: 0xc0281e, side: THREE.DoubleSide });
  const geoCaisse = new THREE.BoxGeometry(CAISSE[0], CAISSE[1], CAISSE[2]);
  const geoBande = new THREE.BoxGeometry(0.16, CAISSE[1] + 0.3, CAISSE[2] + 0.06);
  const geoBache = new THREE.BoxGeometry(CAISSE[0] + 0.14, 0.28, CAISSE[2] + 0.14);
  const geoVoile = new THREE.SphereGeometry(4.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);

  // texture d'une bouffée de fumée rouge : la photo de fumigène (fumee_rouge.png) ; en attendant, un dégradé circulaire
  let texFumee = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const d = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    d.addColorStop(0, 'rgba(255,60,40,0.95)'); d.addColorStop(0.5, 'rgba(210,30,20,0.55)'); d.addColorStop(1, 'rgba(180,20,15,0)');
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    texFumee = new THREE.CanvasTexture(c);
  }
  const fumeeMats = []; // les matières de toutes les bouffées (pour leur donner la photo une fois chargée)
  new THREE.TextureLoader().load('./models/private/textures/fumee_rouge.png', (t) => {
    t.colorSpace = THREE.SRGBColorSpace; texFumee = t;
    for (const m of fumeeMats) { m.map = t; m.needsUpdate = true; }
  }, undefined, () => {});

  function fabriquerCaisse(x, z) {
    const groupe = new THREE.Group();
    const corps = new THREE.Mesh(geoCaisse, bois);
    corps.castShadow = corps.receiveShadow = true;
    groupe.add(corps);
    for (const bx of [-0.9, -0.3, 0.3, 0.9]) { const b = new THREE.Mesh(geoBande, bandes); b.position.set(bx, 0.1, 0); groupe.add(b); }
    const toile = new THREE.Mesh(geoBache, bache); toile.position.y = CAISSE[1] / 2 + 0.1; groupe.add(toile);
    // parachute : une demi-sphère, et des cordes jusqu'aux coins de la caisse
    const dome = new THREE.Mesh(geoVoile, (caisses.length % 2) ? voile : voileRouge);
    dome.position.y = 7.5;
    groupe.add(dome);
    const pts = [];
    for (const [cx, cz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      pts.push(cx, CAISSE[1] / 2 + 0.2, cz, cx * 3.6, 7.5, cz * 3.6);
    }
    const geoCordes = new THREE.BufferGeometry();
    geoCordes.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const cordes = new THREE.LineSegments(geoCordes, new THREE.LineBasicMaterial({ color: 0x222222 }));
    groupe.add(cordes);
    groupe.position.set(x, HAUTEUR_LACHER, z);
    scene.add(groupe);
    return { groupe, dome, cordes };
  }

  function lacher(x, z) {
    const { groupe, dome, cordes } = fabriquerCaisse(x, z);
    const rng = Math.random;
    const bouffees = [];
    if (texFumee) {
      for (let i = 0; i < NB_FUMEE; i++) {
        const m = new THREE.SpriteMaterial({ map: texFumee, transparent: true, depthWrite: false, fog: true, opacity: 0 });
        fumeeMats.push(m);
        const s = new THREE.Sprite(m);
        s.visible = false; s.frustumCulled = false;
        scene.add(s);
        bouffees.push({ s, m, age: FUMEE_VIE + 1, vx: 0, vz: 0 });
      }
    }
    const caisse = { x, z, sol: hauteurSol(x, z), y: HAUTEUR_LACHER, groupe, dome, cordes, posee: false, ouverte: false, contenu: genererContenu(rng), bouffees, emission: 0, depuisOuverture: 0, balancement: rng() * 6 };
    caisses.push(caisse);
    return caisse;
  }

  function genererContenu(rng) {
    const n = (a, b) => a + Math.floor(rng() * (b - a + 1));
    const liste = [{ type: 'kit_medical', quantite: n(1, 3) }, { type: 'grenade', quantite: n(1, 3) }];
    const munitions = ['munitions_fusil', 'munitions_pistolet', 'munitions_pompe'];
    for (const m of munitions) if (rng() < 0.7) liste.push({ type: m, quantite: n(1, 3) });
    return liste;
  }

  function bloque(x, z) { return colliders.some((b) => b.max.y > 0.5 && x > b.min.x - 1.6 && x < b.max.x + 1.6 && z > b.min.z - 1.6 && z < b.max.z + 1.6); }

  function emettre(c, dt) {
    c.emission -= dt;
    if (c.emission > 0) return;
    c.emission = 0.17;
    const p = c.bouffees.find((b) => b.age > FUMEE_VIE);
    if (!p) return;
    p.age = 0; p.vx = (Math.random() - 0.5) * 0.8; p.vz = (Math.random() - 0.5) * 0.8;
    p.s.position.set(c.x, c.y + 0.4, c.z);
    p.s.visible = true;
  }
  function animerFumee(c, dt) {
    for (const p of c.bouffees) {
      if (p.age > FUMEE_VIE) { p.s.visible = false; continue; }
      p.age += dt;
      const u = Math.min(1, p.age / FUMEE_VIE);
      p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += (3.2 - 1.5 * u) * dt;
      const taille = 1.6 + u * 7;
      p.s.scale.set(taille, taille, 1);
      p.m.opacity = (1 - u) * 0.8;
    }
  }

  function poser(c) {
    c.posee = true; c.y = c.sol + CAISSE[1] / 2;
    c.groupe.position.y = c.y;
    c.groupe.rotation.set(0, c.balancement, 0);
    c.groupe.remove(c.dome); c.groupe.remove(c.cordes); // le parachute tombe à côté (on l'enlève)
    const cx = c.x, cz = c.z, r = 1.5; // obstacle (la caisse est tournée : on prend un carré qui la contient)
    colliders.push(new THREE.Box3(new THREE.Vector3(cx - r, c.sol, cz - r), new THREE.Vector3(cx + r, c.sol + CAISSE[1], cz + r)));
    collision.addBox(cx - r, cz - r, cx + r, cz + r, c.sol, c.sol + CAISSE[1]);
  }

  function update(dt) {
    if (options.get('largage') === '1' && !actif && !update.testLance) { update.testLance = true; demarrer({ premier: 10 }); }
    if (actif) {
      compte -= dt;
      if (compte <= 0 && !avion.enVol) {
        compte = intervalle;
        avion.lancer({ duree: 30 });
        aLache = false; cibleT = 0.3 + Math.random() * 0.4;
      }
      // l'avion lâche la caisse quand il est au bon endroit au-dessus de l'île (et pas au-dessus d'un bâtiment)
      if (avion.enVol && !aLache && avion.progression >= cibleT) {
        const { x, z } = avion.position;
        if (Math.abs(x) < 170 && Math.abs(z) < 170 && !bloque(x, z)) { lacher(x, z); aLache = true; }
        else if (avion.progression > 0.85) aLache = true; // rien de libre : pas de caisse cette fois
      }
    }
    for (const c of caisses) {
      if (!c.posee) {
        c.y -= VITESSE_CHUTE * dt;
        c.balancement += dt;
        c.groupe.position.y = Math.max(c.sol + CAISSE[1] / 2, c.y);
        c.groupe.rotation.z = Math.sin(c.balancement * 1.3) * 0.06;
        c.groupe.rotation.x = Math.cos(c.balancement * 1.1) * 0.05;
        if (c.y <= c.sol + CAISSE[1] / 2) poser(c);
      }
      if (!c.ouverte || c.depuisOuverture < FUMEE_APRES_OUVERTURE) emettre(c, dt);
      if (c.ouverte) c.depuisOuverture += dt;
      animerFumee(c, dt);
    }
  }

  function demarrer({ premier = 15, intervalle: iv = 60 } = {}) { actif = true; intervalle = iv; compte = premier; }
  function arreter() { actif = false; }
  function caisseProche(x, z, rayon = 3) {
    return caisses.find((c) => c.posee && !c.ouverte && Math.hypot(c.x - x, c.z - z) <= rayon + 1) ?? null;
  }
  function ouvrir(c) {
    if (!c || !c.posee || c.ouverte) return [];
    c.ouverte = true;
    const objets = c.contenu; c.contenu = [];
    return objets;
  }
  return {
    update, demarrer, arreter, caisseProche, ouvrir,
    get caisses() { return caisses; },
    positions: () => caisses.map((c) => ({ x: c.x, z: c.z, posee: c.posee, ouverte: c.ouverte })),
  };
}
