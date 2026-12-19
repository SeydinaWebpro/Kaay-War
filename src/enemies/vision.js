// Vision des ennemis : "est-ce que je vois le joueur ?"
// C'est de la pure géométrie (pas besoin de Three.js) : on trace une ligne droite entre
// les yeux du bot et le joueur, et on regarde si elle traverse une boîte de collision
// du monde (CONTRACT.md : world.colliders, des THREE.Box3 avec .min et .max).

// Petit tableau réutilisé à chaque appel, pour ne pas fabriquer de nouveaux objets à
// chaque image : [début, fin] = la partie de la ligne (0 = départ, 1 = arrivée) qui est
// encore à l'intérieur de la boîte, au fur et à mesure qu'on teste les trois axes.
const portion = [0, 1];

// Pour UN axe (x, y ou z) : réduit "portion" à ce qui reste dans la tranche [min, max].
// Renvoie false dès qu'il ne reste plus rien (la ligne rate la boîte).
function rogner(origine, delta, min, max) {
  if (Math.abs(delta) < 1e-9) {
    // La ligne ne bouge pas sur cet axe : elle est dans la tranche pour toujours, ou jamais.
    return origine >= min && origine <= max;
  }
  let entree = (min - origine) / delta;
  let sortie = (max - origine) / delta;
  if (entree > sortie) {
    const tmp = entree;
    entree = sortie;
    sortie = tmp;
  }
  if (entree > portion[0]) portion[0] = entree;
  if (sortie < portion[1]) portion[1] = sortie;
  return portion[0] <= portion[1];
}

// Vrai si la ligne droite de "a" vers "b" (deux {x, y, z}) traverse la boîte.
// Les boîtes situées derrière le départ ou au-delà de l'arrivée ne comptent pas.
function ligneTraverseBoite(a, b, boite) {
  portion[0] = 0;
  portion[1] = 1;
  return (
    rogner(a.x, b.x - a.x, boite.min.x, boite.max.x) &&
    rogner(a.y, b.y - a.y, boite.min.y, boite.max.y) &&
    rogner(a.z, b.z - a.z, boite.min.z, boite.max.z)
  );
}

// Vrai si "depuis" (les yeux du bot) voit "vers" (le joueur) :
//  - il n'est pas plus loin que distanceMax (mesurée à plat, en mètres) ;
//  - aucune boîte de "colliders" n'est sur la ligne droite entre les deux.
// Le sol ne gêne pas : la ligne est à hauteur d'yeux, bien au-dessus. Un obstacle plus
// bas que la ligne (un muret) ne gêne pas non plus : on voit par-dessus.
export function voitLaCible(depuis, vers, colliders, distanceMax) {
  const dx = vers.x - depuis.x;
  const dz = vers.z - depuis.z;
  if (dx * dx + dz * dz > distanceMax * distanceMax) return false;
  for (const boite of colliders) {
    if (ligneTraverseBoite(depuis, vers, boite)) return false;
  }
  return true;
}
