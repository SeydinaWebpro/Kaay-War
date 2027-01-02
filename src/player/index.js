// Joueur (Claude A). Étape 20 : caisses de munitions (en plus des trousses de soins, de l'écran de mort et de « Entrée pour rejouer »).
import { createCoeur } from './coeur.js';
import { createCameraFx } from './camera-fx.js';
import { createArmure } from './armure.js';
import { createGrenades } from '../weapons/grenades.js';
import { createMelee } from '../weapons/melee.js';
import { createLook } from './look.js';
import { createMovement } from './move.js';
import { createWeapons } from '../weapons/index.js';
import { createHud } from '../hud/index.js';
import { createSoins } from './soins.js';
import { createMunitions } from './munitions.js';
import { createSon } from '../core/son.js';
import { createButin } from './butin.js';
import { createSac } from './sac.js';
import { createMenuObjets } from './menu-objets.js';
import { createVol, creerAvionDeTest } from './vol.js';

const HAUTEUR_YEUX = 1.7;
const VIE_MAX = 100;
const DELAI_REJOUER = 1.5; // secondes après la mort avant de pouvoir rejouer (évite un appui par accident)

export function createPlayer(game) {
  const spawn = game.world.spawnPoints[0] ?? new game.THREE.Vector3(0, 0, 0);
  game.camera.position.set(spawn.x, spawn.y + HAUTEUR_YEUX, spawn.z);

  const look = createLook(game.camera, game.renderer.domElement);
  const movement = createMovement(game.camera, look, spawn.y, game.world);
  const hud = createHud(game);
  const son = createSon(); // sons fabriqués par le navigateur (pas de fichiers)
  const weapons = createWeapons(game, {
    son,
    // Pour balancer les mains : vitesse à plat, au sol ?, en train de courir ?, en glissade ?
    mouvement: () => ({ vitesse: vitesseJoueur, auSol: movement.isOnGround() && !vol.actif(), court: vitesseJoueur > 6.5 && !movement.isCrouching(), glisse: movement.isSliding(), grimpe: movement.isClimbing(), progresGrimpe: movement.climbProgress() }),
    // Menu d'objets ouvert : E et les chiffres lui appartiennent ; boîte ou caisse à portée : E l'ouvre (au lieu de ramasser par terre)
    clavierPris: (code) => (menu.estOuvert() ? code === 'KeyE' || /^Digit\d$/.test(code) : code === 'KeyE' && butin.clavierPris(game.camera.position.x, game.camera.position.z)),
    onHit: (ennemi, estMort, coup) => { hud.marqueurTouche(estMort); if (coup) hud.chiffreDegats?.(coup.point, coup.degats, coup.zone); son.jouer(estMort ? 'mort_ennemi' : 'touche'); if (estMort) hud.elimination?.(weapons.getState().nom, coup?.zone); },
  });

  let vitesseJoueur = 0, dernierX = null, dernierZ = null; // vitesse à plat (m/s), mesurée à chaque image
  const cameraFx = createCameraFx(); // balancement de la tête en marchant, plongeon à l'atterrissage
  const coeur = createCoeur(); // battements de coeur quand la vie est basse
  const armure = createArmure(); // gilet pare-balles
  // Grenades (touche F) : parties du sac, elles rebondissent puis explosent (dégâts aux ennemis et à toi)
  const grenades = createGrenades(game, {
    son,
    onHit: (ennemi, estMort, coup) => { hud.marqueurTouche(estMort); hud.chiffreDegats?.(coup.point, coup.degats, coup.zone); son.jouer(estMort ? 'mort_ennemi' : 'touche'); if (estMort) hud.elimination?.('Grenade'); },
    degatsJoueur: (n) => player.takeDamage(n),
  });
  let delaiGrenade = 0;
  // Mêlée (touche V) : coup de couteau, ou de poing si les mains sont vides
  const melee = createMelee(game, {
    son,
    onHit: (ennemi, estMort, coup) => { hud.marqueurTouche(estMort); hud.chiffreDegats?.(coup.point, coup.degats, coup.zone); son.jouer(estMort ? 'mort_ennemi' : 'touche'); if (estMort) hud.elimination?.('Mêlée'); },
    estRange: () => !!weapons.getState().rangee,
  });
  const dirMelee = new game.THREE.Vector3();
  function frapper() {
    if (vol.actif() || player.dead) return false;
    game.camera.getWorldDirection(dirMelee);
    return melee.attaquer(game.camera.position, dirMelee);
  }
  const butin = createButin(game, { son });
  // Sac à dos : kits médicaux et lots de munitions ramassés, utilisés plus tard (touches Tab, H, G)
  const sac = createSac(game, {
    son,
    vieMax: VIE_MAX,
    vieActuelle: () => player.health,
    estMort: () => player.dead,
    soigner: (pv) => { player.heal(pv); hud.flashSoin(); },
    ajouterMunitions: () => { weapons.ajouterMunitions(); hud.flashMunitions(); },
    peutRecevoirMunitions: () => weapons.peutRecevoirMunitions(),
    listeArmes: () => weapons.listeArmes(),
    bloquerTir: (bloque) => weapons.setActif(!bloque && !player.dead && !vol.actif()),
  });
  // Menu d'objets transparent : Tab = le sac, E près d'une boîte de butin ou d'une caisse larguée = la caisse et le sac
  const menu = createMenuObjets(game, {
    sac, butin, weapons, son, armure,
    position: () => game.camera.position,
    devant: () => { const yaw = look.getYaw(); return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; },
  });
  // Vol (bataille royale) : avion, chute libre, parachute, atterrissage
  const vol = createVol(game, {
    look, movement, son,
    bloquerArmes: (bloque) => weapons.setActif(!bloque && !player.dead),
    degats: (n) => player.takeDamage(n),
  });
  let avionTest = null;
  // --- Bataille Royale : au lancement du mode (événement 'mode:lance' de B), le joueur monte dans l'avion du monde (world.avion).
  // Le menu appelle rejouer() juste après lancerMode : c'est là qu'on démarre le vol (sinon respawn() l'annulerait).
  let modeCourant = null;
  let avionBranche = null;
  const DUREE_AVION = 45;
  game.events.on?.('mode:lance', (e) => { modeCourant = e?.mode ?? null; });
  function monterDansLAvion() {
    const avion = game.world?.avion;
    if (!avion || typeof avion.lancer !== 'function') { console.info('[bataille royale] pas d\u2019avion sur cette carte : on joue au sol.'); return false; }
    if (avionBranche !== avion) { // une seule fois par avion : si l'avion arrive au bout, le joueur saute tout seul
      avionBranche = avion;
      avion.surFin?.(() => { if (vol.phase() === 'avion') vol.sauter(avion.position.x, avion.position.y, avion.position.z, avion.direction ? { x: avion.direction.x * 20, z: avion.direction.z * 20 } : null); });
    }
    avion.lancer({ duree: DUREE_AVION });
    vol.entrerAvion(() => avion.position);
    return true;
  }
  document.addEventListener('keydown', (e) => {
    // Menu ouvert (le jeu est en pause, la souris est libre) : Tab, E ou Échap le referment
    if (menu.estOuvert()) {
      if (e.code === 'Tab' || e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault?.(); menu.fermer(); }
      return;
    }
    if (document.pointerLockElement !== game.renderer.domElement || player.dead || game.paused) return;
    if (e.code === 'Tab') { e.preventDefault?.(); menu.ouvrirSac(); }
    else if (e.code === 'KeyE') { if (butin.clavierPris(game.camera.position.x, game.camera.position.z)) menu.ouvrirProche(); }
    else if (e.code === 'KeyF') lancerGrenade();
    else if (e.code === 'KeyV' && !e.repeat) frapper();
    else if (e.code === 'KeyH') sac.utiliserKit();
    else if (e.code === 'KeyG') sac.utiliserLot();
  });
  const dirGrenade = new game.THREE.Vector3();
  function lancerGrenade() {
    if (delaiGrenade > 0 || vol.actif()) return false;
    if (!sac.retirerGrenade()) { sac.dire?.('Aucune grenade dans le sac'); return false; }
    game.camera.getWorldDirection(dirGrenade);
    grenades.lancer(game.camera.position, dirGrenade);
    delaiGrenade = 0.7;
    return true;
  }
  const FOV_DEFAUT = game.camera.fov;
  let baseFov = game.camera.fov; // champ de vision normal (réglable)
  const FOV_MIN = 60, FOV_MAX = 110;
  const CLE_FOV = 'kaaywar.fov', CLE_RADAR = 'kaaywar.radar';
  function appliquerFovBase(v) {
    const f = Math.min(FOV_MAX, Math.max(FOV_MIN, Math.round(Number(v)) || baseFov));
    baseFov = f;
    weapons.setFovBase(f);
    if (!(game.camera.fov === undefined)) { game.camera.fov = f; game.camera.updateProjectionMatrix?.(); }
    return f;
  }
  let radarAffiche = true;
  try { if (localStorage.getItem(CLE_RADAR) === '0') { radarAffiche = false; hud.setRadarVisible(false); } } catch { /* stockage indisponible */ }
  try { const m = Number(localStorage.getItem(CLE_FOV)); if (m > 0) appliquerFovBase(m); } catch { /* stockage indisponible */ }
  const soins = createSoins(game); // trousses de soins posées dans la ville
  const munitions = createMunitions(game); // caisses de munitions posées dans la ville

  // Sensibilité de la souris choisie par le joueur : mémorisée dans le navigateur (si possible).
  const CLE_SENSIBILITE = 'kaaywar.sensibilite';
  try {
    const memorisee = Number(localStorage.getItem(CLE_SENSIBILITE));
    if (memorisee > 0) look.setReglage(memorisee);
  } catch { /* stockage indisponible : on garde la valeur normale */ }

  let distancePas = 0;
  const dernierPas = { x: game.camera.position.x, y: game.camera.position.y, z: game.camera.position.z };
  let enLair = false, yMaxLair = -Infinity, yDepartLair = Infinity;
  // Bruits des ennemis : chacun fait un pas tous les 2,4 m, et un bruit sourd s'il retombe après un saut.
  const memoireEnnemis = new WeakMap(); // ennemi -> { x, y, z, distance, enLair, yMax }
  function sonsDesEnnemis() {
    const liste = game.enemies?.list;
    if (!liste) return;
    const cam = game.camera.position;
    for (const e of liste) {
      if (!e.alive || !e.object3D) { memoireEnnemis.delete(e); continue; }
      const p = e.object3D.position;
      const m = memoireEnnemis.get(e);
      if (!m) { memoireEnnemis.set(e, { x: p.x, y: p.y, z: p.z, distance: 0, enLair: false, yMax: p.y }); continue; }
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      const proche = Math.hypot(p.x - cam.x, p.z - cam.z) < 60;
      const auSol = Math.abs(p.y - m.y) < 0.03;
      if (auSol && d > 0 && d < 2) {
        m.distance += d;
        if (m.distance >= 2.4) { m.distance = 0; if (proche) son.jouer('pas', { x: p.x, y: p.y + 0.1, z: p.z, gain: 2.5 }); }
      }
      if (!auSol) { m.enLair = true; m.yMax = Math.max(m.yMax, p.y, m.y); }
      else if (m.enLair) {
        m.enLair = false;
        const chute = m.yMax - p.y;
        if (chute > 0.2 && proche) son.jouer('atterrissage', { x: p.x, y: p.y, z: p.z, force: Math.min(1, chute / 3), gain: 2 });
        m.yMax = p.y;
      }
      m.x = p.x; m.y = p.y; m.z = p.z;
      m.actif = d > 0.002 ? 0.8 : Math.max(0, (m.actif ?? 0) - dtEnnemis); // bouge = fait du bruit (encore 0,8 s après)
    }
  }
  let dtEnnemis = 0.016;
  // Les ennemis proches qui font du bruit (ou très près), vus depuis notre regard : angle 0 = devant, positif = à droite
  const PORTEE_DIRECTION = 35, TRES_PRES = 8;
  function directionsEnnemis() {
    const cam = game.camera.position, yaw = look.getYaw();
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const liste = [];
    for (const e of game.enemies?.list ?? []) {
      const m = memoireEnnemis.get(e);
      if (!e.alive || !e.object3D || !m) continue;
      const dx = e.object3D.position.x - cam.x, dz = e.object3D.position.z - cam.z, distance = Math.hypot(dx, dz);
      if (distance > PORTEE_DIRECTION || (!(m.actif > 0) && distance > TRES_PRES)) continue;
      liste.push({ angle: Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz), distance });
    }
    return liste;
  }
  // Un ennemi vient de nous tirer dessus : le coup part de l'ennemi vivant le plus proche
  function sonTirEnnemi() {
    const cam = game.camera.position;
    let meilleur = null, md = Infinity;
    for (const e of game.enemies?.list ?? []) {
      if (!e.alive || !e.object3D) continue;
      const d = Math.hypot(e.object3D.position.x - cam.x, e.object3D.position.z - cam.z);
      if (d < md) { md = d; meilleur = e; }
    }
    if (!meilleur) return;
    const p = meilleur.object3D.position;
    son.jouer('tir', { arme: 'Fusil automatique', x: p.x, y: p.y + 1.3, z: p.z });
  }
  let depuisMort = 0;        // secondes écoulées depuis la mort
  let consigneAffichee = false;

  const player = {
    health: 100,
    look,
    movement,
    weapons,
    grenades, lancerGrenade, // grenades : lancerGrenade() = touche F
    melee, frapper, // mêlée : frapper() = touche V
    armure, // gilet : armure.niveau() (0 à 100), armure.equiper(valeur)
    get dead() {
      return this.health <= 0;
    },
    getPosition: () => game.camera.position.clone(),
    // Pour la carte (touche M) : emplacements des objets ramassables.
    objetsPourCarte: () => ({
      trousses: soins.liste(), caisses: munitions.liste(), armes: weapons.listePickups(),
      // Caisses larguées par l'avion de B (posées au sol) ; grisées quand elles sont vides
      largages: (game.world?.largages?.positions?.() ?? []).filter((c) => c.posee).map((c) => ({ x: c.x, z: c.z, actif: !c.ouverte || butin.liste().some((b) => Math.hypot(b.x - c.x, b.z - c.z) < 1 && b.nb > 0) })),
    }),
    menuObjets: menu, // menu d'objets : menuObjets.ouvrirSac(), ouvrirProche(), fermer(), estOuvert()
    // --- Bataille royale : vol (voir src/player/vol.js) ---
    entrerAvion: (position) => vol.entrerAvion(position),
    sauter: (x, y, z) => vol.sauter(x, y, z),
    ouvrirParachute: () => vol.ouvrirParachute(),
    estEnVol: () => vol.actif(),
    phaseVol: () => vol.phase(),
    // Pour essayer sans le mode de jeu : monte dans un avion invisible qui traverse l'île (console : game.player.avionDeTest())
    avionDeTest() {
      avionTest = creerAvionDeTest();
      vol.annuler();
      vol.entrerAvion(avionTest.position);
      return avionTest;
    },
    son, // sons du jeu (son.jouer('nom'), son.setVolume...) : utile aux menus
    sac, // sac à dos : sac.etat() = { kits, lots }
    butin, // boîtes de butin des ennemis morts : butin.liste(), butin.poser(x, z)

    // --- Pour les menus (Claude C) ---
    // Sensibilité de la souris : multiplicateur (1 = normal, de 0,2 à 3). Mémorisée pour la prochaine fois.
    setSensibilite(valeur) {
      const v = look.setReglage(valeur);
      try { localStorage.setItem(CLE_SENSIBILITE, String(v)); } catch { /* pas grave */ }
      return v;
    },
    getSensibilite: () => look.getReglage(),
    // Champ de vision normal en degrés (de 60 à 110, normal = celui de la caméra au départ). Mémorisé.
    setChampVision(valeur) {
      const f = appliquerFovBase(valeur);
      try { localStorage.setItem(CLE_FOV, String(f)); } catch { /* pas grave */ }
      return f;
    },
    getChampVision: () => baseFov,
    getChampVisionDefaut: () => FOV_DEFAUT,
    // Volume des sons, de 0 (muet) à 1. Retourne la valeur retenue ; mémorisé.
    setVolume: (v) => son.setVolume(v),
    getVolume: () => son.getVolume(),
    getVolumeDefaut: () => son.getVolumeDefaut(),
    // Radar (mini-carte) affiché ou caché. Mémorisé.
    setRadar(visible) {
      radarAffiche = !!visible;
      hud.setRadarVisible(radarAffiche);
      try { localStorage.setItem(CLE_RADAR, visible ? '1' : '0'); } catch { /* pas grave */ }
      return !!visible;
    },
    getRadar: () => radarAffiche,
    // Capture / libère la souris. lockPointer() doit être appelée depuis un clic (ex. le bouton « Jouer »).
    lockPointer: () => look.lock(),
    unlockPointer: () => look.unlock(),

    takeDamage(amount) {
      if (this.dead) return; // un joueur mort ne prend plus de dégâts
      const surLaVie = armure.absorber(amount); // le gilet prend une partie du coup
      this.health = Math.max(0, this.health - surLaVie);
      sac.annulerSoin(); // être touché interrompt le soin (le kit n'est pas perdu)
      game.events.emit('player:damaged', { amount, health: this.health, armure: armure.niveau() });
      son.jouer(this.health === 0 ? 'mort' : 'degats');
      sonTirEnnemi();
      if (this.health === 0) {
        vol.annuler();
        movement.setDead(true);
        weapons.setActif(false);
        depuisMort = 0;
        consigneAffichee = false;
        hud.ecranMort(true); // « Tu es mort » ; la consigne arrive après un court délai
        game.events.emit('player:died', {});
      }
    },

    // Fait réapparaître le joueur : vie pleine, munitions pleines, debout.
    // `point` (THREE.Vector3, optionnel) : sinon un point d'apparition du monde au hasard.
    respawn(point) {
      const points = game.world.spawnPoints;
      const p = point ?? points[Math.floor(Math.random() * points.length)] ?? spawn;
      this.health = VIE_MAX;
      armure.reset();
      movement.reset(p.x, p.y, p.z);
      weapons.reset();
      weapons.setActif(true);
      soins.reset();
      munitions.reset();
      menu.fermer();
      butin.reset();
      sac.reset();
      grenades.reset();
      melee.reset();
      vol.annuler();
      avionTest = null;
      hud.ecranMort(false);
    },

    // Rend de la vie (sans dépasser le maximum).
    heal(amount) {
      if (this.dead) return;
      this.health = Math.min(VIE_MAX, this.health + amount);
    },

    // Le joueur choisit de rejouer : il réapparaît et on prévient les autres (événement 'game:reset').
    rejouer() {
      this.respawn();
      game.events.emit('game:reset', {});
      hud.remettreEliminations?.();
      if (modeCourant === 'battle-royale') monterDansLAvion();   // Bataille Royale : on repart dans l'avion (début de partie ou après une mort)
    },

    update(dt) {
      if (this.dead) {
        depuisMort += dt;
        if (!consigneAffichee && depuisMort >= DELAI_REJOUER) {
          consigneAffichee = true;
          hud.ecranMort(true, 'Appuie sur Entrée pour rejouer');
        }
      }
      const enVolAvant = vol.actif();
      if (avionTest) avionTest.update(dt);
      if (enVolAvant) vol.update(dt); else movement.update(dt);
      // Bruit de pas : un pas tous les 2,4 m parcourus au sol (silence à l'arrêt, en l'air et accroupi)
      if (enVolAvant || vol.actif()) { // en vol : pas de pas ni d'atterrissage « de saut »
        const c = game.camera.position;
        dernierPas.x = c.x; dernierPas.y = c.y; dernierPas.z = c.z; enLair = false; distancePas = 0;
      } else if (!this.dead) {
        const c = game.camera.position;
        const d = Math.hypot(c.x - dernierPas.x, c.z - dernierPas.z);
        const auSol = Math.abs(c.y - dernierPas.y) < 0.05;
        if (auSol && !movement.isCrouching() && d < 2) {
          distancePas += d;
          if (distancePas >= 2.4) { distancePas = 0; son.jouer('pas'); }
        }
        // Saut : on retient la hauteur atteinte ; au retour au sol, bruit d'atterrissage (plus fort si on tombe de haut)
        if (!auSol) { enLair = true; yMaxLair = Math.max(yMaxLair, c.y, dernierPas.y); yDepartLair = Math.min(yDepartLair, dernierPas.y); }
        else if (enLair) {
          enLair = false;
          const chute = yMaxLair - c.y;
          if (chute > 0.3) son.jouer('atterrissage', { force: Math.min(1, chute / 3) });
          cameraFx.atterrir(chute);
          yMaxLair = -Infinity; yDepartLair = Infinity;
        }
        dernierPas.x = c.x; dernierPas.y = c.y; dernierPas.z = c.z;
      }
      // Oreille du joueur + bruits des ennemis (pas, atterrissages), venant de leur direction
      const cam = game.camera.position, yaw = look.getYaw();
      son.ecouteur(cam.x, cam.y, cam.z, -Math.sin(yaw), -Math.cos(yaw));
      dtEnnemis = dt;
      delaiGrenade = Math.max(0, delaiGrenade - dt);
      grenades.update(dt);
      melee.update(dt);
      { const c = game.camera.position; const v = dernierX === null || dt <= 0 ? 0 : Math.hypot(c.x - dernierX, c.z - dernierZ) / dt; vitesseJoueur = v > 25 ? 0 : v; dernierX = c.x; dernierZ = c.z; }
      sonsDesEnnemis();
      weapons.update(dt);
      // Visée : la souris et la marche ralentissent avec le zoom
      const etatArme = weapons.getState();
      look.setFacteur(baseFov ? game.camera.fov / baseFov : 1);
      movement.setVisee(etatArme.visee > 0.5);
      movement.setMainsVides(etatArme.rangee);
      // Trousses de soins : on les ramasse en marchant dessus, si on a perdu de la vie
      const pos = game.camera.position;
      // Les trousses du sol vont dans le sac (si la place le permet)
      if (soins.update(dt, pos.x, pos.z, !this.dead && sac.peutAjouterKit()) > 0) sac.ajouterKit();
      // Caisses de munitions : on les ramasse en marchant dessus, si une arme n'a pas sa réserve pleine
      if (munitions.update(dt, pos.x, pos.z, !this.dead && sac.peutAjouterLot())) sac.ajouterLot();
      sac.update(dt);
      butin.update(dt);
      if (this.dead) menu.fermer();
      const invite = this.dead ? '' : butin.invite(pos.x, pos.z);
      if (coeur.maj(dt, this.health, !this.dead)) son.jouer('coeur');
      cameraFx.appliquer(game.camera, dt, { vitesse: vitesseJoueur, auSol: movement.isOnGround() && !vol.actif(), accroupi: movement.isCrouching(), visee: weapons.getState().visee ?? 0, actif: !this.dead && !vol.actif() && !movement.isClimbing() && !movement.isSliding() });
      hud.update({ armure: armure.niveau(), ennemisProches: this.dead ? [] : directionsEnnemis(), porteeEnnemis: PORTEE_DIRECTION, kits: sac.etat().kits, grenades: sac.etat().grenades, progression: sac.enSoin() ? { type: 'soin', valeur: sac.progressionSoin() } : null, vie: this.health, radar: { x: game.camera.position.x, z: game.camera.position.z, yaw: look.getYaw() }, ...weapons.getState(), ...(invite ? { invite } : {}) });
    },
  };

  // Entrée (ou Entrée du pavé numérique) : rejouer, une fois le délai passé.
  document.addEventListener('keydown', (e) => {
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && player.dead && depuisMort >= DELAI_REJOUER) {
      player.rejouer();
    }
  });

  // Quand le monde charge une autre carte (world.chargerCarte, par B), on repart de zéro sur le premier point d'apparition
  // de la nouvelle carte, à la bonne hauteur (les collines de l'Île Verte !). Sans ça le joueur resterait dans l'ancienne carte.
  game.events?.on?.('carte:chargee', () => {
    const p = game.world.spawnPoints[0];
    if (p) player.respawn(p);
  });

  return player;
}
