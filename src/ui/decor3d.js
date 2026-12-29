// Le décor du lobby (Claude C) : une ville en ruines dans la brume au coucher du soleil, derrière le personnage.
// Tout est fabriqué par le code (formes simples, dégradés dessinés sur des canevas) : aucune image, aucun fichier à télécharger,
// donc ça marche aussi sur le site publié. Les couleurs viennent de la charte (charbon, acier, sable, turquoise).
//
// construireDecor(scene) ajoute le décor et les lumières à la scène et renvoie :
//   mettreAJour(temps, dt)  fait dériver la brume et flotter la poussière (à appeler à chaque image)
//   liberer()               libère toutes les ressources créées ici
import * as THREE from 'three';

const FOND_BRUME = 0x34444a; // la couleur de la brume : le bas du ciel a la même, pour que les bâtiments lointains s'y fondent

// Un petit générateur de nombres « au hasard » toujours dans le même ordre : le décor est identique à chaque ouverture
function aleatoire(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

// Une texture ronde qui s'efface vers les bords (lueur, brume, grain de poussière). null si le navigateur ne sait pas dessiner.
function textureRadiale(taille, arrets) {
  const toile = document.createElement('canvas');
  toile.width = taille;
  toile.height = taille;
  const ctx = toile.getContext?.('2d');
  if (!ctx?.createRadialGradient) return null;
  const degrade = ctx.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  for (const [position, couleur] of arrets) degrade.addColorStop(position, couleur);
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, taille, taille);
  const texture = new THREE.CanvasTexture(toile);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Une bande qui s'efface en haut et en bas (rayon de lumière)
function textureVerticale(largeur, hauteur, arrets) {
  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  const ctx = toile.getContext?.('2d');
  if (!ctx?.createLinearGradient) return null;
  const degrade = ctx.createLinearGradient(0, 0, 0, hauteur);
  for (const [position, couleur] of arrets) degrade.addColorStop(position, couleur);
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, largeur, hauteur);
  const texture = new THREE.CanvasTexture(toile);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Le ciel : une grande sphère vue de l'intérieur, dont la couleur change avec la hauteur (brume au sol, nuit en haut)
const ARRETS_CIEL = [
  [-1, [0x0b, 0x0f, 0x12]],
  [0, [0x3d, 0x4e, 0x52]],
  [0.1, [0x2c, 0x3d, 0x43]],
  [0.35, [0x18, 0x25, 0x2c]],
  [1, [0x06, 0x09, 0x0c]],
];
function couleurCiel(e) {
  let i = 0;
  while (i < ARRETS_CIEL.length - 2 && e > ARRETS_CIEL[i + 1][0]) i++;
  const [e0, c0] = ARRETS_CIEL[i];
  const [e1, c1] = ARRETS_CIEL[i + 1];
  const t = Math.min(1, Math.max(0, (e - e0) / (e1 - e0)));
  return c0.map((v, k) => (v + (c1[k] - v) * t) / 255);
}

// photo = true : le fond est une photo (placée en CSS derrière la toile transparente) ; on ne garde que la lumière, l'ombre, la brume basse et la poussière
export function construireDecor(scene, { photo = false } = {}) {
  const jetables = []; // tout ce qu'il faudra libérer
  const garder = (objet) => {
    jetables.push(objet);
    return objet;
  };
  const alea = aleatoire(20261222);
  const racine = new THREE.Group();
  racine.name = 'decor-lobby';
  scene.add(racine);

  if (!photo) scene.fog = new THREE.FogExp2(FOND_BRUME, 0.016);

  // --- Le ciel ---
  if (!photo) {
    const geometrie = garder(new THREE.SphereGeometry(500, 32, 16));
    const position = geometrie.attributes.position;
    const couleurs = new Float32Array(position.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      const [r, g, b] = couleurCiel(position.getY(i) / 500);
      c.setRGB(r, g, b, THREE.SRGBColorSpace);
      couleurs[i * 3] = c.r;
      couleurs[i * 3 + 1] = c.g;
      couleurs[i * 3 + 2] = c.b;
    }
    geometrie.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    const ciel = new THREE.Mesh(
      geometrie,
      garder(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })),
    );
    ciel.renderOrder = -10;
    racine.add(ciel);
  }

  // --- Le sol : sombre, la brume le fond dans le lointain ---
  if (!photo) {
    const sol = new THREE.Mesh(garder(new THREE.PlaneGeometry(700, 700)), garder(new THREE.MeshLambertMaterial({ color: 0x0f161a })));
    sol.rotation.x = -Math.PI / 2;
    racine.add(sol);
  }

  // --- Le soleil couchant : une grande lueur couleur sable, loin derrière la ville ---
  const lueurSoleil = textureRadiale(256, [
    [0, 'rgba(255, 236, 190, 0.95)'],
    [0.12, 'rgba(230, 200, 140, 0.55)'],
    [0.4, 'rgba(182, 163, 106, 0.18)'],
    [1, 'rgba(182, 163, 106, 0)'],
  ]);
  if (lueurSoleil && !photo) {
    garder(lueurSoleil);
    for (const [taille, force, x, y] of [[170, 1, 24, 18], [420, 0.55, 24, 26]]) {
      const lueur = new THREE.Mesh(
        garder(new THREE.PlaneGeometry(taille, taille)),
        garder(new THREE.MeshBasicMaterial({ map: lueurSoleil, transparent: true, opacity: force, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })),
      );
      lueur.position.set(x, y, -230);
      lueur.renderOrder = -8;
      racine.add(lueur);
    }
  }

  // --- La ville : des bâtiments sombres en trois rangées, de plus en plus loin (la brume les efface peu à peu) ---
  const batiments = [];
  if (!photo) {
    const RANGEES = [[-24, -42, 22], [-45, -75, 26], [-80, -130, 30]]; // [z proche, z loin, nombre]
    for (const [z0, z1, nombre] of RANGEES) {
      for (let i = 0; i < nombre; i++) {
        const z = z0 + (z1 - z0) * alea();
        const etendue = 18 + Math.abs(z) * 0.75;
        const largeur = 4 + alea() * 9;
        const profondeur = 4 + alea() * 7;
        const hauteur = 7 + alea() * (z < -60 ? 38 : 24);
        batiments.push({ x: (alea() * 2 - 1) * etendue, z, largeur, profondeur, hauteur, penche: alea() < 0.18 ? (alea() - 0.5) * 0.12 : 0, ton: 0.55 + alea() * 0.45 });
      }
    }
    const boite = garder(new THREE.BoxGeometry(1, 1, 1));
    const matiere = garder(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const masse = new THREE.InstancedMesh(boite, matiere, batiments.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const axeZ = new THREE.Vector3(0, 0, 1);
    const c = new THREE.Color();
    batiments.forEach((b, i) => {
      q.setFromAxisAngle(axeZ, b.penche);
      m.compose(new THREE.Vector3(b.x, b.hauteur / 2, b.z), q, new THREE.Vector3(b.largeur, b.hauteur, b.profondeur));
      masse.setMatrixAt(i, m);
      c.setRGB(0.06 + 0.05 * b.ton, 0.085 + 0.06 * b.ton, 0.1 + 0.07 * b.ton, THREE.SRGBColorSpace);
      masse.setColorAt(i, c);
    });
    masse.instanceMatrix.needsUpdate = true;
    if (masse.instanceColor) masse.instanceColor.needsUpdate = true;
    masse.frustumCulled = false;
    racine.add(masse);

    // Quelques fenêtres encore allumées (sable ou turquoise), seulement sur les bâtiments proches
    const proches = batiments.filter((b) => b.z > -95);
    const nombreFenetres = Math.min(110, proches.length * 4);
    const fenetres = new THREE.InstancedMesh(garder(new THREE.PlaneGeometry(1, 1)), garder(new THREE.MeshBasicMaterial({ color: 0xffffff })), nombreFenetres);
    const sans = new THREE.Quaternion();
    for (let i = 0; i < nombreFenetres; i++) {
      const b = proches[Math.floor(alea() * proches.length)];
      const x = b.x + (alea() - 0.5) * (b.largeur - 1.6);
      const y = 2.5 + alea() * Math.max(1, b.hauteur - 5);
      m.compose(new THREE.Vector3(x, y, b.z + b.profondeur / 2 + 0.06), sans, new THREE.Vector3(0.7 + alea() * 0.5, 1 + alea() * 0.6, 1));
      fenetres.setMatrixAt(i, m);
      if (alea() < 0.78) c.setRGB(0.72, 0.62, 0.38, THREE.SRGBColorSpace); // sable
      else c.setRGB(0.21, 0.84, 0.78, THREE.SRGBColorSpace); // turquoise
      c.multiplyScalar(0.5 + alea() * 0.5);
      fenetres.setColorAt(i, c);
    }
    fenetres.instanceMatrix.needsUpdate = true;
    if (fenetres.instanceColor) fenetres.instanceColor.needsUpdate = true;
    fenetres.frustumCulled = false;
    racine.add(fenetres);
  }

  // --- Des débris autour du personnage : une barrière, des caisses, un fût, un pan de mur brisé ---
  if (!photo) {
    const beton = garder(new THREE.MeshLambertMaterial({ color: 0x2a363b }));
    const acier = garder(new THREE.MeshLambertMaterial({ color: 0x1f2a2f }));
    const sable = garder(new THREE.MeshLambertMaterial({ color: 0x5b5236 }));
    const ajouter = (geometrie, matiere, x, y, z, tourne = 0, penche = 0) => {
      const m = new THREE.Mesh(garder(geometrie), matiere);
      m.position.set(x, y, z);
      m.rotation.set(0, tourne, penche);
      racine.add(m);
      return m;
    };
    ajouter(new THREE.BoxGeometry(2.6, 0.9, 0.5), beton, -2.6, 0.45, -1.8, 0.35);
    ajouter(new THREE.BoxGeometry(2.6, 0.9, 0.5), beton, -4.9, 0.45, -3.6, 0.1);
    ajouter(new THREE.BoxGeometry(0.7, 0.7, 0.7), sable, 2.7, 0.35, -2.4, 0.4);
    ajouter(new THREE.BoxGeometry(0.7, 0.7, 0.7), sable, 3.5, 0.35, -2.9, -0.2);
    ajouter(new THREE.BoxGeometry(0.6, 0.6, 0.6), sable, 3.1, 1.0, -2.6, 0.9);
    ajouter(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), acier, -1.3, 0.45, -3.2);
    ajouter(new THREE.BoxGeometry(5.5, 3.2, 0.4), beton, 1.2, 1.5, -6.5, -0.15, 0.04);
    ajouter(new THREE.BoxGeometry(2.4, 0.5, 1.4), beton, 5.2, 0.25, -5, 0.6);
  }

  // --- Lumières : un contre-jour chaud (le soleil), un reflet turquoise sur le devant, de la lumière douce du ciel ---
  {
    const ciel = new THREE.HemisphereLight(0x8fa3a8, 0x10161a, 0.9);
    const soleil = new THREE.DirectionalLight(0xffd9a0, 2.6);
    soleil.position.set(5, 5, -6);
    const reflet = new THREE.DirectionalLight(0x7fe0d6, 0.9);
    reflet.position.set(-4, 2, 5);
    const visage = new THREE.DirectionalLight(0xdfe9ee, 0.8);
    visage.position.set(1.5, 3, 6);
    racine.add(ciel, soleil, reflet, visage);
  }

  // --- Rayons de lumière traversant la brume ---
  const rayons = [];
  {
    const bande = textureVerticale(32, 256, [
      [0, 'rgba(255, 240, 200, 0)'],
      [0.35, 'rgba(255, 240, 200, 0.55)'],
      [0.65, 'rgba(255, 240, 200, 0.55)'],
      [1, 'rgba(255, 240, 200, 0)'],
    ]);
    if (bande && !photo) {
      garder(bande);
      for (const [x, tourne, largeur, opacite] of [[6, -0.42, 12, 0.06], [-2, -0.3, 9, 0.045], [14, -0.55, 16, 0.05]]) {
        const m = new THREE.Mesh(
          garder(new THREE.PlaneGeometry(largeur, 120)),
          garder(new THREE.MeshBasicMaterial({ map: bande, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, color: 0xe6d3a0 })),
        );
        m.position.set(x, 38, -75);
        m.rotation.z = tourne;
        m.renderOrder = -6;
        racine.add(m);
        rayons.push({ m, base: opacite, phase: alea() * 6 });
      }
    }
  }

  // --- Sous les pieds : une zone claire discrète et une ombre de contact (le personnage se tient à l'origine) ---
  {
    const zone = textureRadiale(256, [[0, 'rgba(53, 214, 200, 0.22)'], [0.5, 'rgba(53, 214, 200, 0.07)'], [1, 'rgba(53, 214, 200, 0)']]);
    const ombre = textureRadiale(128, [[0, 'rgba(0, 0, 0, 0.6)'], [0.6, 'rgba(0, 0, 0, 0.25)'], [1, 'rgba(0, 0, 0, 0)']]);
    if (zone) {
      const m = new THREE.Mesh(garder(new THREE.CircleGeometry(2.4, 48)), garder(new THREE.MeshBasicMaterial({ map: garder(zone), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.01;
      m.renderOrder = -4;
      racine.add(m);
    }
    if (ombre) {
      const m = new THREE.Mesh(garder(new THREE.CircleGeometry(0.9, 32)), garder(new THREE.MeshBasicMaterial({ map: garder(ombre), transparent: true, depthWrite: false, fog: false })));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.015;
      m.renderOrder = -3;
      racine.add(m);
    }
  }

  // --- La brume au sol (qui dérive lentement) et la poussière en l'air ---
  const brumes = [];
  let poussiere = null;
  {
    const nuage = textureRadiale(256, [[0, 'rgba(255, 255, 255, 0.9)'], [0.45, 'rgba(255, 255, 255, 0.4)'], [1, 'rgba(255, 255, 255, 0)']]);
    if (nuage) {
      garder(nuage);
      const placer = [[-3.2, 0.5, -3, 9, 0.2], [2.8, 0.7, -5, 11, 0.16], [-0.5, 0.35, -1.4, 8, 0.17], [5, 0.9, -8, 14, 0.2], [-6, 1.1, -7, 13, 0.16], [0.5, 0.2, 1.4, 7, 0.12], [-2.6, 0.25, 2.2, 6, 0.1], [3.2, 0.3, 0.6, 6, 0.1]];
      for (const [x, y, z, largeur, opacite] of placer) {
        const m = new THREE.Mesh(
          garder(new THREE.PlaneGeometry(largeur, largeur * 0.32)),
          garder(new THREE.MeshBasicMaterial({ map: nuage, transparent: true, opacity: opacite, depthWrite: false, fog: false, color: 0xa4b8b8 })),
        );
        m.position.set(x, y, z);
        m.renderOrder = 1;
        racine.add(m);
        brumes.push({ m, vitesse: (alea() < 0.5 ? -1 : 1) * (0.03 + alea() * 0.05), x0: x });
      }
    }
    const grain = textureRadiale(64, [[0, 'rgba(255, 255, 255, 1)'], [0.4, 'rgba(255, 255, 255, 0.5)'], [1, 'rgba(255, 255, 255, 0)']]);
    if (grain) {
      const n = 80;
      const positions = new Float32Array(n * 3);
      const vitesses = new Float32Array(n);
      const phases = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        positions[i * 3] = (alea() - 0.5) * 11;
        positions[i * 3 + 1] = alea() * 3.5;
        positions[i * 3 + 2] = -6 + alea() * 8;
        vitesses[i] = 0.03 + alea() * 0.07;
        phases[i] = alea() * 6.28;
      }
      const geometrie = garder(new THREE.BufferGeometry());
      geometrie.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const points = new THREE.Points(
        geometrie,
        garder(new THREE.PointsMaterial({ map: garder(grain), size: 0.05, color: 0xe6d3a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
      );
      points.frustumCulled = false;
      racine.add(points);
      poussiere = { geometrie, positions, vitesses, phases, n };
    }
  }

  return {
    mettreAJour(temps, dt) {
      for (const b of brumes) {
        b.m.position.x += b.vitesse * dt;
        if (Math.abs(b.m.position.x - b.x0) > 2.5) b.vitesse = -b.vitesse; // elle revient doucement
      }
      for (const r of rayons) r.m.material.opacity = r.base * (0.75 + 0.25 * Math.sin(temps * 0.35 + r.phase));
      if (poussiere) {
        const { positions, vitesses, phases, n } = poussiere;
        for (let i = 0; i < n; i++) {
          positions[i * 3 + 1] += vitesses[i] * dt;
          positions[i * 3] += Math.sin(temps * 0.4 + phases[i]) * 0.02 * dt;
          if (positions[i * 3 + 1] > 3.5) positions[i * 3 + 1] = 0;
        }
        poussiere.geometrie.attributes.position.needsUpdate = true;
      }
    },
    liberer() {
      scene.remove(racine);
      if (scene.fog) scene.fog = null;
      for (const j of jetables) j.dispose?.();
    },
    couleurBrume: hex(FOND_BRUME),
  };
}
