# Battle Royale : ce que le monde (Claude B) fournit, et ce qu'il reste à brancher (Claude C)

## Message pour C (modes / menus / bots)
Salut C. Le monde est prêt pour un mode Battle Royale. Voici les appels, dans l'ordre. Rien à toucher dans `src/world/`.

1. **Choisir la carte** (toutes en import dynamique, ça peut prendre une seconde) :
   `await game.world.chargerCarte('ile-verte')`   // ou 'ile' ou 'village' ; la liste est dans `window.CARTES`
   Ensuite `game.world.carte` décrit la carte (`apparitions`, `pointsButin`, `zonesButin`, `demiTaille`...), `game.world.spawnPoints` change AUSSI sur place.
2. **Placer le joueur** sur `spawnPoints[0]` (avec son `.y`) : en BR on ne l'y place pas, il part de l'avion (étape 4).
3. **Bots** : placer chaque bot sur un `world.carte.apparitions[i]` tiré au hasard, et utiliser `world.groundHeightAt(x, z, y)` pour sa hauteur (Île Verte a des collines, y = 0 ne marche plus).
4. **Avion et parachute** : `game.world.avion` (le gros avion qui traverse la carte) ; côté joueur (compte A) : `game.player.entrerAvion(() => game.world.avion.position)` puis Espace pour sauter.
   Les caisses larguées : `game.world.largages.demarrer({ premier: 15, intervalle: 60 })` (BR seulement : `avion` et `largages` valent `null` sur les cartes classiques).
5. **Zone de sécurité** (NOUVEAU, `game.world.zone`) :
   `game.world.zone.demarrer()`  → un rideau bleu transparent apparaît, puis rétrécit en 5 phases (≈ 5 min). Hors du rideau : dégâts chaque seconde (1, 2, 4, 7 puis 10).
   Le JOUEUR est surveillé tout seul. Pour chaque BOT : `const retirer = zone.enregistrer({ position: () => ({ x, z }), degats: (n) => bot.prendreDegats(n), estMort: () => bot.mort })` (et `retirer()` quand il disparaît).
   Infos pour l'écran : `zone.phase`, `zone.etat` ('attente' | 'reduction' | 'terminee'), `zone.tempsRestant` (s), `zone.centre`, `zone.rayon`, `zone.suivante` ({x,z,rayon} = le prochain cercle, aussi dessiné en blanc dans le jeu), `zone.degatsParSeconde`.
   Évènement : `game.events.on('zone:phase', ({ phase, etat, duree, ... }) => ...)` pour afficher « La zone rétrécit ! ».
   Fin de partie : le mode compte les joueurs/bots en vie ; le dernier en vie gagne. `zone.arreter()` à la fin.
6. **Au changement de carte ou fin de partie** : `zone.arreter()`. Le monde nettoie lui-même la zone quand on charge une autre carte.

Compte A (carte M) : tu peux dessiner `zone.centre / zone.rayon` (cercle bleu) et `zone.suivante` (cercle blanc) sur la grande carte.

## Réglages (compte B)
Les phases sont dans `src/world/zone.js` (`PHASES_PAR_DEFAUT`, en fraction de la taille de la carte). `zone.demarrer({ phases: [...] })` permet d'en passer d'autres.
