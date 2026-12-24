// Pose « arme en mains » (Claude C) : fait tenir une arme au personnage animé de B (src/world/characters/miora.js).
//
// Le personnage au repos a les bras le long du corps et ne tient rien. On ne connaît pas les axes internes de ses os
// (ils dépendent du fichier .fbx) : on travaille donc uniquement avec des POSITIONS dans le monde, jamais avec des angles.
//   1. on place l'arme devant le personnage, en biais, comme au repos d'un soldat (« arme basse ») ;
//   2. chaque bras est plié par une petite géométrie de triangle (le haut du bras et l'avant-bras sont des côtés de longueur
//      fixe) pour que la main arrive exactement sur la poignée (main droite) ou sur le garde-main (main gauche) ;
//   3. on vérifie que les deux mains sont bien arrivées ; sinon on essaie une autre place pour l'arme, de plus en plus près du corps.
// Si les os des bras sont introuvables, on le dit (creerPose renvoie null) et l'appelant garde une pose de repli.
//
// Les réglages à retoucher « à l'œil » sont tous dans REGLAGES, en haut : angles de l'arme, distance entre les mains, etc.
import * as THREE from 'three';

export const REGLAGES = {
  lacet: 0.7,        // radians : l'arme est tournée vers la gauche du personnage (en travers du corps)
  inclinaison: 0.5,  // radians : le canon pointe vers le bas (la crosse est sous l'aisselle droite)
  roulis: 0,         // radians : l'arme penche sur le côté
  paume: 0.05,       // m : distance du poignet au centre de la paume (le poignet est le point de l'os de la main)
  confort: 0.95,     // un bras n'est jamais tendu à plus de cette part de sa longueur (sinon il serait « cassé » à l'écran)
  poigneeDroite: 0.17,   // position de la poignée sur l'arme : part de la longueur, depuis le centre vers l'arrière
  ecartMains: [0.18, 0.3, 0.32], // distance entre les deux mains (m) : [minimum, maximum, part de la longueur de l'arme]
  hauteurPoignee: 0.075, // m : la main droite est sous l'axe du canon
  hauteurGarde: 0.045,   // m : la main gauche aussi (le garde-main est plus près du canon)
  // Où essayer de poser la main droite, dans l'ordre de préférence : [vers l'avant, vers le bas] en mètres, depuis le milieu des épaules
  essais: [
    [0.26, -0.26], [0.24, -0.28], [0.22, -0.26], [0.2, -0.3], [0.2, -0.24], [0.18, -0.27],
    [0.16, -0.25], [0.16, -0.3], [0.14, -0.26], [0.12, -0.24], [0.1, -0.26], [0.08, -0.24],
  ],
  coudeDroit: [0.55, -1, -0.35], // vers où pointent les coudes : [vers l'extérieur du côté concerné, vers le bas, vers l'arrière]
  coudeGauche: [0.45, -1, -0.2],
};

// Si la pose préférée n'est pas faisable (bras trop courts pour cette arme), on essaie des attitudes plus faciles à tenir
export const ATTITUDES = [{}, { lacet: 0.8, inclinaison: 0.3 }, { lacet: 0.9, inclinaison: 0.15 }];

const tolerance = 0.02; // m : les mains doivent arriver à moins de 2 cm de leur cible

