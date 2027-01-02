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
- `ville1` « Grande Ville » : 300 x 240 m au nord de la clairière, centre (-30, -215), niveau 0,9 m (collines voisines supprimées). 5 rues nord-sud x 4 rues est-ouest = 30 blocs, ~100 bâtiments variés à COULEUR UNIE (une couleur par bâtiment, pas d'images sur les murs : option `unie` de `ville.js`, on remettra les images ensuite). Rues en bitume fissuré (`sol_asphalte_fissures`), trottoirs `sol_trottoir`. R+1 (escalier intérieur), rez-de-chaussée seuls (certains avec escalier EXTÉRIEUR vers un toit-terrasse), boutiques, ruines, épaves, barrières. Étages de 3 m, portes de 2,2 m sans battant, fenêtres = ouvertures (vue sniper), brèches. Extérieur seulement. 16 apparitions (camps à ~120 m), butin à tous les niveaux. Générateur : `ville.js` (`construireVille(ctx, rand, {cx,cz,demiX,demiZ,niveau,rues,unie})`).
- `ville2` « Ville de l'Ouest » : 160 x 140 m au nord-ouest, centre (-285, -245), niveau 0,9 m (collines voisines supprimées). Plus compacte que la grande ville : 3 rues nord-sud x 2 rues est-ouest = 12 blocs, davantage de R+1, moins de ruines, couleurs pastel unies (option `couleurs` / `proba` de `ville.js`). 16 apparitions (camps à ~107 m), 60 points de butin.
- `aeroport` : 300 x 190 m à l'est, centre (285, -110), niveau 0,9 m (collines voisines supprimées). Piste de 290 m (marquages blancs), taxiway + 4 bretelles, grand tarmac en béton, aérogare R+1 (accessible, escalier intérieur, porte large), 2 annexes, tour de contrôle (décor plein, 28 m), 3 hangars entrables (`hangar_mur`/`hangar_toit`, porte de 24 m), 2 réservoirs, un gros avion de ligne (fuselage de 48 m, on passe dessous), 4 jets AV-8B Harrier (`avions/harrier.glb`, 26 k triangles), 3 hélicoptères MH-60T (`avions/helico.glb`, 29 k triangles) — modèles du Drive de l'utilisateur, textures 1024 px dans `textures/avions/`. 16 apparitions (camps à ~230 m), 28 points de butin. Fichier `aeroport.js` (réutilise `ville.js` via son crochet `hook`).
- ROUTES (`routes.js`, branché dans `monde.js`) : 9 routes goudronnées (`route_z.jpg`, 7 m de large, ~1,9 km au total) calculées au chargement par recherche du chemin le plus facile (peu de pente, jamais à travers un autre secteur, jamais dans la mer). Anneau : Ville de l'Ouest -> Grande Ville -> Aéroport -> Village -> Port -> Ville de l'Ouest ; rayons depuis la clairière vers la Grande Ville, l'aéroport, le village et le port. Elles arrivent aux « portes » des secteurs (`PORTES` dans monde.js : bout d'une rue de ville, bord du tarmac, rue du village, quai). Dans les bas-fonds la route est surélevée en digue (niveau mini 0,3 m) ; la rivière se traverse à gué. `monde.routes` / `monde.portes` sont exportés (minicarte, bots).

