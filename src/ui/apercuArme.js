// Aperçu 3D des armes pour l'Armurerie (Claude C) : une vue qu'on fait tourner à la souris (ou au doigt, ou avec les flèches),
// et de petites images (vignettes) « photographiées » dans les vrais modèles 3D, sans aucun fichier d'image à fournir.
//
// Les modèles viennent de B (loadModel(modeleId), src/world/models.js) ; si le fichier d'un modèle manque (il est dans public/models/private/,
// absent de GitHub), on montre la forme en boîtes d'A (def.creerModele()) : l'aperçu n'est donc jamais vide.
// Conventions du catalogue : 1 unité = 1 mètre, canon vers -Z, origine au centre de l'arme.
// THREE est celui du jeu (game.THREE) ; tout est injectable pour les tests (charger, raf, annuler, maintenant).

export const FOV = 32; // champ de vision de la caméra de l'aperçu (degrés)
export const VIGNETTE = { largeur: 360, hauteur: 220 }; // taille des vignettes (pixels)
const MARGE = 1.18; // un peu d'air autour de l'arme

const rad = (deg) => (deg * Math.PI) / 180;

// Distance de la caméra pour que TOUTE l'arme reste dans l'image, quel que soit l'angle de rotation (on cadre la sphère qui l'entoure).
export function calculerCadrage(taille, aspect, fov = FOV) {
  const rayon = Math.hypot(taille.x, taille.y, taille.z) / 2 || 0.1;
  const demiVertical = rad(fov) / 2;
  const demiHorizontal = Math.atan(Math.tan(demiVertical) * aspect);
  return (rayon / Math.sin(Math.min(demiVertical, demiHorizontal))) * 1.05;
}

// Distance pour une vue de PROFIL (caméra sur l'axe X) : la longueur de l'arme (z) et sa hauteur (y) remplissent l'image.
export function calculerCadrageProfil(taille, aspect, fov = FOV) {
  const t = Math.tan(rad(fov) / 2);
  const d = Math.max(taille.y / 2 / t, taille.z / 2 / (t * aspect), 0.05) * MARGE;
  return d + taille.x / 2;
}

export const angleApres = (angle, dx, vitesse = 0.012) => angle + dx * vitesse; // glisser vers la droite fait tourner vers la droite

function chargerReel(id) {
  return import('../world/models.js').then((m) => m.loadModel(id));
}

// Le modèle d'une arme : le vrai (B) s'il se charge, sinon la forme en boîtes d'A.
async function modeleDe(def, charger) {
  if (def.modeleId) {
    try { const m = await charger(def.modeleId); if (m) return m; } catch { /* fichier absent : on garde la boîte */ }
  }
  return def.creerModele?.() ?? null;
}

function ajouterLumieres(THREE, scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6f7a, 2.2));
  const principale = new THREE.DirectionalLight(0xffffff, 3.2); principale.position.set(2, 3, 4); scene.add(principale);
  const contre = new THREE.DirectionalLight(0x9fb4c8, 1.2); contre.position.set(-3, 1, -2); scene.add(contre);
}

// Centre le modèle sur l'origine (il tournera autour de son milieu) et donne sa taille.
function centrer(THREE, modele) {
  const cadre = new THREE.Group();
  cadre.add(modele);
  modele.updateMatrixWorld?.(true);
  const boite = new THREE.Box3().setFromObject(modele);
  const taille = boite.getSize(new THREE.Vector3());
  const centre = boite.getCenter(new THREE.Vector3());
  modele.position.sub(centre);
  return { cadre, taille };
}

