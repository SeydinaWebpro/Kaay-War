// Apparence d'une arme (Claude A) : une boîte tout de suite, remplacée par le vrai modèle 3D dès qu'il est chargé.
// Si le fichier du modèle est absent (autre PC, site publié), on garde la boîte.
// Utilisé pour l'arme en main (index.js) et l'arme posée au sol (pickups.js).
import * as THREE from 'three';
import { loadModel, MODELS } from '../world/models.js';
import './modeles.js'; // enregistre nos modèles (revolver, caisse) dans le catalogue

// quandReel(reel, bouche) est appelée une fois, si le vrai modèle s'est chargé.
// `bouche` = [x, y, z] du bout du canon dans le repère du modèle (ou null).
export function creerVisuel(def, quandReel) {
  const groupe = new THREE.Group();
  const boite = def.creerModele();
  groupe.add(boite);

  if (def.modeleId) {
    loadModel(def.modeleId)
      .then((reel) => {
        // L'arme est collée à la caméra ou tourne sur elle-même : pas de disparition si son centre sort de l'écran.
        reel.traverse((o) => { o.frustumCulled = false; });
        groupe.remove(boite);
        groupe.add(reel);
        quandReel?.(reel, MODELS[def.modeleId]?.muzzle ?? null);
      })
      .catch((erreur) => {
        console.info(`Modèle d'arme « ${def.modeleId} » absent ou illisible (on garde la boîte) :`, erreur.message);
      });
  }
  return groupe;
}
