// Vraies images des armes (Claude A) : on photographie le vrai modèle 3D de l'arme, de profil, canon vers la droite, sur fond transparent.
// Rien n'est enregistré sur GitHub : l'image est fabriquée dans le navigateur à partir du modèle (public/models/private/).
// Si le modèle est absent ou si la photo échoue, on garde le dessin fait par le code (icones.js).
//   const rendu = createRendu3D(game);   rendu.obtenir('ak28_concept', (urlImage) => {...});   rendu.enCache(id) -> url ou null
import * as THREE from 'three';
import { loadModel, MODELS } from '../world/models.js';

const TAILLE = 192; // pixels de la photo

// Angle (autour de l'axe vertical) qui met le canon vers la droite. `bouche` et `centre` sont dans le repère du modèle.
export function angleCanon(bouche, centre, taille) {
  if (bouche) {
    const vx = bouche[0] - centre.x, vz = bouche[2] - centre.z;
    if (Math.hypot(vx, vz) > 1e-6) return Math.atan2(vz, vx);
  }
  return taille.z > taille.x ? Math.PI / 2 : 0; // sinon : le plus long côté à l'horizontale
}

export function createRendu3D(game) {
  const urls = new Map();      // id -> dataURL
  const attente = new Map();   // id -> [fonctions à appeler]
  const echecs = new Set();
  let moteur = null, scene = null, camera = null;

  function preparer() {
    moteur = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    moteur.setSize(TAILLE, TAILLE, false);
    moteur.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.3));
    const soleil = new THREE.DirectionalLight(0xffffff, 2.2); soleil.position.set(2, 4, 5); scene.add(soleil);
    const contre = new THREE.DirectionalLight(0x9fb4ff, 0.8); contre.position.set(-3, 1, -2); scene.add(contre);
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  }

  function photographier(modele, bouche) {
    if (!moteur) preparer();
    const pivot = new THREE.Group();
    pivot.add(modele);
    scene.add(pivot);
    const boite = new THREE.Box3().setFromObject(modele);
    const centre = boite.getCenter(new THREE.Vector3());
    const taille = boite.getSize(new THREE.Vector3());
    modele.position.sub(centre); // centré
    const c0 = { x: 0, z: 0 };
    const b = bouche ? [bouche[0] - centre.x, bouche[1] - centre.y, bouche[2] - centre.z] : null;
    pivot.rotation.y = angleCanon(b, c0, taille); // rotation Three : x' = x cos + z sin, z' = -x sin + z cos -> le canon arrive sur +x
    pivot.updateMatrixWorld(true);
    const apres = new THREE.Box3().setFromObject(pivot);
    const t = apres.getSize(new THREE.Vector3());
    const demi = Math.max(t.x, t.y * 2.2) * 0.56; // marge ; les armes sont longues et fines
    camera.left = -demi; camera.right = demi; camera.top = demi; camera.bottom = -demi;
    camera.position.set(0, t.y * 0.35, Math.max(t.z, 1) * 3);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    moteur.render(scene, camera);
    const url = moteur.domElement.toDataURL('image/png');
    scene.remove(pivot);
    return url;
  }

  function obtenir(id, quand) {
    if (!id || echecs.has(id)) return;
    if (urls.has(id)) { quand?.(urls.get(id)); return; }
    if (attente.has(id)) { if (quand) attente.get(id).push(quand); return; }
    attente.set(id, quand ? [quand] : []);
    loadModel(id)
      .then((modele) => {
        const url = photographier(modele, MODELS[id]?.muzzle ?? null);
        urls.set(id, url);
        for (const f of attente.get(id) ?? []) f(url);
      })
      .catch((e) => { echecs.add(id); console.info(`Image 3D de « ${id} » impossible (on garde le dessin) :`, e?.message ?? e); })
      .finally(() => attente.delete(id));
  }

  return { obtenir, enCache: (id) => urls.get(id) ?? null };
}
