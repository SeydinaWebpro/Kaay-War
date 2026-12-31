// Le monde (Claude B). Voir CONTRACT.md : createWorld(game) renvoie colliders, spawnPoints, update.
// En plus du contrat : resolveMove et groundHeightAt, que le joueur (A) peut appeler pour ne pas traverser les murs.
//
// NOUVEAU (cartes) : plusieurs cartes, une seule chargée à la fois.
//   world.carte            description de la carte courante (id, nom, demiTaille, modes, apparitions, zonesButin, zonePrincipale, ...)
//   world.demiTaille       moitié de la taille de la carte, en mètres
//   world.chargerCarte(id) Promise : retire la carte courante et construit la nouvelle (les tableaux colliders / spawnPoints sont
//                          VIDÉS PUIS REMPLIS SUR PLACE : ceux qui gardent une référence les voient changer). Émet game.events 'carte:chargee'.
//   world.cartes           liste { id, nom, description, modes, demiTaille } de toutes les cartes ; window.CARTES = ids
//   world.hauteurSol(x, z) hauteur du terrain (0 sur les cartes plates). Sur Île Verte il y a des COLLINES : les bots doivent
//                          appeler groundHeightAt / hauteurSol et ne plus marcher à y = 0.
//   world.avion / world.largages : seulement sur les cartes Battle Royale (sinon null).
import * as THREE from 'three';
import { createCollision } from './collision.js';
import { loadMioraCharacter } from './characters/miora.js';
import { creerContexte, retirerGroupe } from './maps/outils.js';
import { CARTES_INFOS, CARTES_IDS, CARTES_ARCHIVEES, importerCarte } from './maps/registre.js';
import * as ileGrande from './maps/ile-grande.js'; // la carte par défaut, chargée d'avance (le contrat veut un monde prêt dès createWorld)

const PERSONNAGE_DEMO = true; // un personnage animé qui tourne en rond près du départ (seulement sur la Grande Île)
const CARTE_PAR_DEFAUT = 'ile';

