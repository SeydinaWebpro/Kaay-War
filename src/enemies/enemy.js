// Un ennemi (bot). Pour l'instant : une forme simple (une "pilule" + une tête + une visière).
// Il respecte CONTRACT.md : object3D, alive, takeDamage(amount, info).
// Les modèles 3D de personnages viendront plus tard, sans changer ce contrat.

const VIE_MAX = 100;
const DUREE_FLASH = 0.1; // secondes pendant lesquelles le bot devient rouge quand il est touché
const VITESSE_ROTATION = 4; // radians par seconde (4 ≈ un demi-tour en 0,8 s)

// position : THREE.Vector3 (au sol)
// onDeath(enemy) : appelée une seule fois, au moment où le bot meurt
export function createEnemy(game, position, onDeath) {
  const { THREE } = game;

  const COULEUR_NORMALE = new THREE.Color(0x3b6ea5); // bleu
  const COULEUR_TOUCHE = new THREE.Color(0xff3030); // rouge

  // Un seul matériau pour le corps et la tête : changer sa couleur colore tout le bot.
  const material = new THREE.MeshStandardMaterial({ color: COULEUR_NORMALE });
  // La visière a son propre matériau : elle reste jaune, même quand le bot est touché.
  const materialVisiere = new THREE.MeshStandardMaterial({ color: 0xffd34d });

  // Capsule : hauteur totale = 0.8 + 2 × 0.35 = 1.5 m. Elle est posée au sol (y = 0).
  const corps = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 4, 12), material);
  corps.position.y = 0.75;
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), material);
  tete.position.y = 1.65;
  // La visière marque l'AVANT du bot : on voit ainsi où il regarde.
  // Convention : l'avant du bot est son axe +Z (quand rotation.y = 0, il regarde vers +Z).
  const visiere = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), materialVisiere);
  visiere.position.set(0, 1.68, 0.17);

  // Le groupe est ce que les armes de A visent (object3D dans le contrat).
  const object3D = new THREE.Group();
  object3D.add(corps, tete, visiere);
  object3D.position.copy(position);

  let flash = 0; // temps restant (en secondes) pendant lequel le bot reste rouge

  const enemy = {
    object3D,
    alive: true,
    health: VIE_MAX,

    // Appelée par les armes de A. "info" est ignoré pour l'instant.
    takeDamage(amount, info) {
      if (!enemy.alive || !(amount > 0)) return; // déjà mort, ou dégâts invalides
      enemy.health = Math.max(0, enemy.health - amount);
      material.color.copy(COULEUR_TOUCHE);
      flash = DUREE_FLASH;
      if (enemy.health <= 0) die();
    },

    // dt : secondes écoulées. cible : THREE.Vector3 (position du joueur), ou undefined.
    update(dt, cible) {
      if (flash > 0) {
        flash -= dt;
        if (flash <= 0) material.color.copy(COULEUR_NORMALE);
      }
      if (cible) tournerVers(cible, dt);
    },
  };

  // Tourne le bot (autour de l'axe vertical seulement) vers la cible, progressivement.
  function tournerVers(cible, dt) {
    const dx = cible.x - object3D.position.x;
    const dz = cible.z - object3D.position.z;
    if (dx * dx + dz * dz < 0.0001) return; // cible pile au même endroit : rien à viser

    const angleVoulu = Math.atan2(dx, dz); // 0 = vers +Z
    let ecart = angleVoulu - object3D.rotation.y;
    // On ramène l'écart entre -π et +π, pour tourner par le chemin le plus court.
    ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart));

    const pasMax = VITESSE_ROTATION * dt; // on ne tourne pas plus vite que ça
    object3D.rotation.y += Math.max(-pasMax, Math.min(pasMax, ecart));
  }

  function die() {
    enemy.alive = false;
    onDeath(enemy); // le gestionnaire (index.js) retire le bot de la scène et prévient les autres
    // On libère la mémoire graphique du bot.
    corps.geometry.dispose();
    tete.geometry.dispose();
    visiere.geometry.dispose();
    material.dispose();
    materialVisiere.dispose();
  }

  return enemy;
}
