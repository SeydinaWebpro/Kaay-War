// Bras du joueur vus à l'écran (Claude B) : les VRAIS bras et mains du personnage (peau, doigts repliés sur l'arme) à la place des boîtes de mains.js.
// Fichier : public/models/private/characters/bras.glb (2 maillages fixes, l'origine de chacun = le centre de la paume, comme les gants de mains.js).
// Utilisation (Claude A, 1 ligne par appel de creerMains) :
//     import { remplacerParBrasPerso } from '../world/characters/bras-vue.js';
//     const mains = creerMains(THREE, def);  remplacerParBrasPerso(mains);
// Les boîtes restent affichées jusqu'à ce que le fichier soit chargé (et pour toujours s'il manque) : rien ne casse. mains.droite / mains.gauche gardent leur
// position, donc le recul, la visée et le rechargement (main gauche qui descend) continuent de marcher tels quels.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let charge = null;
function charger() {
  if (!charge) {
    charge = new GLTFLoader().loadAsync('./models/private/characters/bras.glb').then((gltf) => {
      let map = null;
      gltf.scene.traverse((o) => { if (o.isMesh && o.material?.map) map = o.material.map; });
      if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
      return { gltf, materiau: new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }) };
    });
    charge.catch((e) => { console.warn('bras.glb introuvable : on garde les gants simples', e?.message ?? e); charge = null; });
  }
  return charge;
}

export function remplacerParBrasPerso(mains) {
  return charger().then(({ gltf, materiau }) => {
    for (const cote of ['droite', 'gauche']) {
      const source = gltf.scene.getObjectByName('bras_' + cote);
      const groupe = mains?.[cote];
      if (!source || !groupe) continue;
      const maillage = source.clone();
      maillage.material = materiau;
      maillage.frustumCulled = false;              // collé à la caméra : jamais coupé
      for (const enfant of [...groupe.children]) enfant.visible = false;   // on cache les boîtes
      groupe.add(maillage);
    }
    return mains;
  }).catch(() => mains);
}
