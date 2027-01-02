// Mode Classique / « Classe Squad » (Claude C) : des MANCHES, 5 contre 5. Le joueur et 4 alliés affrontent 5 ennemis.
// Une manche se gagne en mettant toute l'équipe d'en face hors combat ; la première équipe à 5 manches gagne le match (5-0, 5-3...).
// À chaque manche, tout le monde repart de zéro sur ses points d'apparition, vie et munitions pleines (le joueur aussi).
// Ce fichier ne connaît ni Three.js ni le jeu : il reçoit des fonctions (comme waves.js), ce qui le rend facile à tester.
// Il a la même interface que waves.js : update(dt), stop(), reset(), getState().
//
// Les trois états d'un combattant (affichés par ui/scoreHud.js) :
//   'debout'  : en état de combattre (barre pleine, proportionnelle à sa vie)
//   'aterre'  : à terre, en attente d'être réanimé (un carré vide) — pas encore géré par les bots (étape M4c), mais déjà compté ici
//   'mort'    : sorti de la manche (la barre disparaît)

import { repartirEquipes } from './carte.js';

export const REGLES_CLASSIQUE = {
  tailleEquipe: 5, // le joueur + 4 alliés, contre 5 ennemis
  manchesPourGagner: 5, // la première équipe à 5 manches gagne
  delaiDepart: 5, // secondes avant la première manche (le temps de cliquer dans le jeu)
  delaiPreparation: 3, // compte à rebours avant chaque manche : les bots sont en place mais ne bougent pas
  delaiEntreManches: 4, // secondes entre la fin d'une manche et la préparation de la suivante
  dureeManche: 120, // secondes ; à la fin, l'équipe qui a le plus de combattants debout gagne (à égalité : le plus de vie)
};

const VIE_MAX_BOT = 100;