export function creerApercuArmes(game, options = {}) {
  const THREE = game?.THREE;
  if (!THREE || typeof THREE.WebGLRenderer !== 'function') return null; // pas de 3D : l'Armurerie reste en texte
  const {
    charger = chargerReel,
    raf = globalThis.requestAnimationFrame?.bind(globalThis),
    annuler = globalThis.cancelAnimationFrame?.bind(globalThis),
  } = options;

  let conteneur = null, renderer = null, scene = null, camera = null, pivot = null;
  let actif = false, idRaf = 0, dernierTemps = 0, largeur = 0, hauteur = 0;
  let angle = 0, autoTour = true, glisse = false, dernierX = 0;
  let courant = null, affichee = null, tailleCourante = null, demande = 0, indisponible = false, message = null;

  const dire = (texte) => {
    if (!conteneur) return;
    if (!message) { message = conteneur.ownerDocument?.createElement?.('p'); if (message) { message.className = 'kw-arme-scene-message'; conteneur.append(message); } }
    if (message) message.textContent = texte;
  };

  function creerScene() {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      indisponible = true; renderer = null;
      dire('Aperçu 3D indisponible sur cet appareil.');
      return false;
    }
    renderer.setPixelRatio?.(Math.min(globalThis.devicePixelRatio || 1, 2));
    renderer.setClearColor?.(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.01, 50);
    ajouterLumieres(THREE, scene);
    pivot = new THREE.Group();
    scene.add(pivot);
    const canvas = renderer.domElement;
    canvas.className = 'kw-arme-canvas';
    // glisser = tourner (souris et doigt) ; au clavier : flèches gauche / droite sur la zone
    canvas.addEventListener('pointerdown', (e) => { glisse = true; autoTour = false; dernierX = e.clientX; try { canvas.setPointerCapture?.(e.pointerId); } catch { /* ignoré */ } });
    canvas.addEventListener('pointermove', (e) => { if (!glisse) return; angle = angleApres(angle, e.clientX - dernierX); dernierX = e.clientX; });
    const fin = () => { glisse = false; };
    canvas.addEventListener('pointerup', fin);
    canvas.addEventListener('pointercancel', fin);
    conteneur.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      autoTour = false;
      angle += e.key === 'ArrowRight' ? 0.2 : -0.2;
      e.preventDefault?.();
    });
    conteneur.prepend ? conteneur.prepend(canvas) : conteneur.append(canvas);
    return true;
  }

  function recadrer() {
    if (!camera || !tailleCourante) return;
    const d = calculerCadrage(tailleCourante, camera.aspect);
    camera.position.set(d * Math.cos(0.2), d * Math.sin(0.2), 0); // de profil, un peu en hauteur
    camera.near = Math.max(d / 100, 0.005); camera.far = d * 20;
    camera.updateProjectionMatrix?.();
    camera.lookAt(0, 0, 0);
  }

  function ajusterTaille() {
    const l = conteneur.clientWidth || 0, h = conteneur.clientHeight || 0;
    if (l === 0 || h === 0 || (l === largeur && h === hauteur)) return l > 0 && h > 0;
    largeur = l; hauteur = h;
    renderer.setSize(l, h, false);
    camera.aspect = l / h;
    camera.updateProjectionMatrix?.();
    recadrer();
    return true;
  }

  function boucle(temps) {
    if (!actif) return;
    const dt = dernierTemps ? Math.min(temps - dernierTemps, 100) : 0;
    dernierTemps = temps;
    if (autoTour && !glisse) angle += (dt / 1000) * 0.4; // tourne doucement tant qu'on n'y a pas touché
    pivot.rotation.y = angle;
    if (ajusterTaille()) renderer.render(scene, camera);
    idRaf = raf ? raf(boucle) : 0;
  }

  return {
    // Le conteneur (un div de la page) où mettre l'image 3D
    monter(div) { conteneur = div; },
    activer() {
      if (!conteneur || indisponible) return;
      if (!renderer && !creerScene()) return;
      if (actif) return;
      actif = true; dernierTemps = 0;
      idRaf = raf ? raf(boucle) : 0;
      if (courant && affichee !== courant) this.afficher(courant); // l'arme choisie pendant que la page était fermée
    },
    desactiver() { actif = false; if (idRaf && annuler) annuler(idRaf); idRaf = 0; },
    // Montre l'arme `def` (vrai modèle si possible, sinon boîtes) ; une demande plus récente annule la précédente.
    // Tant que la page est fermée, on retient seulement le choix : rien n'est chargé, aucune 3D n'est créée.
    async afficher(def) {
      courant = def;
      if (!actif) return;
      const numero = ++demande;
      const modele = await modeleDe(def, charger);
      if (numero !== demande || !modele || !pivot) return;
      for (const e of [...pivot.children]) pivot.remove(e);
      const { cadre, taille } = centrer(THREE, modele);
      pivot.add(cadre);
      tailleCourante = taille;
      affichee = def;
      angle = 0; autoTour = true;
      recadrer();
    },
    courante: () => courant,
    // Les vignettes : un appel `quand(indice, urlImage)` par arme, au fur et à mesure (chaque arme vue de profil, fond transparent)
    async vignettes(armes, quand) {
      let rv;
      try {
        rv = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        rv.setSize(VIGNETTE.largeur, VIGNETTE.hauteur, false);
        rv.setClearColor?.(0x000000, 0);
      } catch { return; }
      const sc = new THREE.Scene();
      ajouterLumieres(THREE, sc);
      const cam = new THREE.PerspectiveCamera(FOV, VIGNETTE.largeur / VIGNETTE.hauteur, 0.01, 50);
      for (let i = 0; i < armes.length; i++) {
        try {
          const modele = await modeleDe(armes[i], charger);
          if (!modele) continue;
          const { cadre, taille } = centrer(THREE, modele);
          sc.add(cadre);
          const d = calculerCadrageProfil(taille, VIGNETTE.largeur / VIGNETTE.hauteur);
          cam.position.set(d, 0, 0); cam.near = Math.max(d / 100, 0.005); cam.far = d * 20;
          cam.updateProjectionMatrix?.();
          cam.lookAt(0, 0, 0);
          rv.render(sc, cam);
          const url = rv.domElement.toDataURL('image/png');
          sc.remove(cadre);
          quand(i, url);
        } catch { /* une arme sans vignette n'empêche pas les autres */ }
      }
      rv.dispose?.();
      rv.forceContextLoss?.();
    },
  };
}
