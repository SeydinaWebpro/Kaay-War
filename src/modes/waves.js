// Mode de jeu "vagues" (Claude C).
// Une vague = un groupe de bots. Quand le dernier bot meurt, on attend quelques secondes,
// puis la vague suivante arrive avec un bot de plus. Chaque bot tué rapporte des points.
// On gagne en venant à bout de la dernière vague (la vague 10) ; on perd si le joueur meurt.
// Ce fichier ne connaît pas Three.js : il décide seulement QUAND faire apparaître des bots.

const NB_VAGUES = 10; // on gagne quand tous les bots de cette vague sont morts
const NB_BOTS_VAGUE_1 = 2; // nombre de bots dans la vague 1
const BOTS_EN_PLUS_PAR_VAGUE = 1; // chaque vague a un bot de plus que la précédente
const POINTS_PAR_BOT = 100; // points gagnés à chaque bot tué
const DELAI_PREMIERE_VAGUE = 5; // secondes avant la vague 1 (le temps de cliquer dans le jeu)
const DELAI_ENTRE_VAGUES = 3; // secondes entre la mort du dernier bot et la vague suivante

// events    : le bus d'événements du jeu (game.events)
// list      : la liste des ennemis vivants (enemies.list, tenue à jour par le gestionnaire)
// spawnAt   : fonction([x, y, z]) qui fait apparaître un bot à cette position
// positions : les endroits où les bots peuvent apparaître, au moins autant que le plus
//             grand nombre de bots par vague (c'est aussi la limite : jamais plus de bots que de positions)
export function createWaves({ events, list, spawnAt, positions }) {
  let vague = 0; // numéro de la dernière vague lancée (0 = aucune pour l'instant)
  let phase = 'pause'; // 'pause' : on attend la prochaine vague | 'en_cours' | 'fini'
  let resultat = null; // null tant que la partie n'est pas jouée jusqu'au bout | 'victoire' | 'defaite'
  let delai = DELAI_PREMIERE_VAGUE; // secondes restantes avant la prochaine vague (en 'pause')
  let score = 0;

  // Chaque bot tué rapporte des points (une fois la partie finie, on ne compte plus rien).
  events.on('enemy:killed', () => {
    if (phase !== 'fini') score += POINTS_PAR_BOT;
  });
  // Le joueur est mort (événement de A) : c'est perdu, plus aucune vague.
  // Si la partie était déjà finie (gagnée, ou arrêtée avec stop()), cela ne change rien.
  events.on('player:died', () => {
    if (phase === 'fini') return;
    phase = 'fini';
    resultat = 'defaite';
  });

  function nombreDeBots(numeroVague) {
    const voulu = NB_BOTS_VAGUE_1 + (numeroVague - 1) * BOTS_EN_PLUS_PAR_VAGUE;
    return Math.min(voulu, positions.length);
  }

  function lancerVague() {
    vague += 1;
    phase = 'en_cours';
    // On change de point de départ à chaque vague pour que les bots n'arrivent pas toujours
    // des mêmes endroits. Comme on n'utilise jamais plus de positions qu'il y en a,
    // deux bots d'une même vague n'apparaissent jamais au même endroit.
    const depart = ((vague - 1) * 3) % positions.length;
    const nombre = nombreDeBots(vague);
    for (let i = 0; i < nombre; i++) spawnAt(positions[(depart + i) % positions.length]);
  }

  return {
    update(dt) {
      if (phase === 'pause') {
        delai -= dt;
        if (delai <= 0) lancerVague();
      } else if (phase === 'en_cours' && list.length === 0) {
        if (vague >= NB_VAGUES) {
          phase = 'fini'; // la dernière vague est vaincue : gagné
          resultat = 'victoire';
        } else {
          phase = 'pause';
          delai = DELAI_ENTRE_VAGUES;
        }
      }
    },

    // Termine la partie sans attendre (servira aux menus : "quitter la partie"). Ni victoire ni défaite.
    stop() {
      phase = 'fini';
    },

    // Remet tout à zéro : la vague 1 arrivera dans 5 s et le score repart de 0.
    // (Le gestionnaire des ennemis retire d'abord les bots, voir enemies/index.js.)
    reset() {
      vague = 0;
      phase = 'pause';
      resultat = null;
      delai = DELAI_PREMIERE_VAGUE;
      score = 0;
    },

    // Ce que l'interface a besoin de savoir pour s'afficher.
    getState() {
      return {
        vague,
        totalVagues: NB_VAGUES,
        phase,
        resultat,
        restants: list.length,
        score,
        secondes: Math.ceil(Math.max(0, delai)),
      };
    },
  };
}