## Étape B63 : la carte refaite d'après l'image de référence (Kaay War Battle Royale)
- `ile-donnees.js` (généré depuis l'image) : contour de l'île, lac, densité de forêt, roches, champs. `monde.js` fabrique le terrain avec : côtes ouvertes sur l'océan, plages, falaises rocheuses, lac peu profond (traversable), montagnes au nord.
- `routes-donnees.js` : routes relevées sur l'image (anneau extérieur, tour du lac, liaisons ville / port / aéroport / base).
- Secteurs replacés (repère : x = (px-550)*0.95, z = (py-436)*0.95) : Grande Ville (5,-47), Aéroport (310,-181), Port (272,20) refait en MIROIR : bassin à l'EST sur l'océan, Village (-250,-70), Forêt & camp (0,-250) (classique), Base militaire (140,224) = plateau plat pour l'instant (bâtiments à venir).
- Supprimés : la Ville de l'Ouest et l'ancienne rivière (absentes de l'image).
- `carte.minimap` : image de référence + calibration pour la mini-carte (Claude A).

## Étape B68 : base militaire (secteur-base.js)
Au sud de la carte (centre 140, 224 ; 300 x 186 m ; niveau 0,8) : route de ceinture et croix centrale, 2 grands hangars entrables, dôme radar, héliport « H », 4 casernes, 3 entrepôts, dépôt (caisse jaune), 4 miradors à escalier (plate-forme à 6 m), camions, jeeps, 2 chars, sacs de sable aux portes. Classique : 8 apparitions par camp, ouest contre est (≈250 m).

## Étape B69 : ferme (secteur-ferme.js)
Nord-ouest (centre -271, -200 ; 244 x 136 m, plateau plat niveau 0,5) : champs PEINTS dans la couleur du terrain (vert, blé, ocre, terre labourée, sillons) séparés par des chemins de terre ; 7 fermes entrables, 3 granges entrables, 3 silos, 4 tracteurs avec remorque. Classique : 8 apparitions par camp (ouest contre est). Le village du pack est juste au sud.

## Étape B70 : décors (secteur-decor.js)
- Lac : 2 pontons en planches (rive -> île du nord et île du sud), cabane de pêcheur sur la grande île, butin « Lac : îles ».
- Cascade au nord du lac : falaise de roche + nappe d'eau claire + écume.
- Tour radio rouge et blanche (42 m) au nord-ouest, sur le promontoire (+ cabane, butin).
- Camp de la forêt : 4 cabanes, 4 tentes, feu de camp, troncs.
- ile-donnees.js corrigé : le coin nord-ouest de la côte était coupé par le logo de l'image (le promontoire de la tour radio est maintenant de la terre).

## Étape B71 : port refait d'après l'image
- Terrain du port (monde.js, zone x 207..445, z -80..145) : tout ce que l'image montre comme terre (quais, 3 jetées, dock du sud) est du béton plat à 0,6 m ; l'eau est profonde (bord de quai presque vertical). L'ancien bassin creusé et le cargo collé au quai sont supprimés.
- secteur-decor.js : piles de conteneurs sur les jetées, 3 grues jaunes en bout de jetée, 3 navires amarrés (décor), butin « Port : jetées ». secteur-port.js : quai, portiques, conteneurs, entrepôt inchangés.

## Étape B72 : mini-carte
L'image de référence (nettoyée : logo et panneaux retirés de la mer) est dans public/models/private/images/carte-ile.jpg ; `carte.minimap` donne sa calibration (px = x / 0,95 + 550 ; py = z / 0,95 + 436). Voir MESSAGE-POUR-CLAUDE-A.md.

## Étape B73 : Grande Ville agrandie + place centrale
- ville.js : la Grande Ville fait maintenant 320 × 280 m (centre x 0, z -40), 5 × 5 rues, 36 blocs de bâtiments. Bandes d'apparition recalculées (équipes face à face, 8 points chacune).
- secteur-decor.js : `construirePlace` = place ronde pavée (rayon 11 m) au centre, fontaine avec bassin (collision) et 4 bancs.
- secteur-ferme.js / registre.js : la ferme est rétrécie (x -392..-160) pour ne pas chevaucher la ville ; limites de secteurs mises à jour.
- routes-donnees.js : routes régénérées avec les nouvelles zones de la ville et de la ferme.

## Étape B74 : cascade animée
secteur-decor.js : la nappe de la cascade défile maintenant (filets d'eau blancs/bleus qui descendent), l'écume au pied pulse et une brume légère respire. `construireDecor` renvoie `update(dt)` ; monde.js l'appelle dans son update. Si le canvas n'existe pas, la nappe reste simple.

## Étape B75 : hangars à toit en arc
outils.js : nouveau type de toit `toit: { type: 'voute', h }` (demi-cylindre couché + pignons en demi-disque, sans collision, comme le pignon). aeroport.js (3 hangars) et secteur-base.js (2 hangars) l'utilisent avec h 4,5 m et l'image hangar_toit.jpg. Les autres bâtiments gardent leur toit à pignon.

## Étape B76 : navires et grues détaillés
secteur-decor.js (construirePortEst) : 3 grues de quai (pieds entretoisés, cabine, flèche en treillis avec bout rouge/blanc, contrepoids, chariot + conteneur suspendu) ; 3 navires (carène rouge, flanc sombre, proue effilée, gaillard, château à 3 étages avec vitres, passerelle, cheminée, mât, piles de conteneurs, garde-corps). Navires et grues sont fusionnés en quelques objets (peu d'appels de dessin). Collision des grues : pied 4,4 × 4,4 m (inchangée sinon).