// events              : le bus d'événements du jeu (on y écoute player:died)
// spawnBot([x,y,z], camp) : fait apparaître un bot (camp 0 = allié, 1 = ennemi) et le renvoie
// retirerBots()       : retire tous les bots (sans points ni événements)
// points()            : les points d'apparition du Classique : [{ x, y, z, equipe }]
// joueur()            : { vivant, vie } du joueur (vie entre 0 et 1)
// reapparaitreJoueur({ x, y, z }) : remet le joueur debout, vie et munitions pleines, sur ce point (player.respawn de A)
export function createClassique({ events, spawnBot, retirerBots, points, joueur = () => ({ vivant: true, vie: 1 }), reapparaitreJoueur = () => {}, regles = REGLES_CLASSIQUE }) {
  let phase = 'preparation'; // 'preparation' | 'en_cours' | 'manche_finie' | 'fini'
  let resultat = null; // null | 'victoire' | 'defaite'
  let manche = 1; // le numéro de la manche en cours (ou qui vient de finir)
  let score = [0, 0]; // manches gagnées : [l'équipe du joueur, l'équipe adverse]
  let delai = regles.delaiDepart;
  let restant = regles.dureeManche;
  let placees = false; // les équipes sont en place pour cette manche
  let alliesBots = []; // les 4 alliés de cette manche
  let ennemisBots = []; // les 5 ennemis de cette manche
  let pointJoueur = null; // où le joueur réapparaît (début de manche, ou retour après sa mort)
  let joueurMort = false; // le joueur est mort dans cette manche
  let message = '';
  let avertiSansPoints = false;

  events.on('player:died', () => {
    if (phase !== 'fini') joueurMort = true;
  });

  const statutBot = (b) => (!b.alive ? 'mort' : b.aTerre ? 'aterre' : 'debout');
  const vieBot = (b) => (b.alive ? Math.max(0, Math.min(1, (b.health ?? VIE_MAX_BOT) / (b.maxHealth ?? VIE_MAX_BOT))) : 0);
  const membre = (b) => ({ etat: statutBot(b), vie: vieBot(b) });

  // Les 5 membres de chaque équipe, dans un ordre fixe (le joueur est le premier de la sienne). Avant la mise en place : tous debout.
  function equipes() {
    const n = regles.tailleEquipe;
    const j = joueur();
    const moi = { etat: j.vivant ? 'debout' : 'mort', vie: j.vivant ? Math.max(0, Math.min(1, j.vie)) : 0 };
    const vide = () => ({ etat: 'debout', vie: 1 });
    const e0 = [moi, ...(placees ? alliesBots.map(membre) : Array.from({ length: n - 1 }, vide))];
    const e1 = placees ? ennemisBots.map(membre) : Array.from({ length: n }, vide);
    return [e0, e1];
  }
  const debout = (equipe) => equipe.filter((m) => m.etat === 'debout').length;
  const totalVie = (equipe) => equipe.reduce((s, m) => s + (m.etat === 'mort' ? 0 : m.vie), 0);

  function placerEquipes() {
    const { equipe0, equipe1 } = repartirEquipes(points());
    if (equipe0.length === 0 || equipe1.length === 0) {
      if (!avertiSansPoints) {
        avertiSansPoints = true;
        console.warn('Classique : aucun point d’apparition pour les deux équipes sur ce terrain : la manche attend.');
      }
      return false;
    }
    avertiSansPoints = false;
    const decalage = (manche - 1) * 2; // d'une manche à l'autre, on ne repart pas toujours des mêmes points
    const prendre = (liste, i) => liste[(decalage + i) % liste.length];
    const place = (p, camp) => spawnBot([p.x, p.y, p.z], camp);
    retirerBots(); // (ceux de la manche d'avant)
    const pj = prendre(equipe0, 0);
    pointJoueur = { x: pj.x, y: pj.y, z: pj.z };
    reapparaitreJoueur(pointJoueur);
    joueurMort = false;
    alliesBots = [];
    for (let i = 1; i < regles.tailleEquipe; i++) alliesBots.push(place(prendre(equipe0, i), 0));
    ennemisBots = [];
    for (let i = 0; i < regles.tailleEquipe; i++) ennemisBots.push(place(prendre(equipe1, i), 1));
    placees = true;
    return true;
  }

  function terminerManche(gagnant) {
    if (gagnant === 0 || gagnant === 1) score[gagnant] += 1;
    if (gagnant !== null && score[gagnant] >= regles.manchesPourGagner) {
      phase = 'fini';
      resultat = gagnant === 0 ? 'victoire' : 'defaite';
      message = gagnant === 0 ? 'Victoire !' : 'Défaite';
      return;
    }
    phase = 'manche_finie';
    delai = regles.delaiEntreManches;
    message = gagnant === 0 ? 'Manche gagnée' : gagnant === 1 ? 'Manche perdue' : 'Manche nulle';
  }

  function verifierManche() {
    const [e0, e1] = equipes();
    const d0 = debout(e0);
    const d1 = debout(e1);
    if (d0 === 0 && d1 === 0) return terminerManche(null);
    if (d1 === 0) return terminerManche(0);
    if (d0 === 0) return terminerManche(1);
    if (restant <= 0) {
      if (d0 !== d1) return terminerManche(d0 > d1 ? 0 : 1);
      const v0 = totalVie(e0);
      const v1 = totalVie(e1);
      return terminerManche(Math.abs(v0 - v1) < 1e-9 ? null : v0 > v1 ? 0 : 1);
    }
    return undefined;
  }

  return {
    update(dt) {
      if (phase === 'preparation') {
        if (!placees && !placerEquipes()) return; // pas (encore) de points : on attend, sans rien lancer
        delai -= dt;
        if (delai <= 0) {
          phase = 'en_cours';
          restant = regles.dureeManche;
          message = '';
        }
      } else if (phase === 'en_cours') {
        restant -= dt;
        verifierManche();
      } else if (phase === 'manche_finie') {
        delai -= dt;
        if (delai <= 0) {
          manche += 1;
          phase = 'preparation';
          placees = false;
          delai = regles.delaiPreparation;
          message = '';
        }
      }
    },

    // « Quitter la partie » : fin sans gagnant.
    stop() {
      phase = 'fini';
    },

    // Nouveau match : manche 1 dans quelques secondes, score 0-0. (Le gestionnaire des ennemis retire d'abord les bots.)
    reset() {
      phase = 'preparation';
      resultat = null;
      manche = 1;
      score = [0, 0];
      delai = regles.delaiDepart;
      restant = regles.dureeManche;
      placees = false;
      alliesBots = [];
      ennemisBots = [];
      pointJoueur = null;
      joueurMort = false;
      message = '';
    },

    // Le joueur est mort dans la manche puis appuie sur Entrée (A le fait réapparaître au hasard, puis émet game:reset) :
    // on le remet sur son point de départ et la manche continue, sans tout recommencer. Renvoie true si c'est ce qui s'est passé.
    joueurDeRetour() {
      if (phase === 'fini' || !joueurMort) return false;
      if (!pointJoueur) {
        const { equipe0 } = repartirEquipes(points());
        if (equipe0.length === 0) return false;
        pointJoueur = { x: equipe0[0].x, y: equipe0[0].y, z: equipe0[0].z };
      }
      reapparaitreJoueur(pointJoueur);
      joueurMort = false;
      return true;
    },

    getState() {
      const [e0, e1] = equipes();
      const fin = resultat
        ? { titre: resultat === 'victoire' ? 'Victoire !' : 'Défaite', details: `${resultat === 'victoire' ? 'Ton équipe gagne' : 'L’équipe adverse gagne'} le match ${Math.max(score[0], score[1])} manches à ${Math.min(score[0], score[1])}`, score: `Score : ${score[0]} - ${score[1]}` }
        : null;
      return {
        type: 'classique',
        phase,
        resultat,
        manche,
        manchesPourGagner: regles.manchesPourGagner,
        scoreEquipe: score[0],
        scoreAdverse: score[1],
        equipes: [e0, e1],
        message,
        secondes: Math.ceil(Math.max(0, delai)), // compte à rebours (préparation)
        tempsRestant: Math.max(0, Math.ceil(phase === 'en_cours' ? restant : regles.dureeManche)),
        figes: phase !== 'en_cours', // hors combat, les bots ne bougent ni ne tirent
        ecranFin: fin, // pour ui/endScreen.js (victoire ET défaite : ici la défaite n'est pas la mort du joueur)
        restants: debout(e1), // (comme le mode vagues : les ennemis restants)
        score: score[0], // (comme le mode vagues : le score)
        vague: 0,
        totalVagues: 0,
      };
    },
  };
}
