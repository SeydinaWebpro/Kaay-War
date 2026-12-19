// Chargement des modèles 3D du catalogue (Claude B). Voir public/models/CATALOGUE.md pour la liste et les conventions.
//
//   import { loadModel, MODELS } from '../world/models.js';
//   const arme = await loadModel('acr_rifle');      // THREE.Group neuf, à ajouter à la scène
//
// Chaque appel renvoie une copie ; la géométrie et les textures sont partagées (chargées une seule fois).
// Si le fichier est absent (il est dans public/models/private/, qui n'est pas sur GitHub), la promesse échoue :
// attrape l'erreur et garde une forme simple à la place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODELS } from './catalog.js';

export { MODELS };

const FOLDER = './models/private/'; // chemin relatif : marche en local et sur GitHub Pages
const loader = new GLTFLoader();
const cache = new Map(); // id -> promesse du modèle d'origine

function loadOriginal(id) {
  const info = MODELS[id];
  if (!info) return Promise.reject(new Error(`modèle inconnu : « ${id} » (voir src/world/catalog.js)`));
  if (!cache.has(id)) {
    const promise = loader.loadAsync(FOLDER + info.file).then((gltf) => gltf.scene);
    promise.catch(() => cache.delete(id)); // un échec ne reste pas en mémoire : on pourra réessayer
    cache.set(id, promise);
  }
  return cache.get(id);
}

// Renvoie une copie du modèle (THREE.Group).
export async function loadModel(id) {
  const original = await loadOriginal(id);
  const copy = original.clone(true); // partage la géométrie et les matériaux
  copy.name = id;
  copy.userData.model = { id, ...MODELS[id] };
  return copy;
}

// Les ids d'une catégorie : 'weapons', 'vehicles', 'characters' ou 'buildings'
export function listModels(category) {
  return Object.keys(MODELS).filter((id) => !category || MODELS[id].category === category);
}