const nettoyer = (nom) => String(nom).replace(/^mixamorig[:_]?/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase();

// Cherche les os des deux bras et des épaules. Renvoie { droite: {haut, milieu, main}, gauche: {...}, os } ou null s'il en manque.
export function chercherBras(racine) {
  const os = {};
  racine.traverse((o) => {
    if (o.isBone) os[nettoyer(o.name)] = o;
  });
  const bras = (cote) => {
    const haut = os[`${cote}arm`] ?? os[`${cote}upperarm`];
    const milieu = os[`${cote}forearm`] ?? os[`${cote}lowerarm`];
    const main = os[`${cote}hand`];
    return haut && milieu && main ? { haut, milieu, main } : null;
  };
  const droite = bras('right');
  const gauche = bras('left');
  if (!droite || !gauche) return null;
  return { droite, gauche, os };
}

const _qParent = new THREE.Quaternion();
const _qParentInverse = new THREE.Quaternion();
const _qTour = new THREE.Quaternion();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _t = new THREE.Vector3();
const _n = new THREE.Vector3();
const _e = new THREE.Vector3();
const _w = new THREE.Vector3();
const _actuelle = new THREE.Vector3();
const _voulue = new THREE.Vector3();

// Fait tourner un os d'une rotation donnée dans le repère du monde (ses enfants suivent), puis met à jour ses matrices.
export function tournerOs(os, rotationMonde) {
  os.parent.updateWorldMatrix(true, false);
  os.parent.getWorldQuaternion(_qParent);
  _qParentInverse.copy(_qParent).invert();
  // rotation locale = parent⁻¹ · tour · parent · rotation locale
  os.quaternion.premultiply(_qParent).premultiply(rotationMonde).premultiply(_qParentInverse);
  os.updateWorldMatrix(false, true);
}

// Plie un bras pour que le poignet arrive en `cible` (un point du monde). `coude` : la direction vers laquelle le coude doit
// pointer (dans le monde ; seule sa partie perpendiculaire au bras compte). Renvoie la distance restante entre le poignet et la cible.
export function resoudreBras(bras, cible, coude) {
  const { haut, milieu, main } = bras;
  haut.updateWorldMatrix(true, true);
  haut.getWorldPosition(_a);
  milieu.getWorldPosition(_b);
  main.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b);
  const l2 = _b.distanceTo(_c);
  _t.copy(cible).sub(_a);
  const distance = _t.length();
  if (!(l1 > 1e-6) || !(l2 > 1e-6) || !(distance > 1e-6)) return Infinity;
  _t.divideScalar(distance);

  const atteignable = THREE.MathUtils.clamp(distance, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const cosA = THREE.MathUtils.clamp((l1 * l1 + atteignable * atteignable - l2 * l2) / (2 * l1 * atteignable), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);

  // De quel côté plie le coude : la partie de `coude` qui est perpendiculaire à la direction du bras
  _n.copy(coude).addScaledVector(_t, -coude.dot(_t));
  if (_n.lengthSq() < 1e-8) _n.set(0, -1, 0).addScaledVector(_t, _t.y);
  if (_n.lengthSq() < 1e-8) _n.set(1, 0, 0);
  _n.normalize();

  _e.copy(_a).addScaledVector(_t, l1 * cosA).addScaledVector(_n, l1 * sinA); // où doit être le coude
  _w.copy(_a).addScaledVector(_t, atteignable); // où arrive le poignet

  // 1) le haut du bras : de (épaule → coude actuel) vers (épaule → coude voulu)
  _actuelle.copy(_b).sub(_a).normalize();
  _voulue.copy(_e).sub(_a).normalize();
  tournerOs(haut, _qTour.setFromUnitVectors(_actuelle, _voulue));

  // 2) l'avant-bras : de (coude → poignet actuel) vers (coude → poignet voulu)
  milieu.getWorldPosition(_b);
  main.getWorldPosition(_c);
  _actuelle.copy(_c).sub(_b).normalize();
  _voulue.copy(_w).sub(_b).normalize();
  tournerOs(milieu, _qTour.setFromUnitVectors(_actuelle, _voulue));

  main.getWorldPosition(_c);
  return _c.distanceTo(cible);
}

const _v = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _matrice = new THREE.Matrix4();

// Les dimensions utiles d'une arme, mesurées sur le modèle (il doit être à l'origine, sans rotation) :
// { longueur, hauteurCanon } ; le canon pointe vers -Z, l'origine est au centre de l'arme (convention de B).
export function mesurerArme(arme, bouche) {
  const boite = new THREE.Box3().setFromObject(arme);
  const longueur = boite.max.z - boite.min.z;
  const centreY = (boite.max.y + boite.min.y) / 2;
  const hauteurCanon = Array.isArray(bouche) && Number.isFinite(bouche[1]) ? bouche[1] : centreY;
  return { longueur: Number.isFinite(longueur) && longueur > 0.1 ? longueur : 0.8, hauteurCanon: Number.isFinite(hauteurCanon) ? hauteurCanon : 0 };
}

// Prépare la pose. `perso` : le groupe qui contient le personnage ET l'arme (on le tourne et on le déplace ensuite à volonté,
// la pose suit) ; `racine` : le personnage (root de loadMioraCharacter) ; `arme` : le modèle de l'arme (déjà enfant de `perso`) ;
// `dimensions` : { longueur, hauteurCanon } (voir mesurerArme).
// Renvoie null si les os des bras manquent, sinon { ok, ecart, essai, mettreAJour(temps) } :
//   ok       vrai si les deux mains sont arrivées sur l'arme, sans bras tendu à fond
//   ecart    la plus grande distance restante (mètres) entre une main et sa cible
export function creerPose({ perso, racine, arme, dimensions, reglages = REGLAGES }) {
  const trouves = chercherBras(racine);
  if (!trouves) return null;
  const { droite, gauche, os } = trouves;
  const R = reglages;
  const longueur = dimensions?.longueur ?? 0.8;
  const hauteurCanon = dimensions?.hauteurCanon ?? 0;

  // Les os qu'on déplace : on garde leur pose de repos pour repartir de zéro à chaque image (pas de dérive)
  const mobiles = [droite.haut, droite.milieu, droite.main, gauche.haut, gauche.milieu, gauche.main];
  const buste = os.spine2 ?? os.spine1 ?? os.spine ?? null;
  if (buste) mobiles.push(buste);
  const repos = mobiles.map((o) => o.quaternion.clone());
  const restaurer = () => mobiles.forEach((o, i) => o.quaternion.copy(repos[i]));

  perso.updateWorldMatrix(true, true);
  const mondeVersPerso = new THREE.Matrix4().copy(perso.matrixWorld).invert();
  const enPerso = (os_) => os_.getWorldPosition(new THREE.Vector3()).applyMatrix4(mondeVersPerso);

  // Le repère du personnage : il regarde vers +Z (convention de B), sa gauche est du côté de l'épaule gauche
  const epauleD = enPerso(droite.haut);
  const epauleG = enPerso(gauche.haut);
  const cote = epauleG.x >= epauleD.x ? 1 : -1; // +1 : la gauche du personnage est vers +X
  const gaucheDir = new THREE.Vector3(cote, 0, 0);
  const milieuEpaules = epauleD.clone().add(epauleG).multiplyScalar(0.5);

  // --- La direction du canon et l'orientation de l'arme (en repère du personnage) ---
  const dir = new THREE.Vector3(0, 0, 1)
    .multiplyScalar(Math.cos(R.lacet))
    .addScaledVector(gaucheDir, Math.sin(R.lacet))
    .multiplyScalar(Math.cos(R.inclinaison))
    .addScaledVector(new THREE.Vector3(0, 1, 0), -Math.sin(R.inclinaison))
    .normalize();
  _z.copy(dir).negate(); // l'axe +Z de l'arme est l'arrière
  _x.set(0, 1, 0).cross(_z).normalize();
  _y.copy(_z).cross(_x);
  _matrice.makeBasis(_x, _y, _z);
  const orientation = new THREE.Quaternion().setFromRotationMatrix(_matrice);
  if (R.roulis) orientation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), R.roulis));

  // Les poignées, dans le repère de l'arme
  const ecartMains = THREE.MathUtils.clamp(R.ecartMains[2] * longueur, R.ecartMains[0], R.ecartMains[1]);
  const poigneeD = new THREE.Vector3(0, hauteurCanon - R.hauteurPoignee, R.poigneeDroite * longueur);
  const poigneeG = new THREE.Vector3(0, hauteurCanon - R.hauteurGarde, poigneeD.z - ecartMains);

  const longueurDroit = enPerso(droite.milieu).distanceTo(epauleD) + enPerso(droite.main).distanceTo(enPerso(droite.milieu));
  const longueurGauche = enPerso(gauche.milieu).distanceTo(epauleG) + enPerso(gauche.main).distanceTo(enPerso(gauche.milieu));
  const droiteDir = gaucheDir.clone().negate();

  // Pose l'arme de sorte que la main droite soit à `devant` / `bas` du milieu des épaules, puis renvoie les deux cibles (repère perso)
  const placer = (devant, bas) => {
    const cibleD = milieuEpaules.clone().addScaledVector(droiteDir, 0.12).add(new THREE.Vector3(0, bas, devant));
    const decalage = poigneeD.clone().applyQuaternion(orientation);
    arme.quaternion.copy(orientation);
    arme.position.copy(cibleD).sub(decalage);
    arme.updateMatrix();
    arme.updateWorldMatrix(true, true);
    const cibleG = poigneeG.clone().applyQuaternion(orientation).add(arme.position);
    return { cibleD, cibleG };
  };
  // Rapport « distance épaule → cible » / « longueur du bras » : au-dessus de `confort`, le bras serait presque tendu
  const effort = ({ cibleD, cibleG }) => Math.max(cibleD.distanceTo(epauleD) / longueurDroit, cibleG.distanceTo(epauleG) / longueurGauche);

  let meilleur = null;
  let essai = -1;
  R.essais.forEach(([devant, bas], i) => {
    const cibles = placer(devant, bas);
    const e = effort(cibles);
    if (!meilleur || e < meilleur.effort) meilleur = { effort: e, devant, bas };
    if (essai < 0 && e <= R.confort) essai = i;
  });
  const choix = essai >= 0 ? R.essais[essai] : [meilleur.devant, meilleur.bas];

  // Vers où pointent les coudes (repère du personnage ; on les passe dans le monde à chaque image : le personnage peut tourner)
  const coudeD = new THREE.Vector3(droiteDir.x * R.coudeDroit[0], R.coudeDroit[1], R.coudeDroit[2]);
  const coudeG = new THREE.Vector3(gaucheDir.x * R.coudeGauche[0], R.coudeGauche[1], R.coudeGauche[2]);
  const poleDroit = new THREE.Vector3();
  const poleGauche = new THREE.Vector3();

  const etat = { ok: false, ecart: Infinity, essai, choix };
  const tempo = new THREE.Vector3();
  const axeCote = new THREE.Vector3();
  const qSouffle = new THREE.Quaternion();

  // Une image de la pose : `temps` (secondes) fait respirer le buste et balancer l'arme tout doucement
  function mettreAJour(temps = 0) {
    perso.updateWorldMatrix(true, true);
    restaurer();
    // La respiration : le buste se penche de moins d'un degré
    if (buste) {
      axeCote.set(1, 0, 0).transformDirection(perso.matrixWorld);
      qSouffle.setFromAxisAngle(axeCote, Math.sin(temps * 1.7) * 0.012);
      tournerOs(buste, qSouffle);
    }
    // L'arme bouge un peu avec le souffle ; les mains la suivent
    const sx = Math.sin(temps * 0.9) * 0.004;
    const sy = Math.sin(temps * 1.7 + 0.6) * 0.006;
    const cibles = placer(choix[0], choix[1]);
    arme.position.x += sx;
    arme.position.y += sy;
    arme.updateWorldMatrix(true, true);
    cibles.cibleD.x += sx;
    cibles.cibleD.y += sy;
    cibles.cibleG.x += sx;
    cibles.cibleG.y += sy;

    poleDroit.copy(coudeD).transformDirection(perso.matrixWorld);
    poleGauche.copy(coudeG).transformDirection(perso.matrixWorld);
    let pire = 0;
    for (const [bras, cible, pole] of [[droite, cibles.cibleD, poleDroit], [gauche, cibles.cibleG, poleGauche]]) {
      tempo.copy(cible).applyMatrix4(perso.matrixWorld);
      // 1er passage : direction de l'avant-bras ; 2e passage : le poignet se place avant la paume
      resoudreBras(bras, tempo, pole);
      bras.main.getWorldPosition(_c);
      bras.milieu.getWorldPosition(_b);
      _t.copy(_c).sub(_b).normalize();
      const poignet = tempo.clone().addScaledVector(_t, -R.paume);
      restaurerBras(bras);
      resoudreBras(bras, poignet, pole);
      bras.main.getWorldPosition(_c);
      pire = Math.max(pire, _c.distanceTo(poignet));
    }
    etat.ecart = pire;
    etat.ok = Number.isFinite(pire) && pire <= tolerance && essai >= 0;
    return etat;
  }

  function restaurerBras(b) {
    for (const o of [b.haut, b.milieu, b.main]) o.quaternion.copy(repos[mobiles.indexOf(o)]);
    b.haut.updateWorldMatrix(false, true);
  }

  // Première image : on sait tout de suite si la pose a réussi
  mettreAJour(0);
  return {
    get ok() {
      return etat.ok;
    },
    get ecart() {
      return etat.ecart;
    },
    get essai() {
      return etat.essai;
    },
    // Le meilleur « effort » trouvé (distance épaule→cible / longueur du bras) : au-dessus de `confort`, aucune position n'était tenable
    get effort() {
      return meilleur.effort;
    },
    mettreAJour,
    // Remet le personnage dans sa pose de repos (bras le long du corps)
    liberer: () => {
      restaurer();
      perso.updateWorldMatrix(true, true);
    },
  };
}

// Repli : l'arme pendue à la main droite du personnage (si les os des deux bras ne sont pas tous là mais que la main droite l'est).
// Renvoie une fonction à appeler à chaque image, ou null s'il n'y a pas de main droite.
export function tenirDansLaMainDroite({ perso, racine, arme }) {
  let main = null;
  racine.traverse((o) => {
    if (o.isBone && nettoyer(o.name) === 'righthand') main = o;
  });
  if (!main) return null;
  const orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, Math.PI + 0.3, 0, 'YXZ')); // canon vers l'avant, un peu bas
  const mondeVersPerso = new THREE.Matrix4();
  const position = new THREE.Vector3();
  return () => {
    perso.updateWorldMatrix(true, true);
    mondeVersPerso.copy(perso.matrixWorld).invert();
    main.getWorldPosition(position).applyMatrix4(mondeVersPerso);
    arme.quaternion.copy(orientation);
    arme.position.copy(position);
    arme.updateWorldMatrix(true, true);
  };
}
