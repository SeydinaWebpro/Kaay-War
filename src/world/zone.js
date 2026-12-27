// La zone de sécurité du Battle Royale (Claude B) : un grand rideau transparent qui rétrécit. Dehors, on perd de la vie chaque seconde.
//
// Utilisation (par le mode de jeu, compte C) :
//   const zone = game.world.zone;            // existe sur les cartes Battle Royale (sinon null)
//   zone.demarrer();                         // lance la 1re phase (voir PHASES_PAR_DEFAUT) ; zone.demarrer({ phases, rand })
//   zone.arreter();                          // enlève le rideau et arrête les dégâts
//   zone.enregistrer({ position: () => ({ x, z }), degats: (n) => ..., estMort: () => false })   // un bot (renvoie une fonction pour le retirer)
//   Le JOUEUR est enregistré tout seul (game.player). Les bots doivent être enregistrés par C quand ils apparaissent.
// Informations (pour l'écran, la carte, le texte « La zone rétrécit dans 12 s ») :
//   zone.actif, zone.phase (1, 2, ...), zone.nbPhases, zone.etat ('attente' | 'reduction' | 'terminee' | 'inactive'),
//   zone.tempsRestant (secondes avant le prochain changement), zone.centre {x, z}, zone.rayon, zone.suivante {x, z, rayon} | null,
//   zone.degatsParSeconde, zone.estDedans(x, z), zone.distanceDuBord(x, z) (positive = dehors, en mètres).
// Évènements (game.events) : 'zone:phase' { phase, etat, duree, centre, rayon, suivante, degats } à chaque changement d'état.
import * as THREE from 'three';

// Les rayons sont des fractions de la demi-taille de la carte (la carte s'adapte toute seule). attente/reduction en secondes.
export const PHASES_PAR_DEFAUT = [
  { attente: 45, reduction: 40, rayon: 0.62, degats: 1 },
  { attente: 35, reduction: 35, rayon: 0.38, degats: 2 },
  { attente: 30, reduction: 30, rayon: 0.2, degats: 4 },
  { attente: 25, reduction: 25, rayon: 0.09, degats: 7 },
  { attente: 20, reduction: 20, rayon: 0.03, degats: 10 },
];
const RAYON_FINAL_MIN = 7;        // la dernière zone ne descend pas sous 7 m
const HAUTEUR = 160, BAS = -12;   // le rideau couvre les collines
const INTERVALLE_DEGATS = 1;      // un coup de dégâts par seconde (pas à chaque image : le son et l'écran rouge seraient insupportables)

function textureRideau() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  if (!g || !g.createLinearGradient) return null;
  const d = g.createLinearGradient(0, 256, 0, 0);          // fort en bas, de plus en plus transparent vers le haut
  d.addColorStop(0, 'rgba(120,190,255,0.95)'); d.addColorStop(0.35, 'rgba(70,140,255,0.45)'); d.addColorStop(1, 'rgba(60,120,255,0.05)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 256);
  g.fillStyle = 'rgba(255,255,255,0.35)';                  // fines bandes verticales qui défilent : on voit que c'est un champ d'énergie
  for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping ?? 1000; t.repeat?.set?.(40, 1);
  return t;
}

