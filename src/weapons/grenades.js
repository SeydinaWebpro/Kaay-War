// Grenades (Claude A) : on appuie sur F, la grenade part devant toi, rebondit sur le sol et les obstacles, et explose après 2,5 secondes.
// L'explosion fait des dégâts à tout le monde dans 7 m (ennemis ET toi) : 120 au centre, de moins en moins vers le bord.
//   const g = createGrenades(game, { son, onHit, degatsJoueur });
//   g.lancer(position, direction)   // position et direction : THREE.Vector3 (direction normalisée)
//   g.update(dt);  g.reset();  g.liste()
import * as THREE from 'three';

export const DELAI_EXPLOSION = 2.5;   // secondes
export const RAYON_EXPLOSION = 7;     // mètres
export const DEGATS_MAX = 120;        // au centre
export const VITESSE_LANCER = 16;     // m/s
const RAYON_BOULE = 0.08;
const GRAVITE = 20;
const REBOND = 0.45;                  // part de la vitesse gardée après un rebond
const FROTTEMENT = 0.75;              // ce qui reste de la vitesse à plat après un rebond au sol
const DUREE_FLASH = 0.5;

const geoBoule = new THREE.SphereGeometry(RAYON_BOULE, 10, 10);
const matBoule = new THREE.MeshStandardMaterial({ color: 0x4a5a32 });
const geoFlash = new THREE.SphereGeometry(1, 14, 14);

// Dégâts d'une explosion à `distance` mètres du centre (0 hors du rayon)
export function degatsExplosion(distance) {
  if (!(distance < RAYON_EXPLOSION)) return 0;
  return DEGATS_MAX * (1 - distance / RAYON_EXPLOSION);
}