export function createWorld(game) {
  // Ces objets gardent la même identité pendant toute la partie : on les modifie sur place quand la carte change.
  const colliders = [];
  const spawnPoints = [];
  const portes = [];         // portes de bâtiments (voir outils.js : enregistrerPorte) ; les bots les empruntent
  const fenetres = [];       // fenêtres traversables de la carte (voir outils.js : enregistrerFenetre) ; le joueur les enjambe
  let collision = createCollision();
  let courante = null;      // { id, module, resultat, ctx }
  let hauteurTerrain = null;
  let chargement = null;

  const monde = {
    colliders, spawnPoints, fenetres, portes, cartes: CARTES_INFOS, demiTaille: 190, carte: null, avion: null, largages: null,
    resolveMove: (position, radius, footY = 0) => {
      collision.resolveMove(position, radius, footY);
      if (hauteurTerrain) repousserEauProfonde(position);
    },
    groundHeightAt: (x, z, footY = 0) => {
      const sol = hauteurTerrain ? hauteurTerrain(x, z) : 0;
      const plancher = collision.groundHeightAt(x, z, Math.max(footY, sol));   // 0 = « pas de plancher » : alors c'est le terrain qui compte
      return plancher > 0 ? Math.max(sol, plancher) : sol;
    },
    hauteurSol: (x, z) => (hauteurTerrain ? hauteurTerrain(x, z) : 0),
    update(dt) {
      if (!courante) return;
      courante.resultat.update?.(dt);
      if (demo) animerDemo(dt);
    },
    chargerCarte,
    // Lancer une partie SANS choix de carte (menu : 2 boutons) :
    //   await world.lancerMode('classique')       -> charge la grande carte et tire un secteur AU HASARD (world.secteur = { id, nom, limites, apparitions })
    //   await world.lancerMode('battle-royale')   -> charge la grande carte entière (world.secteur = null, avion + largages)
    // Les points d'apparition (world.spawnPoints, même tableau) sont ceux du secteur tiré ; à utiliser ensuite comme après chargerCarte.
    secteur: null,
    async lancerMode(mode) {
      await chargerCarte('monde');
      const liste = (monde.carte.secteurs ?? []).filter((q) => q.modes?.includes(mode));
      const choisi = mode === 'battle-royale' || !liste.length ? null : liste[Math.floor(Math.random() * liste.length)];
      monde.secteur = choisi;
      if (choisi) { spawnPoints.length = 0; spawnPoints.push(...choisi.apparitions.map((a) => Object.assign(new THREE.Vector3(a.x, monde.hauteurSol(a.x, a.z), a.z), { equipe: a.equipe }))); }
      game.events?.emit?.('mode:lance', { mode, secteur: choisi, carte: monde.carte });
      return choisi;
    },
  };
  if (typeof window !== 'undefined') window.CARTES = CARTES_IDS;

  // --- personnage de démonstration (Grande Île seulement) ---
  let demo = null, angle = 0;
  function animerDemo(dt) {
    const speed = 1.6;
    angle += (speed / 3) * dt;
    demo.root.position.set(5 + Math.cos(angle) * 3, 0, 5 + Math.sin(angle) * 3);
    demo.root.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
    demo.animator.update(dt, { speed, airborne: false, crouch: 0 });
  }

  // En mer, au-delà de la plage : le terrain descend trop bas, on ne peut pas aller plus loin (on est repoussé vers la terre).
  const EAU_PROFONDE = -1.8;
  function repousserEauProfonde(p) {
    for (let i = 0; i < 12 && hauteurTerrain(p.x, p.z) < EAU_PROFONDE; i++) {
      const e = 0.5, h = hauteurTerrain(p.x, p.z);
      const gx = hauteurTerrain(p.x + e, p.z) - hauteurTerrain(p.x - e, p.z), gz = hauteurTerrain(p.x, p.z + e) - hauteurTerrain(p.x, p.z - e), n = Math.hypot(gx, gz) || 1;
      p.x += (gx / n) * 0.6; p.z += (gz / n) * 0.6;
    }
  }

  function vider() {
    if (!courante) return;
    courante.resultat.dispose?.();
    retirerGroupe(game, courante.ctx.groupe);
    if (demo) { demo.root.parent?.remove(demo.root); demo = null; }
    colliders.length = 0; spawnPoints.length = 0; fenetres.length = 0; portes.length = 0;
    collision = createCollision(); hauteurTerrain = null;
    monde.avion = null; monde.largages = null;
    courante = null;
  }

  function monter(id, module) {
    const ctx = { game, THREE, ...creerContexte(game), colliders, collision, fenetres, portes };
    ctx.definirTerrain = (f) => { hauteurTerrain = f; };
    ctx.ombresParDefaut = (module.info?.demiTaille ?? 190) <= 80;   // petites cartes : ombres actives ; grandes : coupées (voir creerAmbiance)
    const resultat = module.construire(ctx);
    if (id !== 'ile' && game.renderer?.shadowMap?.enabled) { // les objets de la carte projettent et reçoivent les ombres (sauf feuillages en images et surfaces transparentes)
      ctx.groupe.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (m && (m.transparent || m.alphaTest > 0)) return;
        o.castShadow = true; o.receiveShadow = true;
      });
    }
    spawnPoints.push(...resultat.spawnPoints);
    courante = { id, module, resultat, ctx };
    monde.secteur = null;
    monde.carte = resultat.carte;
    monde.demiTaille = resultat.carte.demiTaille;
    monde.avion = resultat.avion ?? null;
    monde.largages = resultat.largages ?? null;
    if (id === 'ile' && PERSONNAGE_DEMO) {
      loadMioraCharacter().then((c) => { if (courante && courante.id === 'ile') { demo = c; ctx.scene.add(c.root); } })
        .catch((e) => console.info('Personnage de démonstration absent (le jeu continue sans) :', e.message));
    }
    game.events?.emit?.('carte:chargee', { id, carte: monde.carte });
  }

  function chargerCarte(id) {
    if (!CARTES_IDS.includes(id) && !CARTES_ARCHIVEES.includes(id)) return Promise.reject(new Error(`Carte inconnue : ${id}`));
    if (courante && courante.id === id) return Promise.resolve(monde.carte);
    const suite = (chargement ?? Promise.resolve()).catch(() => {}).then(async () => {
      const module = await importerCarte(id);     // on charge d'abord le fichier : si ça échoue, la carte courante reste en place
      vider();
      monter(id, module);
      return monde.carte;
    });
    chargement = suite;
    return suite;
  }

  monter(CARTE_PAR_DEFAUT, ileGrande); // construite tout de suite : colliders et spawnPoints prêts dès createWorld
  return monde;
}
