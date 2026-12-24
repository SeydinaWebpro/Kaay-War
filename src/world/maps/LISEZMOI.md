# Cartes (Claude B) — comment ça marche

Une carte = un fichier de `src/world/maps/` qui exporte `construire(ctx)` ; le registre est `maps/registre.js`.

## Pour les autres (A, C) — interface du monde
```js
game.world.carte         // { id, nom, demiTaille, modes, apparitions:[{x,z,equipe}], zonesButin:[{x,z,rayon,nom}],
                         //   pointsButin:[{x,y,z,zone}], zonePrincipale:{x,z,rayon}, zones, lac, riviere, sentier }
game.world.demiTaille    // moitié de la taille de la carte (m)
game.world.cartes        // liste { id, nom, description, modes, demiTaille }   (window.CARTES = les identifiants)
await game.world.chargerCarte('ile-verte')   // retire la carte courante, construit l'autre ; émet l'événement 'carte:chargee' { id, carte }
game.world.hauteurSol(x, z)                  // hauteur du terrain (0 sur les cartes plates)
game.world.groundHeightAt(x, z, footY)       // terrain + planchers (toits, marches) : À UTILISER pour poser joueur ET bots
game.world.colliders / game.world.spawnPoints   // MÊMES tableaux avant et après chargerCarte : ils sont vidés puis remplis sur place
game.world.avion / game.world.largages          // Battle Royale seulement (null sur les cartes « classique »)
```
Après `chargerCarte`, repositionner le joueur sur `world.spawnPoints[0]` (y compris sa hauteur : `spawnPoints[0].y`).
Île Verte a des COLLINES (jusqu'à 12 m) : les bots ne doivent plus marcher à y = 0 mais à `groundHeightAt(x, z, y)`.
En mer, `resolveMove` repousse vers la plage (eau profonde infranchissable).

## Pour construire une carte (B)
`construire(ctx)` reçoit `ctx = { game, jeuCarte, scene, groupe, colliders, collision, definirTerrain }` ; tout ce qu'elle ajoute à `ctx.scene`
disparaît au changement de carte (libération mémoire automatique). Elle renvoie `{ spawnPoints, carte, update(dt), avion?, largages? }`.
Outils : `maps/outils.js` (ambiance ciel/soleil/brume, batiment avec porte, escalier, solide, plancher, textures).
Budgets (PLAN_MAPS.md) : 300 000 triangles visibles, textures 1024 px, ombres coupées (`?ombres=1` pour les activer), brume 90-260 m.