export function createGrenades(game, { son, onHit, degatsJoueur } = {}) {
  const grenades = []; // { objet, vx, vy, vz, reste, repos }
  const flashs = [];   // { objet, age }

  function sol(x, z, y) {
    const h = typeof game.world?.groundHeightAt === 'function' ? game.world.groundHeightAt(x, z, y) : 0;
    return Math.max(0, h ?? 0);
  }

  // Sort d'une boîte (obstacle) : renvoie vrai s'il y a eu un choc
  function rebondirSurBoites(g) {
    const p = g.objet.position;
    let choc = false;
    for (const b of game.world?.colliders ?? []) {
      if (p.x < b.min.x - RAYON_BOULE || p.x > b.max.x + RAYON_BOULE || p.y < b.min.y - RAYON_BOULE || p.y > b.max.y + RAYON_BOULE || p.z < b.min.z - RAYON_BOULE || p.z > b.max.z + RAYON_BOULE) continue;
      // on est dans la boîte (agrandie du rayon) : on sort par la face la plus proche
      const sorties = [
        [p.x - (b.min.x - RAYON_BOULE), 'x', -1], [(b.max.x + RAYON_BOULE) - p.x, 'x', 1],
        [p.y - (b.min.y - RAYON_BOULE), 'y', -1], [(b.max.y + RAYON_BOULE) - p.y, 'y', 1],
        [p.z - (b.min.z - RAYON_BOULE), 'z', -1], [(b.max.z + RAYON_BOULE) - p.z, 'z', 1],
      ];
      sorties.sort((a, c) => a[0] - c[0]);
      const [prof, axe, sens] = sorties[0];
      p[axe] += sens * prof;
      g['v' + axe] = Math.abs(g['v' + axe]) * REBOND * sens;
      for (const autre of ['x', 'y', 'z']) if (autre !== axe) g['v' + autre] *= 0.85;
      choc = true;
    }
    return choc;
  }

  function avancer(g, dt) {
    const p = g.objet.position;
    if (!g.repos) {
      g.vy -= GRAVITE * dt;
      p.x += g.vx * dt; p.y += g.vy * dt; p.z += g.vz * dt;
      let choc = rebondirSurBoites(g);
      const plancher = sol(p.x, p.z, p.y) + RAYON_BOULE;
      if (p.y <= plancher) {
        p.y = plancher;
        if (g.vy < -1) choc = true;
        g.vy = Math.abs(g.vy) * REBOND;
        g.vx *= FROTTEMENT; g.vz *= FROTTEMENT;
        if (g.vy < 1.2 && Math.hypot(g.vx, g.vz) < 0.8) { g.repos = true; g.vx = g.vy = g.vz = 0; }
      }
      if (choc && g.dernierSon <= 0) { son?.jouer('rebond', { x: p.x, y: p.y, z: p.z, gain: 1.5 }); g.dernierSon = 0.12; }
    }
    g.dernierSon -= dt;
  }

  function exploser(g) {
    const c = g.objet.position;
    game.scene.remove(g.objet);
    const centre = { x: c.x, y: c.y, z: c.z };
    son?.jouer('explosion', { x: centre.x, y: centre.y, z: centre.z, gain: 3 });
    // Boule de feu : grandit vite et s'efface
    const feu = new THREE.Mesh(geoFlash, new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.85, depthWrite: false }));
    feu.position.set(centre.x, centre.y, centre.z);
    feu.scale.setScalar(0.4);
    game.scene.add(feu);
    flashs.push({ objet: feu, age: 0 });
    // Dégâts : les ennemis vivants (à hauteur de poitrine) puis le joueur
    for (const e of game.enemies?.list ?? []) {
      if (!e.alive || !e.object3D) continue;
      const p = e.object3D.position;
      const d = Math.hypot(p.x - centre.x, p.y + 1 - centre.y, p.z - centre.z);
      const degats = degatsExplosion(d);
      if (degats <= 0) continue;
      e.takeDamage(degats, { source: 'player', zone: 'explosion' });
      onHit?.(e, !e.alive, { degats, zone: 'torse', point: { x: p.x, y: p.y + 1.1, z: p.z } });
    }
    const cam = game.camera.position;
    const dj = degatsExplosion(Math.hypot(cam.x - centre.x, cam.y - centre.y, cam.z - centre.z));
    if (dj > 0) degatsJoueur?.(dj);
    game.events?.emit?.('grenade:exploded', { ...centre, rayon: RAYON_EXPLOSION });
  }

  return {
    lancer(position, direction) {
      const objet = new THREE.Mesh(geoBoule, matBoule);
      objet.position.set(position.x + direction.x * 0.6, position.y + direction.y * 0.6 - 0.1, position.z + direction.z * 0.6);
      game.scene.add(objet);
      // un petit coup vers le haut : la grenade monte avant de retomber
      const lx = direction.x, ly = direction.y + 0.25, lz = direction.z;
      const l = Math.hypot(lx, ly, lz) || 1;
      grenades.push({ objet, vx: lx / l * VITESSE_LANCER, vy: ly / l * VITESSE_LANCER, vz: lz / l * VITESSE_LANCER, reste: DELAI_EXPLOSION, repos: false, dernierSon: 0 });
      son?.jouer('lancer');
    },
    update(dt) {
      for (let i = grenades.length - 1; i >= 0; i--) {
        const g = grenades[i];
        const pas = 2; // deux petits pas : une grenade rapide ne traverse pas un mur fin
        for (let k = 0; k < pas; k++) avancer(g, dt / pas);
        g.reste -= dt;
        if (g.reste <= 0) { grenades.splice(i, 1); exploser(g); }
      }
      for (let i = flashs.length - 1; i >= 0; i--) {
        const f = flashs[i];
        f.age += dt;
        const t = f.age / DUREE_FLASH;
        if (t >= 1) { game.scene.remove(f.objet); flashs.splice(i, 1); continue; }
        f.objet.scale.setScalar(0.4 + (RAYON_EXPLOSION * 0.45) * Math.sqrt(t));
        f.objet.material.opacity = 0.85 * (1 - t);
      }
    },
    reset() {
      for (const g of grenades) game.scene.remove(g.objet);
      for (const f of flashs) game.scene.remove(f.objet);
      grenades.length = 0; flashs.length = 0;
    },
    liste: () => grenades.map((g) => ({ x: g.objet.position.x, y: g.objet.position.y, z: g.objet.position.z, reste: g.reste, repos: g.repos })),
  };
}
