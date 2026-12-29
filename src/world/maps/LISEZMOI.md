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


## LA carte unique : `monde` (décision de l'administrateur)
On ne fait plus qu'UNE carte, `monde` (Grande Carte, île de 480 m, `demiTaille: 240`), qui rassemble tous les secteurs. `ile` et `ile-verte` restent telles quelles.
Les cartes séparées `robot-blocs`, `village`, `rue-stylisee` sont ARCHIVÉES (`CARTES_ARCHIVEES` dans `registre.js` : plus dans la liste des cartes, fichiers gardés pour en faire des secteurs).
- **Battle Royale** : toute la carte (avion + largages, `demiTaille` 240).
- **Classique** : UN secteur. Champ optionnel (à valider par l'administrateur) :
```js
game.world.carte.secteurs = [{ id, nom, modes:['classique'],
   limites:{minX,maxX,minZ,maxZ},                  // la partie de la carte utilisée
   apparitions:[{x,z,equipe:0|1}] }]               // 8 par camp, face à face, au moins 40 m d'écart (ici 78 m)
game.world.cartes   // chaque entrée a maintenant  disponible:true  (et, pour 'monde', la liste `secteurs` avec les limites)
```
`carte.apparitions` et `world.spawnPoints` contiennent les points du (premier) secteur : tant qu'un seul secteur existe, le mode classique peut les utiliser tels quels.
`groundHeightAt`, `hauteurSol`, `resolveMove` marchent sur toute la carte (terrain plat à y = 0 jusqu'à ~212 m du centre, plage, mer ; barrière invisible au large).
**État actuel :** terrain VIERGE d'environ 1 km (`demiTaille: 500`) : collines douces (jusqu'à ~28 m, pente max ~26°), plages, mer, forêt naturelle (900 arbres en massifs et clairières), clairière plate au centre (secteur provisoire `clairiere`, 16 apparitions, 63 m entre les camps). Tous les anciens éléments sont retirés.
La zone industrielle (conteneurs, hangars) déjà faite est gardée dans `monde-conteneurs-sauvegarde.js` (non utilisée) pour être replacée en secteur plus tard. Étapes suivantes, une par une : conteneurs, village (pack), villes.
Performance : conteneurs instanciés (1 objet), béton et grillages fusionnés, colliders en boîtes simples, aucune texture > 1024 px.
Modèles externes : toujours dans `public/models/private/` (jamais sur GitHub). Le pack village est déjà converti (`village/*.glb`, `textures/village/`, positions d'origine dans `maps/modeles.js`).

## Menu des modes (demande de l'utilisateur) : PAS de choix de carte — pour Claude C
- Écran de choix = **2 grandes cartes-images** : « Classique » (fond : soldats face à face dans la fumée) et « Bataille Royale » (fond : parachutiste en wingsuit).
  Images (privées, jamais sur GitHub) : `models/private/images/menu_classique.jpg` et `menu_battle_royale.jpg` (si absentes : simple fond sombre). D'autres images viendront.
- Plus aucune liste de cartes. Appeler seulement :
```js
await game.world.lancerMode('classique')       // grande carte + SECTEUR TIRÉ AU HASARD (world.secteur = { id, nom, limites, apparitions }), spawnPoints = apparitions du secteur
await game.world.lancerMode('battle-royale')   // grande carte entière : world.secteur = null, world.avion / world.largages
// événement : game.events 'mode:lance' { mode, secteur, carte }
```
- Les bots du classique doivent rester dans `world.secteur.limites` ; en Battle Royale, toute la carte (`world.demiTaille` = 240).

## Secteurs de la grande carte (mise à jour)
- `clairiere` : clairière plate au centre (provisoire), 16 apparitions.
- `village` (NOUVEAU) : le village du pack à sa disposition d'origine, sur un plateau plat de 168 x 124 m centré en (-105, 240) (`secteur-village.js`, positions dans `modeles.js`). Maisons, boutiques et granges praticables ; 16 apparitions (8 par camp, 134 m entre les camps) ; 26 points de butin. Le mode classique tire UN secteur au hasard parmi ceux qui ont `modes: ['classique']`.
- Nature : arbres photos (`arbre_*.png`), buissons (`herbe_*.png`), rochers (`roche_*.png`), foin, route (`route_z.jpg`), rivière traversable. Les images sont dans `public/models/private/textures/` (jamais sur GitHub).
- `port` (REMPLACE la zone industrielle) : port de 130 x 120 m en bord de mer, à l'ouest, en (-405, 90). Quai en béton (niveau 0,6 m, mur de quai, bassin profond devant), 15 blocs de conteneurs alignés (container_*_cote/_bout, 4 niveaux max, 4 blocs bas avec escalier), 2 portiques, cargo à quai (décor), entrepôt entrable, 2 cuves, caisses, tonneaux. 16 apparitions (93 m entre les camps), 28 points de butin (`secteur-port.js`).
