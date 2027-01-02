// Gestionnaire des ennemis. Respecte CONTRACT.md : createEnemies(game) renvoie { list, update }.
// J'ajoute aussi spawn(position) et mode (les vagues) : ça n'enlève rien au contrat.
// Il écoute aussi game:reset (le joueur rejoue) : il retire les bots et remet les vagues à zéro.
// Le mode de jeu est lancé ici : ça évite de toucher à main.js, qui est à Claude A.
import { createEnemy } from './enemy.js';
import { chargerPersonnage } from './apparence.js';
import { creerNavigation } from './navigation.js';
import { createWaves } from '../modes/waves.js';
import { createClassique } from '../modes/classique.js';
import { pointsApparition } from '../modes/carte.js';
import { limitesDuSecteur, cleLimites } from '../modes/secteur.js';
import { createWaveBanner } from '../ui/waveBanner.js';
import { createScoreHud } from '../ui/scoreHud.js';
import { createEndScreen } from '../ui/endScreen.js';
import { createMenus } from '../ui/menus.js';

// Où apparaissent les bots : les points d'apparition de la carte courante (game.world.carte.apparitions, de Claude B),
// sans le premier, qui est celui du joueur. Aucune coordonnée n'est écrite ici : si la carte change, les points changent.
// La hauteur est celle du sol de la carte (terrain + planchers). Le nombre de points est aussi le nombre maximum
// de bots dans une vague. Si la carte n'en donne aucun, il n'y a pas de bot (et on le dit une fois dans la console).
function positionsDuMonde(game, memoire) {
  const points = pointsApparition(game.world, 'entrainement').map((p) => [p.x, p.y, p.z]);
  if (points.length === 0 && !memoire.averti) {
    memoire.averti = true;
    console.warn('Aucun point d’apparition pour les bots sur cette carte (game.world.carte.apparitions est vide) : pas de bot.');
  }
  if (points.length > 0) memoire.averti = false;
  return points;
}

// Pour tester dans la console du navigateur (F12, avec "npm run dev"), "game" est fourni par main.js :
//   game.enemies.list.slice().forEach((e) => e.takeDamage(100))  -> tue tous les bots
//   game.enemies.mode.getState()                          -> vague, score, bots restants...
//   game.enemies.spawn(new game.THREE.Vector3(5, 0, -5))  -> ajoute un bot
//   game.player.takeDamage(30)                            -> le joueur est touché
//   game.camera.position.set(-3, 1.7, 0)                  -> téléporte le joueur

