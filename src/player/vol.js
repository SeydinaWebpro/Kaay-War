// Vol du joueur (Claude A) : avion → chute libre → parachute → atterrissage (bataille royale).
//
//   game.player.entrerAvion(() => ({ x, y, z }))  // le joueur voyage dans l'avion ; Espace pour sauter
//   game.player.sauter(x, y, z)                   // saute tout de suite de ce point (sans avion)
//   game.player.ouvrirParachute()                 // (Espace aussi) ; ouverture automatique à 150 m du sol
//   game.player.estEnVol() / phaseVol()           // null | 'avion' | 'chute' | 'parachute'
//   game.player.avionDeTest()                     // petit avion invisible qui traverse l'île, pour essayer
// Événements : 'player:jumped' { x, y, z }, 'player:parachute' { x, y, z }, 'player:landed' { x, y, z, vitesse }
//
// Chute libre : regarder vers le bas = tomber vite tout droit ; regarder devant = planer vers l'avant.
// Z/S ajustent la vitesse avant, Q/D déplacent sur le côté. Parachute : descente lente, Z avance, Q/D virent.
import * as THREE from 'three';

const HAUTEUR_YEUX = 1.7;
const CHUTE_VERT_MIN = 22;     // m/s : vitesse de chute en planant (regard à l'horizontale)
const CHUTE_VERT_MAX = 58;     // m/s : en piqué (regard vers le bas)
const CHUTE_AVANT_MAX = 34;    // m/s : vitesse vers l'avant en planant
const CHUTE_AVANT_MIN = 5;     // m/s : vitesse vers l'avant en piqué
const CHUTE_COTE = 12;         // m/s : déplacement sur le côté
const PARA_VERT = 6.5;         // m/s : descente sous parachute
const PARA_AVANT = 11;         // m/s : avance sous parachute (Z)
const PARA_COTE = 6;           // m/s
const ACCEL = 18;              // m/s² : rapidité avec laquelle on atteint la vitesse voulue
const ACCEL_PARA = 20;         // m/s² : freinage à l'ouverture du parachute (de 58 à 6,5 m/s en ~2,6 s, ~65 m)
const OUVERTURE_AUTO = 150;    // m au-dessus du sol : le parachute s'ouvre tout seul (150 m au plus ; 90 m au moins pour sauter d'un avion bas)
const OUVERTURE_MIN = 90;      // m : il faut ~82 m pour freiner de 58 à 6,5 m/s
const VITESSE_SECURITE = 14;   // m/s : au-delà, l'atterrissage fait mal
const DEGATS_PAR_MS = 5;       // points de vie par m/s au-dessus de la vitesse de sécurité

const LIMITE_ILE = 188;        // m : on ne sort pas au-dessus de la mer (le monde peut dire autre chose avec world.demiTaille)
const TOUCHES = { avant: 'KeyW', arriere: 'KeyS', gauche: 'KeyA', droite: 'KeyD' };

