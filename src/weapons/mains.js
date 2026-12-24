// Mains du joueur (Claude A) : deux bras gantés qui tiennent l'arme, dessinés avec des boîtes (aucun fichier).
// Ils sont posés DANS le groupe de l'arme : ils suivent donc le recul, la visée, la course et le rechargement.
//   const m = creerMains(THREE, def);  armeGroupe.add(m.groupe);  m.gauche.position.y = ...  (la main gauche descend pour recharger)
// Réglage par arme : `mains: { droite: [x, y, z], gauche: [x, y, z] }` dans definitions.js (position des gants dans le repère de l'arme).
export const MAINS_PAR_DEFAUT = { droite: [0.0, -0.08, 0.12], gauche: [-0.005, -0.07, -0.22] };
const BRAS = { droite: [0.35, -0.45, 0.8], gauche: [-0.5, -0.4, 0.75] }; // direction du bras, de la main vers l'épaule
const LONGUEUR_BRAS = 0.6;

export function creerMains(THREE, def = {}) {
  const manche = new THREE.MeshStandardMaterial({ color: 0x4a5a32 }); // manche vert olive
  const gant = new THREE.MeshStandardMaterial({ color: 0x1f2124 });   // gant noir
  const geoBras = new THREE.BoxGeometry(0.075, 0.075, LONGUEUR_BRAS);
  const geoGant = new THREE.BoxGeometry(0.08, 0.085, 0.11);
  const geoPouce = new THREE.BoxGeometry(0.03, 0.03, 0.07);
  const groupe = new THREE.Group();

  function main(cote) {
    const g = new THREE.Group();
    const pos = def.mains?.[cote] ?? MAINS_PAR_DEFAUT[cote];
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
    g.userData.reposY = pos[1];
    return g;
  }
  const droite = main('droite'), gauche = main('gauche');
  groupe.add(droite, gauche);
  return { groupe, droite, gauche };
}
