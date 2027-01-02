// Mains du joueur (Claude A) : deux bras gantés qui tiennent l'arme, dessinés avec des boîtes (aucun fichier).
// Ils sont posés DANS le groupe de l'arme : ils suivent donc le recul, la visée, la course et le rechargement.
//   const m = creerMains(THREE, def);  armeGroupe.add(m.groupe);  m.gauche.position.y = ...  (la main gauche descend pour recharger)
// Réglage par arme : `mains: { droite: [x, y, z], gauche: [x, y, z] }` dans definitions.js (position des gants dans le repère de l'arme).
import { MODELS } from '../world/models.js';

export const MAINS_PAR_DEFAUT = { droite: [0.0, -0.08, 0.12], gauche: [-0.005, -0.07, -0.22] };
const BRAS = { droite: [0.35, -0.45, 0.8], gauche: [-0.5, -0.4, 0.75] }; // direction du bras, de la main vers l'épaule
const LONGUEUR_BRAS = 0.6;

// Les vraies mains du personnage principal (perso_mains.glb : avant-bras nus + main, doigts refermés, repère de l'arme, mètres ; faites à partir de son modèle Meshy).
// Chargées une seule fois ; tant qu'elles ne sont pas là (ou si le fichier manque), on garde les boîtes ci-dessous.
const FICHIER_MAINS = './models/private/characters/perso_mains.glb'; // chemin relatif : marche aussi sur GitHub Pages
let chargement = null;
// Taille des mains et des avant-bras en vue première personne (1 = taille réelle du personnage ; trop gros à l'écran : on réduit autour de la paume).
// Pour les rendre encore plus petites ou plus grandes, changer ce nombre.
const TAILLE_MAINS = 0.62; // étape 71 : 0,7 -> 0,62 (mains et doigts plus fins)
// Écart supplémentaire, en mètres, pour que la main ne rentre pas dans l'arme : la main droite s'éloigne de l'arme vers +x, la gauche descend (-y).
// Le modèle est déjà posé paume contre la surface ; ce petit écart laisse de la place au matériau de l'arme. Pour les arme par arme : `mains` dans definitions.js.
const ECART_DROITE = 0.012;
const ECART_GAUCHE = 0.012;

// Réglage automatique par arme (étape 71) : on déduit la place des mains de la taille du modèle 3D [largeur, hauteur, longueur] (catalogue de B ;
// le modèle est centré sur l'origine, canon vers -z, chargeur compris dans la hauteur).
//  - main droite : sur la poignée, derrière le centre (14 % de la longueur) et sous le corps ;
//  - main gauche : sous le garde-main, vers l'avant (26 % de la longueur pour un fusil, 22 % pour une arme courte).
// Un réglage à la main reste possible et prioritaire : `mains: { droite: [x,y,z], gauche: [x,y,z] }` dans definitions.js.
export function mainsPourArme(def = {}) {
  if (def.mains) return def.mains;
  const taille = def.modeleId && MODELS[def.modeleId]?.size;
  if (!taille) return MAINS_PAR_DEFAUT;
  const [l, h, p] = taille;
  const x = Math.min(Math.max(0, l / 2 - 0.035), 0.04); // arme large (fût, lunette) : on écarte un peu la main, sans exagérer
  const r = (v) => Math.round(v * 1000) / 1000;
  return {
    droite: [r(x), r(-0.31 * h), r(0.14 * p)],
    gauche: [0, r(-0.27 * h), r(-(p >= 0.75 ? 0.26 : 0.22) * p)],
  };
}

function chargerMains() {
  if (!chargement) {
    chargement = (async () => {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync(FICHIER_MAINS);
      const droite = gltf.scene.getObjectByName('MainDroite'), gauche = gltf.scene.getObjectByName('MainGauche');
      return droite && gauche ? { droite, gauche } : null;
    })().catch(() => null);
  }
  return chargement;
}

export function creerMains(THREE, def = {}) {
  const manche = new THREE.MeshStandardMaterial({ color: 0x4a5a32 }); // manche vert olive
  const gant = new THREE.MeshStandardMaterial({ color: 0x1f2124 });   // gant noir
  const geoBras = new THREE.BoxGeometry(0.075, 0.075, LONGUEUR_BRAS);
  const geoGant = new THREE.BoxGeometry(0.08, 0.085, 0.11);
  const geoPouce = new THREE.BoxGeometry(0.03, 0.03, 0.07);
  const groupe = new THREE.Group();

  function main(cote) {
    const g = new THREE.Group();
    const pos = mainsPourArme(def)[cote] ?? MAINS_PAR_DEFAUT[cote];
    g.position.set(pos[0], pos[1], pos[2]);
    const dir = BRAS[cote];
    const l = Math.hypot(dir[0], dir[1], dir[2]);
    const dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l;
    const bras = new THREE.Mesh(geoBras, manche);
    try { bras.rotation.order = 'YXZ'; } catch { /* repère simplifié */ }
    bras.rotation.y = Math.atan2(dx, dz);
    bras.rotation.x = -Math.asin(dy);
    bras.position.set(dx * LONGUEUR_BRAS / 2, dy * LONGUEUR_BRAS / 2, dz * LONGUEUR_BRAS / 2);
    const paume = new THREE.Mesh(geoGant, gant);
    const pouce = new THREE.Mesh(geoPouce, gant);
    pouce.position.set(cote === 'droite' ? -0.05 : 0.05, 0.02, -0.02);
    for (const m of [bras, paume, pouce]) m.frustumCulled = false; // collés à la caméra : jamais coupés
    g.add(bras, paume, pouce);
    g.userData.reposX = pos[0]; g.userData.reposY = pos[1]; g.userData.reposZ = pos[2]; // position de repos (l'animation part de là)
    g.userData.boites = [bras, paume, pouce];
    return g;
  }
  const droite = main('droite'), gauche = main('gauche');
  groupe.add(droite, gauche);
  // Dès que les mains du personnage sont chargées, elles remplacent les boîtes
  chargerMains().then((modele) => {
    if (!modele) return;
    for (const [g, source] of [[droite, modele.droite], [gauche, modele.gauche]]) {
      for (const b of g.userData.boites) g.remove(b);
      const copie = source.clone(true);
      copie.position.set(0, 0, 0); copie.rotation.set(0, 0, 0); copie.scale.setScalar(TAILLE_MAINS);
      copie.traverse((o) => { o.frustumCulled = false; }); // collées à la caméra : jamais coupées
      g.add(copie);
    }
    // un peu d'écart avec l'arme (la main gauche descend : son repos suit)
    droite.position.x += ECART_DROITE;
    gauche.position.y -= ECART_GAUCHE;
    droite.userData.reposX = droite.position.x;
    gauche.userData.reposY = gauche.position.y;
  });
  return { groupe, droite, gauche };
}
