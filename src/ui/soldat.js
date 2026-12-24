// Soldat de secours (Claude C) : une silhouette faite de formes simples, tenant un fusil en formes simples.
// Elle sert quand les fichiers du vrai personnage (public/models/private/, absents de GitHub) ne sont pas là,
// par exemple sur le site publié : le lobby n'est jamais vide. Il regarde vers +Z, ses pieds sont à y = 0.
//   fusilSimple()      le fusil seul (aussi utilisé quand seul le fichier de l'arme manque) : { modele, bouche, longueur }
//   construireSoldat() { groupe, liberer() }
import * as THREE from 'three';

// Un fusil de formes simples ; canon vers -Z, origine au centre (comme les modèles de B)
export function fusilSimple() {
  const groupe = new THREE.Group();
  const acier = new THREE.MeshLambertMaterial({ color: 0x28333a });
  const sombre = new THREE.MeshLambertMaterial({ color: 0x151b1f });
  const pieces = [
    [0.06, 0.1, 0.5, 0, 0.02, 0.0, acier], // boîtier
    [0.03, 0.03, 0.34, 0, 0.04, -0.42, sombre], // canon
    [0.05, 0.1, 0.22, 0, 0.0, 0.34, sombre], // crosse
    [0.04, 0.14, 0.07, 0, -0.1, 0.02, sombre], // chargeur
    [0.045, 0.1, 0.05, 0, -0.07, 0.17, sombre], // poignée
    [0.04, 0.05, 0.14, 0, 0.1, -0.02, acier], // viseur
  ];
  for (const [l, h, p, x, y, z, matiere] of pieces) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere);
    m.position.set(x, y, z);
    groupe.add(m);
  }
  return { modele: groupe, bouche: [0, 0.04, -0.59], longueur: 0.95 };
}

export function construireSoldat() {
  const groupe = new THREE.Group();
  const jetables = [];
  const matiere = (couleur) => {
    const m = new THREE.MeshLambertMaterial({ color: couleur });
    jetables.push(m);
    return m;
  };
  const tissu = matiere(0x232d33);
  const gilet = matiere(0x2c3a40);
  const sable = matiere(0x6d6140);
  const visiere = new THREE.MeshBasicMaterial({ color: 0x35d6c8 });
  jetables.push(visiere);
  const ajouter = (geometrie, mat, x, y, z) => {
    jetables.push(geometrie);
    const m = new THREE.Mesh(geometrie, mat);
    m.position.set(x, y, z);
    groupe.add(m);
    return m;
  };
  // Un segment entre deux points (jambe, bras)
  const segment = (a, b, rayon, mat) => {
    const longueur = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(rayon, rayon * 0.85, longueur, 10);
    jetables.push(g);
    const m = new THREE.Mesh(g, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    groupe.add(m);
    return m;
  };

  // Corps
  ajouter(new THREE.BoxGeometry(0.34, 0.2, 0.2), tissu, 0, 0.95, 0); // bassin
  ajouter(new THREE.BoxGeometry(0.4, 0.5, 0.24), gilet, 0, 1.28, 0); // buste (gilet)
  ajouter(new THREE.BoxGeometry(0.1, 0.12, 0.05), sable, 0, 1.3, 0.14); // poche
  ajouter(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10), tissu, 0, 1.58, 0); // cou
  ajouter(new THREE.SphereGeometry(0.105, 16, 12), tissu, 0, 1.67, 0); // tête
  const casque = ajouter(new THREE.SphereGeometry(0.125, 16, 12), gilet, 0, 1.7, -0.005); // casque
  casque.scale.set(1, 0.8, 1.05);
  ajouter(new THREE.BoxGeometry(0.15, 0.045, 0.04), visiere, 0, 1.675, 0.105); // visière
  // Jambes
  for (const cote of [-1, 1]) {
    segment(new THREE.Vector3(cote * 0.1, 0.9, 0), new THREE.Vector3(cote * 0.11, 0.1, 0), 0.075, tissu);
    ajouter(new THREE.BoxGeometry(0.12, 0.1, 0.27), sable, cote * 0.11, 0.05, 0.05); // botte
  }

  // L'arme, tenue en biais devant le buste (la gauche du personnage est du côté +X), la bouche vers le bas
  const { modele: fusil } = fusilSimple();
  const dir = new THREE.Vector3(Math.sin(0.7), -Math.sin(0.5), Math.cos(0.7)).normalize();
  const z = dir.clone().negate();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  const y = z.clone().cross(x);
  fusil.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  fusil.position.set(-0.05, 1.18, 0.3);
  groupe.add(fusil);
  fusil.updateMatrixWorld(true);
  const poignee = (zLocal, yLocal) => new THREE.Vector3(0, yLocal, zLocal).applyMatrix4(fusil.matrixWorld);
  const mainD = poignee(0.17, -0.04);
  const mainG = poignee(-0.2, 0.0);

  // Les bras : de l'épaule à la main, avec un coude plié vers l'extérieur et le bas
  for (const [epaule, main, cote] of [[new THREE.Vector3(-0.26, 1.46, 0), mainD, -1], [new THREE.Vector3(0.26, 1.46, 0), mainG, 1]]) {
    const distance = epaule.distanceTo(main);
    const demi = Math.min(0.3, distance / 2 - 0.001);
    const coude = epaule.clone().add(main).multiplyScalar(0.5).add(new THREE.Vector3(cote * 0.6, -1, -0.2).normalize().multiplyScalar(Math.sqrt(Math.max(0, 0.3 * 0.3 - demi * demi))));
    segment(epaule, coude, 0.055, tissu);
    segment(coude, main, 0.048, tissu);
    const gant = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), sable);
    jetables.push(gant.geometry);
    gant.position.copy(main);
    groupe.add(gant);
  }

  return { groupe, liberer: () => jetables.forEach((j) => j.dispose?.()) };
}