export function creerZone(game, { demiTaille = 190, groupe, hauteurSol = () => 0 } = {}) {
  const racine = new THREE.Group(); racine.name = 'zone'; racine.visible = false;
  (groupe ?? game.scene).add(racine);
  const tex = textureRideau();
  const matRideau = new THREE.MeshBasicMaterial({ color: tex ? 0xffffff : 0x4a8cff, map: tex ?? undefined, transparent: true, opacity: tex ? 0.85 : 0.22, side: THREE.DoubleSide ?? 2, depthWrite: false, fog: false });
  const rideau = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, HAUTEUR, 72, 1, true), matRideau);
  rideau.position.y = BAS + HAUTEUR / 2; rideau.frustumCulled = false; rideau.renderOrder = 5; racine.add(rideau);
  // anneau de la PROCHAINE zone : un mur blanc bas, très léger, qu'on voit de loin pour savoir où aller
  const matProchaine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, side: THREE.DoubleSide ?? 2, depthWrite: false, fog: false });
  const prochaine = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 14, 64, 1, true), matProchaine);
  prochaine.position.y = 5; prochaine.frustumCulled = false; prochaine.renderOrder = 4; prochaine.visible = false; racine.add(prochaine);

  const surveilles = new Set();
  const z = {
    groupe: racine,
    actif: false, phase: 0, nbPhases: 0, etat: 'inactive', tempsRestant: 0, degatsParSeconde: 0,
    centre: { x: 0, z: 0 }, rayon: demiTaille * 1.5, suivante: null,
    estDedans: (x, zz) => Math.hypot(x - z.centre.x, zz - z.centre.z) <= z.rayon,
    distanceDuBord: (x, zz) => Math.hypot(x - z.centre.x, zz - z.centre.z) - z.rayon,
  };
  let phases = [], depart = null, cible = null, tChrono = 0, duree = 0, rand = Math.random, tDegats = 0, joueurRetire = null;

  const emettre = () => game.events?.emit?.('zone:phase', { phase: z.phase, etat: z.etat, duree, centre: { ...z.centre }, rayon: z.rayon, suivante: z.suivante && { ...z.suivante }, degats: z.degatsParSeconde });
  const poser = () => {
    rideau.scale.set(z.rayon, 1, z.rayon);
    if (z.suivante) { prochaine.visible = true; prochaine.position.set(z.suivante.x, 5, z.suivante.z); prochaine.scale.set(z.suivante.rayon, 1, z.suivante.rayon); }
    else prochaine.visible = false;
    rideau.position.x = z.centre.x; rideau.position.z = z.centre.z;
  };
  // Le prochain cercle est choisi à l'intérieur du cercle actuel (jamais à moitié dehors) et à l'intérieur de la carte.
  const choisirSuivante = (p) => {
    const r = Math.max(RAYON_FINAL_MIN, p.rayon * demiTaille);
    const marge = Math.max(0, z.rayon - r) * 0.85, a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * marge;
    let x = z.centre.x + Math.cos(a) * d, zz = z.centre.z + Math.sin(a) * d;
    const lim = Math.max(0, demiTaille - r * 0.6); x = Math.max(-lim, Math.min(lim, x)); zz = Math.max(-lim, Math.min(lim, zz));
    return { x, z: zz, rayon: r };
  };
  const entrerPhase = (n) => {
    z.phase = n; z.nbPhases = phases.length; const p = phases[n - 1];
    z.degatsParSeconde = p.degats; z.etat = 'attente'; duree = z.tempsRestant = p.attente; tChrono = 0;
    z.suivante = choisirSuivante(p); poser(); emettre();
  };
  const commencerReduction = () => {
    const p = phases[z.phase - 1];
    z.etat = 'reduction'; duree = z.tempsRestant = p.reduction; tChrono = 0;
    depart = { x: z.centre.x, z: z.centre.z, rayon: z.rayon }; cible = z.suivante; emettre();
  };
  const finir = () => { z.etat = 'terminee'; z.tempsRestant = 0; z.suivante = null; poser(); emettre(); };

  z.demarrer = ({ phases: ph = PHASES_PAR_DEFAUT, rand: r = Math.random, degatsJoueur = true } = {}) => {
    phases = ph; rand = r; z.actif = true; racine.visible = true; tDegats = 0;
    z.centre = { x: 0, z: 0 }; z.rayon = demiTaille * 1.5;   // au début le cercle couvre toute la carte (même les coins)
    if (joueurRetire) { joueurRetire(); joueurRetire = null; }
    if (degatsJoueur) joueurRetire = z.enregistrer(joueurEntite());
    entrerPhase(1);
  };
  z.arreter = () => {
    z.actif = false; z.etat = 'inactive'; z.phase = 0; z.suivante = null; z.tempsRestant = 0; racine.visible = false;
    if (joueurRetire) { joueurRetire(); joueurRetire = null; }
    game.events?.emit?.('zone:phase', { phase: 0, etat: 'inactive' });
  };
  z.enregistrer = (e) => { surveilles.add(e); return () => surveilles.delete(e); };
  const joueurEntite = () => ({
    position: () => { const p = game.player?.getPosition?.() ?? game.camera?.position; return p ? { x: p.x, z: p.z } : null; },
    degats: (n) => game.player?.takeDamage?.(n),
    estMort: () => !!game.player?.dead,
  });

  z.update = (dt) => {
    if (tex && tex.offset) tex.offset.x = (tex.offset.x + dt * 0.03) % 1;
    if (!z.actif || z.etat === 'inactive') return;
    if (z.etat === 'attente' || z.etat === 'reduction') {
      tChrono += dt; z.tempsRestant = Math.max(0, duree - tChrono);
      if (z.etat === 'reduction') {
        const t = Math.min(1, tChrono / duree);
        z.centre.x = depart.x + (cible.x - depart.x) * t; z.centre.z = depart.z + (cible.z - depart.z) * t; z.rayon = depart.rayon + (cible.rayon - depart.rayon) * t;
        poser();
      }
      if (tChrono >= duree) {
        if (z.etat === 'attente') commencerReduction();
        else { z.centre = { x: cible.x, z: cible.z }; z.rayon = cible.rayon; if (z.phase < phases.length) entrerPhase(z.phase + 1); else finir(); }
      }
    }
    // dégâts hors zone : une fois par seconde, pour chaque joueur / bot enregistré encore en vie
    tDegats += dt;
    while (tDegats >= INTERVALLE_DEGATS) {
      tDegats -= INTERVALLE_DEGATS;
      const dps = z.degatsParSeconde * INTERVALLE_DEGATS;
      for (const e of surveilles) {
        if (e.estMort?.()) continue;
        const p = e.position(); if (!p) continue;
        if (!z.estDedans(p.x, p.z)) e.degats(dps);
      }
    }
  };
  z.dispose = () => { z.arreter(); racine.parent?.remove(racine); rideau.geometry.dispose?.(); prochaine.geometry.dispose?.(); matRideau.dispose?.(); matProchaine.dispose?.(); tex?.dispose?.(); };
  void hauteurSol;
  return z;
}