// Second paramètre facultatif (pour les tests) :
//   apparence : la fonction qui charge le personnage des bots
//   chasse    : false = les bots qui ne voient pas le joueur restent sur place (comportement d'avant l'étape C10)
export function createEnemies(game, { apparence = chargerPersonnage, chasse = true } = {}) {
  const { THREE } = game;
  const list = []; // les ennemis actuellement dans le jeu (c'est cette liste que les armes de A visent)
  const allies = []; // (étape M4a) les bots du camp du joueur : volontairement PAS dans `list`, pour que le joueur ne leur tire pas dessus
  const sansPoint = { averti: false }; // pour ne prévenir qu'une fois quand la carte n'a aucun point d'apparition
  // La navigation : elle lit les obstacles du monde (world.colliders) quand un bot en a besoin.
  // Elle lit aussi le relief (world.hauteurSol : collines, lac) et l'étendue de la carte (world.demiTaille).
  const nav = chasse
    ? creerNavigation(() => game.world?.colliders, {
        lirePassages: () => [...(game.world?.fenetres ?? []), ...(game.world?.portes ?? [])], // (étape 66) portes et fenêtres : voir navigation.js
        hauteurSol: (x, z) => game.world?.hauteurSol?.(x, z) ?? 0,
        lireLimites: () => {
          // En mode Classique : le secteur tiré par le monde (la grille ne couvre que lui). Sinon, toute la carte.
          const secteur = limitesDuSecteur(game.world);
          if (secteur) return { minX: secteur.minX, minZ: secteur.minZ, maxX: secteur.maxX, maxZ: secteur.maxZ, strict: true };
          const d = game.world?.demiTaille;
          return Number.isFinite(d) && d > 0 ? { minX: -d, minZ: -d, maxX: d, maxZ: d } : null;
        },
      })
    : null;

  // Appelée par un bot quand il meurt : on le retire, puis on prévient (contrat : enemy:killed).
  const cadavres = []; // (étape 65) les bots morts qui finissent de tomber : encore dans la scène, plus dans la liste
  function onKilled(enemy) {
    if (enemy.cadavre) cadavres.push(enemy); // il reste visible le temps de sa chute (voir update)
    else game.scene.remove(enemy.object3D);
    const camp = enemy.camp ?? 1;
    const liste = camp === 0 ? allies : list;
    const index = liste.indexOf(enemy);
    if (index !== -1) liste.splice(index, 1);
    // Un ennemi tué : enemy:killed (contrat, avec le butin et les points). Un allié tué : ally:killed (nouvel événement, étape M4a).
    game.events.emit(camp === 0 ? 'ally:killed' : 'enemy:killed', { enemy });
  }

  // options.camp : 1 = ennemi (par défaut, comme toujours), 0 = allié du joueur (mode Classique)
  function spawn(position, { camp = 1 } = {}) {
    const enemy = createEnemy(game, position, onKilled, apparence, { camp });
    game.scene.add(enemy.object3D);
    (camp === 0 ? allies : list).push(enemy);
    return enemy;
  }

  // On charge les fichiers du personnage tout de suite (la vague 1 arrive 5 s plus tard) : les bots
  // apparaissent alors directement habillés. S'ils sont absents, on ne fait rien : les bots restent des capsules.
  Promise.resolve().then(apparence).catch(() => {});

  // L'écran de victoire : « Rejouer » appelle le rejouer() de A (CONTRACT.md), qui émet ensuite game:reset.
  const endScreen = createEndScreen({ onReplay: () => game.player?.rejouer?.() });
  const vagues = createWaves({
    events: game.events,
    list,
    spawnAt: ([x, y, z]) => spawn(new THREE.Vector3(x, y, z)),
    positions: () => positionsDuMonde(game, sansPoint),
    joueur: () => game.player?.getPosition?.(), // pas d'apparition à moins de 10 m du joueur
  });

  // (étape M4b) Le mode Classique : des manches 5 contre 5 (toi + 4 alliés contre 5 ennemis), avec score et barres d'équipe.
  const classique = createClassique({
    events: game.events,
    spawnBot: ([x, y, z], camp) => spawn(new THREE.Vector3(x, y, z), { camp }),
    retirerBots: () => retirerTousLesBots(),
    points: () => pointsApparition(game.world, 'classique'),
    joueur: () => {
      const p = game.player;
      const vivant = Boolean(p) && !p.dead && !(p.health <= 0);
      return { vivant, vie: vivant ? p.health / (p.maxHealth ?? 100) : 0 };
    },
    reapparaitreJoueur: (point) => game.player?.respawn?.(point),
  });
  // Le mode en cours : les vagues au départ (et pour les autres modes), le Classique quand on le choisit dans le menu.
  let mode = vagues;

  // Le mode choisi dans le menu ('classique' ou 'battle-royale'), pour les modes à venir (équipes, zone qui rétrécit).
  let modeLance = null;

  // L'écran d'accueil et le menu pause. Le jeu est mis en pause tout de suite : rien ne démarre avant le clic sur une carte de mode.
  // « Quitter la partie » termine le mode de jeu (mode.stop()). Après lancerMode (de B), le menu nous prévient : nouveau terrain.
  createMenus({
    game,
    terminerPartie: () => mode.stop(),
    etatPartie: () => mode.getState(),
    apresLancement: (id) => { modeLance = id; mode = id === 'classique' ? classique : vagues; terrainChange(); },
  });
  const scoreHud = createScoreHud();
  const banner = createWaveBanner(); // (créé en dernier)

  // Retire tous les bots, sans points ni enemy:killed.
  function retirerTousLesBots() {
    for (const enemy of cadavres.splice(0)) {
      game.scene.remove(enemy.object3D);
      enemy.libererCadavre();
    }
    for (const enemy of list.splice(0).concat(allies.splice(0))) {
      game.scene.remove(enemy.object3D);
      enemy.retirer();
    }
  }

  // Le joueur rejoue (CONTRACT.md : game:reset, émis par A) : on retire tous les bots, puis les vagues
  // repartent de zéro (vague 1 dans 5 s, score à 0).
  game.events.on('game:reset', () => {
    if (mode.joueurDeRetour?.()) return; // Classique : le joueur, mort pendant la manche, revient avec Entrée : la manche continue
    retirerTousLesBots();
    mode.reset();
  });

  // Un nouveau terrain (une autre carte, ou un nouveau secteur tiré par world.lancerMode, de B) : les bots de l'ancien terrain
  // sont retirés (ils seraient dans le vide, ou dans un mur), la grille de navigation est refaite pour le nouveau relief et les
  // nouvelles limites, et le mode repart de zéro : les nouveaux bots apparaîtront aux points d'apparition du nouveau terrain.
  function terrainChange() {
    retirerTousLesBots();
    nav?.invalider();
    nav?.preparer();
    mode.reset();
  }
  game.events.on('carte:chargee', terrainChange);
  // Filet de sécurité : si le secteur ou la carte change sans événement (lancerMode appelé depuis la console, par exemple),
  // on s'en aperçoit ici. Une clé courte, comparée à chaque image.
  const cleTerrain = () => `${game.world?.carte?.id ?? ''}|${cleLimites(limitesDuSecteur(game.world))}`;
  let cleConnue = cleTerrain();

  // Le bot vivant le plus proche de `bot` dans `liste` : { bot, d2 } (d2 = distance à plat au carré), ou null
  function plusProche(bot, liste) {
    const p = bot.object3D.position;
    let meilleur = null;
    let d2m = Infinity;
    for (const autre of liste) {
      if (!autre.alive) continue;
      const q = autre.object3D.position;
      const d2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
      if (d2 < d2m) { d2m = d2; meilleur = autre; }
    }
    return meilleur ? { bot: meilleur, d2: d2m } : null;
  }

  return {
    list,
    allies, // les bots du camp du joueur (vide tant qu'aucun n'a été créé avec spawn(position, { camp: 0 }))
    spawn,
    nav, // la navigation des bots (null si chasse: false)
    get mode() { return mode; }, // le mode en cours (vagues ou Classique)
    get modeLance() { return modeLance; },
    update(dt) {
      const cle = cleTerrain();
      if (cle !== cleConnue) {
        cleConnue = cle;
        terrainChange();
      }
      nav?.debutImage(); // nouvelle image : les recherches de chemin recommencent à zéro
      // (Claude A) Bataille Royale : tant que le joueur est dans l'avion ou en chute/parachute, les vagues ne comptent pas (sinon la vague 1
      // arrive 5 s après le départ et des bots tirent pendant le vol). Elles démarrent à l'atterrissage.
      const enVolBR = modeLance === 'battle-royale' && game.player?.estEnVol?.();
      if (!enVolBR) mode.update(dt); // peut faire apparaître une vague
      // Le joueur est créé après les ennemis : on lit sa position à chaque image
      // (jamais à la création), une seule fois pour tous les bots.
      // Une fois la partie perdue ou gagnée, les bots ne voient plus personne : ils s'arrêtent et ne tirent plus.
      // Hors combat (partie finie, compte à rebours, entre deux manches du Classique) les bots ne voient personne : ils ne bougent pas.
      const etatMode = mode.getState();
      const horsCombat = Boolean(etatMode.resultat || etatMode.figes);
      const cible = horsCombat ? undefined : game.player?.getPosition();
      // Les obstacles viennent du monde de B (CONTRACT.md : world.colliders).
      const colliders = game.world?.colliders ?? [];
      // Chaque bot reçoit la liste de tous les bots, pour ne pas leur rentrer dedans.
      if (allies.length === 0) {
        for (const enemy of list) enemy.update(dt, cible, colliders, list, nav);
      } else {
        // (étape M4a) Deux camps : chaque ennemi vise le plus proche entre le joueur (s'il est en vie) et un allié ;
        // chaque allié vise l'ennemi le plus proche. Tous se contournent entre eux (liste `tous`).
        const tous = [...list, ...allies];
        const fini = horsCombat;
        const joueurVivant = cible && !(game.player?.health <= 0);
        for (const enemy of list) {
          let versCible = joueurVivant ? cible : undefined;
          let victime = null;
          const a = fini ? null : plusProche(enemy, allies);
          if (a) {
            const p = enemy.object3D.position;
            const dJoueur = versCible ? (versCible.x - p.x) ** 2 + (versCible.z - p.z) ** 2 : Infinity;
            if (a.d2 < dJoueur) { versCible = a.bot.pointVise(); victime = a.bot; }
          }
          enemy.update(dt, versCible, colliders, tous, nav, victime);
        }
        for (const ally of allies.slice()) { // (copie : un événement déclenché par une mort peut faire réapparaître un allié pendant la boucle)
          const e = fini ? null : plusProche(ally, list);
          ally.update(dt, e ? e.bot.pointVise() : undefined, colliders, tous, nav, e ? e.bot : null);
        }
      }
      for (let i = cadavres.length - 1; i >= 0; i--) { // les bots tombés : on joue leur chute, puis on les retire
        if (cadavres[i].avancerCadavre(dt)) {
          game.scene.remove(cadavres[i].object3D);
          cadavres[i].libererCadavre();
          cadavres.splice(i, 1);
        }
      }
      const etat = mode.getState();
      const enClassique = etat.type === 'classique';
      banner.visible(!enClassique);
      scoreHud.visible(enClassique);
      if (enClassique) scoreHud.update(etat);
      else banner.update(etat);
      endScreen.update(etat, dt);
    },
  };
}