export function createVol(game, { look, movement, bloquerArmes, degats, son } = {}) {
  const camera = game.camera;
  const monde = () => game.world ?? {};
  const touches = new Set();
  let phase = null;           // null | 'avion' | 'chute' | 'parachute'
  let positionAvion = null;   // () => { x, y, z }
  let ancienneAvion = null;
  const v = { x: 0, y: 0, z: 0 }; // vitesse du joueur (y positif = vers le bas : on stocke la chute)

  // --- Parachute (voile hémisphérique + cordes), visible quand on regarde en l'air ---
  const voile = new THREE.Group();
  voile.visible = false;
  {
    const toile = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe8552f, side: THREE.DoubleSide }),
    );
    toile.scale.y = 0.55;
    toile.raycast = () => {};
    voile.add(toile);
    const matCorde = new THREE.LineBasicMaterial({ color: 0x222222 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4), new THREE.Vector3(0, -2.4, 0)]);
      const l = new THREE.Line(g, matCorde);
      l.raycast = () => {};
      voile.add(l);
    }
  }
  game.scene.add(voile);

  // --- Affichage : altitude, vitesse, consigne ---
  const hud = document.createElement('div');
  hud.style.cssText =
    'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:44;display:none;padding:8px 18px;text-align:center;' +
    'background:rgba(0,0,0,0.4);color:#fff;font:bold 18px sans-serif;border-radius:8px;pointer-events:none;text-shadow:0 1px 3px #000;';
  document.body.append(hud);

  const sol = (x, z, piedsY) => {
    const m = monde();
    if (typeof m.groundHeightAt !== 'function') return 0;
    const h = m.groundHeightAt(x, z, piedsY);
    return Number.isFinite(h) ? h : 0;
  };

  function afficher() {
    if (!phase) { hud.style.display = 'none'; atmosphereNormale(); sons(); return; }
    hud.style.display = 'block';
    const hauteur = Math.max(0, camera.position.y - HAUTEUR_YEUX - sol(camera.position.x, camera.position.z, camera.position.y - HAUTEUR_YEUX));
    atmosphere(hauteur);
    sons();
    if (phase === 'avion') hud.textContent = 'Dans l\u2019avion · Espace : sauter';
    else if (phase === 'chute') hud.textContent = `Chute libre · ${Math.round(hauteur)} m · ${Math.round(v.y)} m/s · Espace : parachute`;
    else hud.textContent = `Parachute · ${Math.round(hauteur)} m · Z : avancer, Q/D : virer`;
  }

  // --- Atmosphère : de haut, la brume est lointaine et la caméra voit loin ; plus on descend, plus tout devient net ---
  let base = null; // réglages normaux de la brume et de la caméra, retenus au début du vol
  function atmosphere(hauteur) {
    const brume = game.scene?.fog;
    if (!base) base = { near: brume?.near, far: brume?.far, camFar: camera.far };
    const h = Math.max(0, hauteur);
    if (brume && Number.isFinite(base.far)) {
      brume.near = base.near + 0.3 * h;
      brume.far = base.far + 2.5 * h; // de très haut, l'île est voilée de loin et se précise en descendant
    }
    if (Number.isFinite(base.camFar)) {
      const loin = Math.min(3500, Math.max(base.camFar, (brume?.far ?? base.camFar) + 100));
      if (Math.abs(camera.far - loin) > 10) { camera.far = loin; camera.updateProjectionMatrix?.(); }
    }
  }
  function atmosphereNormale() {
    if (!base) return;
    const brume = game.scene?.fog;
    if (brume && Number.isFinite(base.far)) { brume.near = base.near; brume.far = base.far; }
    if (Number.isFinite(base.camFar)) { camera.far = base.camFar; camera.updateProjectionMatrix?.(); }
    base = null;
  }
  let depuisSaut = 0;
  let seuilOuverture = OUVERTURE_AUTO; // fixé à chaque saut selon la hauteur de départ
  function sons() {
    if (!phase) { son?.ambiance?.({ moteur: 0, vent: 0 }); return; }
    if (phase === 'avion') son?.ambiance?.({ moteur: 0.8, vent: 0.1 });
    else if (phase === 'chute') son?.ambiance?.({ moteur: Math.max(0, 0.35 - depuisSaut * 0.15), vent: 0.3 + 0.7 * Math.min(1, v.y / 58) });
    else son?.ambiance?.({ moteur: 0, vent: 0.15 + 0.15 * Math.min(1, v.y / 20) });
  }

  const pressee = (nom) => (touches.has(TOUCHES[nom]) ? 1 : 0);

  function sauter(x, y, z, heritage = null) {
    if (phase === 'chute' || phase === 'parachute') return false;
    phase = 'chute';
    depuisSaut = 0;
    // Sauter de haut : on garde 150 m ; d'un avion bas (170 m), le parachute s'ouvre plus bas pour que la chute dure un peu
    const hauteurSaut = y - HAUTEUR_YEUX - sol(x, z, y - HAUTEUR_YEUX);
    seuilOuverture = Math.min(OUVERTURE_AUTO, Math.max(OUVERTURE_MIN, hauteurSaut * 0.5));
    positionAvion = null;
    camera.position.set(x, y, z);
    v.x = heritage?.x ?? 0; v.y = 0; v.z = heritage?.z ?? 0;
    bloquerArmes?.(true);
    game.events?.emit?.('player:jumped', { x, y, z });
    afficher();
    return true;
  }

  function ouvrirParachute() {
    if (phase !== 'chute') return false;
    phase = 'parachute';
    voile.visible = true;
    const p = camera.position;
    voile.position.set(p.x, p.y + 2.6, p.z);
    voile.rotation.y = look.getYaw();
    game.events?.emit?.('player:parachute', { x: p.x, y: p.y, z: p.z });
    son?.jouer('ouverture');
    afficher();
    return true;
  }

  function atterrir(x, z, piedsY) {
    const vitesse = v.y;
    phase = null;
    voile.visible = false;
    positionAvion = null;
    movement.reset(x, piedsY, z); // debout, aux pieds du point d'atterrissage
    bloquerArmes?.(false);
    if (vitesse > VITESSE_SECURITE) degats?.(Math.round((vitesse - VITESSE_SECURITE) * DEGATS_PAR_MS));
    else son?.jouer('atterrissage', { force: Math.min(1, vitesse / 12) });
    game.events?.emit?.('player:landed', { x, y: piedsY, z, vitesse });
    afficher();
  }

  document.addEventListener('keydown', (e) => {
    touches.add(e.code);
    if (e.code !== 'Space' || e.repeat || !look.isLocked()) return;
    if (phase === 'avion') {
      const p = camera.position;
      sauter(p.x, p.y, p.z, v);
    } else if (phase === 'chute') ouvrirParachute();
  });
  document.addEventListener('keyup', (e) => touches.delete(e.code));
  window.addEventListener('blur', () => touches.clear());

  // Approche une valeur vers sa cible, d'au plus `pas`
  const vers = (actuel, cible, pas) => (Math.abs(cible - actuel) <= pas ? cible : actuel + Math.sign(cible - actuel) * pas);

  return {
    actif: () => phase !== null,
    phase: () => phase,
    sauter,
    ouvrirParachute,
    // Le joueur voyage dans l'avion : sa caméra suit `position()` ; il peut regarder partout mais pas bouger.
    entrerAvion(position) {
      phase = 'avion';
      positionAvion = position;
      ancienneAvion = null;
      v.x = v.y = v.z = 0;
      bloquerArmes?.(true);
      const p = position();
      camera.position.set(p.x, p.y, p.z);
      afficher();
    },
    // Annule le vol (mort, nouvelle partie)
    annuler() {
      phase = null;
      positionAvion = null;
      voile.visible = false;
      afficher();
    },
    // Vitesse de chute et position pour les tests / le HUD
    vitesse: () => ({ ...v }),
    update(dt) {
      if (!phase) return;
      const p = camera.position;
      if (phase === 'avion') {
        const a = positionAvion();
        if (ancienneAvion && dt > 0) { v.x = (a.x - ancienneAvion.x) / dt; v.z = (a.z - ancienneAvion.z) / dt; }
        ancienneAvion = { x: a.x, z: a.z };
        p.set(a.x, a.y, a.z);
        afficher();
        return;
      }
      depuisSaut += dt;
      const yaw = look.getYaw();
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);   // devant
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);    // à droite
      const avance = pressee('avant') - pressee('arriere');
      const cote = pressee('droite') - pressee('gauche');
      let cibleVert, cibleX, cibleZ, accel;
      if (phase === 'chute') {
        const incl = Math.min(1, Math.max(0, -look.getPitch() / (Math.PI / 2))); // 0 = horizontal, 1 = tout droit vers le bas
        cibleVert = CHUTE_VERT_MIN + (CHUTE_VERT_MAX - CHUTE_VERT_MIN) * incl;
        const h = (CHUTE_AVANT_MAX + (CHUTE_AVANT_MIN - CHUTE_AVANT_MAX) * incl) * (1 + 0.25 * avance);
        cibleX = fx * h + rx * cote * CHUTE_COTE;
        cibleZ = fz * h + rz * cote * CHUTE_COTE;
        accel = ACCEL;
      } else {
        cibleVert = PARA_VERT;
        const h = avance > 0 ? PARA_AVANT : avance < 0 ? -3 : 1.5;
        cibleX = fx * h + rx * cote * PARA_COTE;
        cibleZ = fz * h + rz * cote * PARA_COTE;
        accel = ACCEL_PARA;
      }
      v.y = vers(v.y, cibleVert, accel * dt);
      v.x = vers(v.x, cibleX, ACCEL * dt);
      v.z = vers(v.z, cibleZ, ACCEL * dt);

      // Déplacement ; B repousse hors des murs
      const piedsAvant = p.y - HAUTEUR_YEUX;
      const pos = { x: p.x + v.x * dt, z: p.z + v.z * dt };
      if (typeof monde().resolveMove === 'function') monde().resolveMove(pos, 0.3, piedsAvant);
      const limite = Number.isFinite(monde().demiTaille) ? monde().demiTaille - 2 : LIMITE_ILE;
      pos.x = Math.max(-limite, Math.min(limite, pos.x));
      pos.z = Math.max(-limite, Math.min(limite, pos.z));
      const piedsApres = piedsAvant - v.y * dt;
      const surface = sol(pos.x, pos.z, piedsAvant);
      if (piedsApres <= surface) { p.set(pos.x, surface + HAUTEUR_YEUX, pos.z); atterrir(pos.x, pos.z, surface); return; }
      p.set(pos.x, piedsApres + HAUTEUR_YEUX, pos.z);

      // Parachute automatique : on ne s'écrase pas par distraction
      if (phase === 'chute' && piedsApres - sol(pos.x, pos.z, piedsApres) < seuilOuverture) ouvrirParachute();
      if (phase === 'parachute') {
        voile.position.set(pos.x, p.y + 2.6, pos.z);
        voile.rotation.y = yaw;
      }
      afficher();
    },
  };
}

// Petit avion invisible qui traverse l'île d'ouest en est à 500 m, en boucle : pour essayer le saut sans attendre le mode de jeu.
export function creerAvionDeTest({ altitude = 500, vitesse = 40, demi = 200, z = -30 } = {}) {
  const pos = { x: -demi, y: altitude, z };
  return {
    position: () => pos,
    update(dt) { pos.x += vitesse * dt; if (pos.x > demi) pos.x = -demi; },
  };
}
