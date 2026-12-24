# CONTRACT.md — Règles communes du projet

Jeu : FPS 3D d'arène contre des bots, solo, dans le navigateur.
Technos : JavaScript (modules ES), Three.js, Vite. PC Windows 10.

Ce fichier est LA référence. Chaque Claude le lit en premier, le respecte,
et ne modifie que ses propres dossiers. Pour changer ce contrat ou demander
quelque chose à un autre Claude : passer par l'utilisateur.

## 1. Qui possède quoi

| Claude | Rôle | Dossiers à lui seul |
|---|---|---|
| A | Joueur | `src/player/`, `src/weapons/`, `src/hud/`, `src/main.js`, `src/core/` |
| B | Monde et modèles 3D | `src/world/`, `public/models/` |
| C | Ennemis, modes, menus, sons | `src/enemies/`, `src/modes/`, `src/ui/`, `src/audio/` |

Fichiers racine (`package.json`, `index.html`, `CONTRACT.md`, `.gitignore`) :
on ne les écrase jamais. Toute modification passe par l'utilisateur.
Ajouter une dépendance : la justifier à l'utilisateur d'abord.

## 2. L'objet `game`

`src/main.js` crée un objet `game` et le donne à chaque partie :

```js
game = {
  THREE,      // la bibliothèque Three.js
  scene,      // THREE.Scene
  camera,     // THREE.PerspectiveCamera (pilotée par le joueur)
  renderer,   // THREE.WebGLRenderer
  events,     // bus d'événements (section 5)
  world,      // fourni par B
  enemies,    // fourni par C
  player,     // fourni par A
}
```

Ordre de création : `world`, puis `enemies`, puis `player`.
Dans la boucle : `world.update(dt)`, `enemies.update(dt)`, `player.update(dt)`.
`dt` = secondes écoulées depuis l'image précédente.

## 3. Ce que chacun fournit

Chaque partie expose une fonction dans son `index.js`.

### B — `src/world/index.js` : `createWorld(game)`

```js
{
  colliders: [THREE.Box3, ...],      // boîtes de collision (murs, caisses, sol)
  spawnPoints: [THREE.Vector3, ...], // points d'apparition (au sol)
  resolveMove(position, radius, footY), // repousse position {x, z} hors des obstacles (modifiée sur place), le joueur glisse le long des murs
  groundHeightAt(x, z, footY),          // hauteur du sol : 0, ou un plancher / une marche à portée des pieds (0,95 m)
  update(dt) {},
}
```
B ajoute lui-même ses objets à `game.scene`.
Pour le déplacement, le joueur (A) utilise `resolveMove` (rayon 0,3) et `groundHeightAt` ; s'ils n'existent pas,
il se rabat sur les boîtes de `colliders`.
Unités : 1 unité Three.js = 1 mètre. Sol à y = 0.

### C — `src/enemies/index.js` : `createEnemies(game)`

```js
{
  list: [enemy, ...],   // ennemis actuellement dans le jeu
  update(dt) {},
}
```
Chaque `enemy` :
```js
{
  object3D,           // THREE.Object3D (pour viser et tirer dessus)
  alive,              // true / false
  takeDamage(amount, info), // appelée par les armes de A
}
```
Quand un ennemi meurt, C émet `enemy:killed`.

### A — `src/player/index.js` : `createPlayer(game)`

```js
{
  health,                 // 0 à 100
  dead,                   // true quand health = 0
  getPosition(),          // THREE.Vector3 (position des pieds ou de la caméra)
  takeDamage(amount),     // appelée par les ennemis de C
  heal(amount),           // rend de la vie (sans dépasser 100)
  respawn(point?),        // vie et munitions pleines, aux pieds de `point` (sinon un point d'apparition du monde)
  rejouer(),              // respawn() puis émet `game:reset` (appelée quand le joueur appuie sur Entrée après sa mort)
  update(dt) {},
}
```
Quand le joueur meurt, A émet `player:died`. Il affiche alors « Tu es mort » ; Entrée (après 1,5 s) appelle `rejouer()`.

## 4. Les menus et modes (C)

C décide comment démarrer, mettre en pause et terminer une partie. A fournit ce dont un menu a besoin :

| À appeler | Ce que ça fait |
|---|---|
| `game.pause()` / `game.resume()` | arrête / relance le jeu (le monde, les bots et le joueur ne bougent plus ; l'image reste affichée). `game.paused` dit l'état |
| `game.player.lockPointer()` | capture la souris pour jouer. **À appeler depuis un clic** (ex. bouton « Jouer »), sinon le navigateur refuse |
| `game.player.unlockPointer()` | libère la souris (pour cliquer dans un menu) |
| `game.player.setSensibilite(x)` | sensibilité de la souris, de 0,2 à 3 (1 = normal). Renvoie la valeur retenue ; mémorisée dans le navigateur |
| `game.player.getSensibilite()` | la valeur actuelle (pour un curseur de réglage) |
| `game.player.setChampVision(deg)` / `getChampVision()` / `getChampVisionDefaut()` | champ de vision normal, 60 à 110 degrés (retourne la valeur retenue ; mémorisé) |
| `game.player.setRadar(bool)` / `getRadar()` | affiche ou cache le radar (mémorisé) |
| `game.player.sac.etat()` | `{ kits, lots, soinRestant }` : sac à dos (Tab = aperçu, H = se soigner, G = munitions). Les trousses et caisses du sol, et le butin, y vont. |
| `game.player.butin.poser(x, z, contenu?)` | pose une boîte de butin (aussi posée automatiquement à chaque `enemy:killed`) |
| `game.player.setVolume(0..1)` / `getVolume()` / `getVolumeDefaut()` | volume des sons du jeu (0 = muet, mémorisé). Sons fabriqués par code, aucun fichier audio. |
| `game.player.rejouer()` | remet le joueur à zéro et émet `game:reset` |

Menu de départ : mettre `game.pause()` dès le chargement ; sur « Jouer » : `game.resume()` puis `game.player.lockPointer()`.
Menu pause : quand l'utilisateur appuie sur Échap, le navigateur libère la souris tout seul (événement `pointerlockchange` du `document`) : C affiche alors son menu et appelle `game.pause()`.
Le menu doit être au-dessus de l'interface de A (`z-index` élevé) : l'interface de A est en `position:fixed` sans `z-index`.
Si C a besoin d'autre chose, il le demande à l'utilisateur.

## 5. Événements (`game.events`)

`events.on(nom, fonction)`, `events.off(nom, fonction)`, `events.emit(nom, données)`.

| Événement | Émis par | Données |
|---|---|---|
| `player:damaged` | A | `{ amount, health }` |
| `player:died` | A | `{}` |
| `game:reset` | A | `{}` — le joueur choisit de rejouer après sa mort : C retire les bots et remet les vagues à zéro |
| `game:paused` | A | `{}` — le jeu vient d'être mis en pause (`game.pause()`) |
| `game:resumed` | A | `{}` — le jeu repart (`game.resume()`) |
| `enemy:killed` | C | `{ enemy }` |

Pour ajouter un événement : l'ajouter à ce tableau (via l'utilisateur).

## 6. Règles générales

- Pas de mots de passe ni de clés dans le dépôt.
- Étapes petites ; un commit Git après chaque étape validée.
- Pas de fonctionnalité en avance sur le plan.
- Les fichiers `index.js` marqués PLACEHOLDER sont remplacés par leur propriétaire.

## Carte plein écran (touche M, par A)
A dessine une carte 2D de toute la carte du monde (touche **M** : molette = zoom, glisser = déplacer, clic = poser un repère ; elle met le jeu en pause).
Elle utilise `game.world.colliders` (petites boîtes = arbres/véhicules, grandes = bâtiments). Pour que les noms de zones et le lac soient justes,
B peut ajouter à l'objet renvoyé par `createWorld` (facultatif ; sans cela A utilise des valeurs par défaut qui décrivent la Grande Île actuelle) :

```js
carte: {
  zones: [{ nom: 'Port', x: 150, z: 0 }, /* ... */],   // nom affiché et centre de la zone (mètres)
  lac: { x: -130, z: 140, rayon: 48 },                 // ou null s'il n'y a pas de lac
}
```
# CONTRACT.md — Règles communes du projet

Jeu : FPS 3D d'arène contre des bots, solo, dans le navigateur.
Technos : JavaScript (modules ES), Three.js, Vite. PC Windows 10.

Ce fichier est LA référence. Chaque Claude le lit en premier, le respecte,
et ne modifie que ses propres dossiers. Pour changer ce contrat ou demander
quelque chose à un autre Claude : passer par l'utilisateur.

## 1. Qui possède quoi

| Claude | Rôle | Dossiers à lui seul |
|---|---|---|
| A | Joueur | `src/player/`, `src/weapons/`, `src/hud/`, `src/main.js`, `src/core/` |
| B | Monde et modèles 3D | `src/world/`, `public/models/` |
| C | Ennemis, modes, menus, sons | `src/enemies/`, `src/modes/`, `src/ui/`, `src/audio/` |

Fichiers racine (`package.json`, `index.html`, `CONTRACT.md`, `.gitignore`) :
on ne les écrase jamais. Toute modification passe par l'utilisateur.
Ajouter une dépendance : la justifier à l'utilisateur d'abord.

## 2. L'objet `game`

`src/main.js` crée un objet `game` et le donne à chaque partie :

```js
game = {
  THREE,      // la bibliothèque Three.js
  scene,      // THREE.Scene
  camera,     // THREE.PerspectiveCamera (pilotée par le joueur)
  renderer,   // THREE.WebGLRenderer
  events,     // bus d'événements (section 5)
  world,      // fourni par B
  enemies,    // fourni par C
  player,     // fourni par A
}
```

Ordre de création : `world`, puis `enemies`, puis `player`.
Dans la boucle : `world.update(dt)`, `enemies.update(dt)`, `player.update(dt)`.
`dt` = secondes écoulées depuis l'image précédente.

## 3. Ce que chacun fournit

Chaque partie expose une fonction dans son `index.js`.

### B — `src/world/index.js` : `createWorld(game)`

```js
{
  colliders: [THREE.Box3, ...],      // boîtes de collision (murs, caisses, sol)
  spawnPoints: [THREE.Vector3, ...], // points d'apparition (au sol)
  resolveMove(position, radius, footY), // repousse position {x, z} hors des obstacles (modifiée sur place), le joueur glisse le long des murs
  groundHeightAt(x, z, footY),          // hauteur du sol : 0, ou un plancher / une marche à portée des pieds (0,95 m)
  update(dt) {},
}
```
B ajoute lui-même ses objets à `game.scene`.
Pour le déplacement, le joueur (A) utilise `resolveMove` (rayon 0,3) et `groundHeightAt` ; s'ils n'existent pas,
il se rabat sur les boîtes de `colliders`.
Unités : 1 unité Three.js = 1 mètre. Sol à y = 0.

### C — `src/enemies/index.js` : `createEnemies(game)`

```js
{
  list: [enemy, ...],   // ennemis actuellement dans le jeu
  update(dt) {},
}
```
Chaque `enemy` :
```js
{
  object3D,           // THREE.Object3D (pour viser et tirer dessus)
  alive,              // true / false
  takeDamage(amount, info), // appelée par les armes de A
}
```
Quand un ennemi meurt, C émet `enemy:killed`.

### A — `src/player/index.js` : `createPlayer(game)`

```js
{
  health,                 // 0 à 100
  dead,                   // true quand health = 0
  getPosition(),          // THREE.Vector3 (position des pieds ou de la caméra)
  takeDamage(amount),     // appelée par les ennemis de C
  heal(amount),           // rend de la vie (sans dépasser 100)
  respawn(point?),        // vie et munitions pleines, aux pieds de `point` (sinon un point d'apparition du monde)
  rejouer(),              // respawn() puis émet `game:reset` (appelée quand le joueur appuie sur Entrée après sa mort)
  update(dt) {},
}
```
Quand le joueur meurt, A émet `player:died`. Il affiche alors « Tu es mort » ; Entrée (après 1,5 s) appelle `rejouer()`.

## 4. Les menus et modes (C)

C décide comment démarrer, mettre en pause et terminer une partie. A fournit ce dont un menu a besoin :

| À appeler | Ce que ça fait |
|---|---|
| `game.pause()` / `game.resume()` | arrête / relance le jeu (le monde, les bots et le joueur ne bougent plus ; l'image reste affichée). `game.paused` dit l'état |
| `game.player.lockPointer()` | capture la souris pour jouer. **À appeler depuis un clic** (ex. bouton « Jouer »), sinon le navigateur refuse |
| `game.player.unlockPointer()` | libère la souris (pour cliquer dans un menu) |
| `game.player.setSensibilite(x)` | sensibilité de la souris, de 0,2 à 3 (1 = normal). Renvoie la valeur retenue ; mémorisée dans le navigateur |
| `game.player.getSensibilite()` | la valeur actuelle (pour un curseur de réglage) |
| `game.player.setChampVision(deg)` / `getChampVision()` / `getChampVisionDefaut()` | champ de vision normal, 60 à 110 degrés (retourne la valeur retenue ; mémorisé) |
| `game.player.setRadar(bool)` / `getRadar()` | affiche ou cache le radar (mémorisé) |
| `game.player.sac.etat()` | `{ kits, lots, soinRestant }` : sac à dos (Tab = aperçu, H = se soigner, G = munitions). Les trousses et caisses du sol, et le butin, y vont. |
| `game.player.entrerAvion(() => ({x, y, z}))` | le joueur voyage dans l'avion (sa caméra suit la fonction, armes coupées). Espace pour sauter. |
| `game.player.sauter(x, y, z)` / `ouvrirParachute()` | saute tout de suite d'un point / ouvre le parachute (auto à 150 m du sol) |
| `game.player.estEnVol()` / `phaseVol()` | `null`, `'avion'`, `'chute'` ou `'parachute'` |
| `game.player.avionDeTest()` | avion invisible à 500 m qui traverse l'île, pour essayer sans le mode de jeu |
| événements `player:jumped`, `player:parachute`, `player:landed` | émis par A : `{ x, y, z }` (et `vitesse` pour landed) |
| `game.world.demiTaille` (optionnel, B) | demi-côté de l'île (m) ; sinon 190. Le vol ne sort pas de l'île. |
| `game.player.menuObjets` | menu d'objets transparent : `ouvrirSac()` (Tab), `ouvrirProche()` (E près d'une boîte ou d'une caisse larguée), `fermer()`, `estOuvert()`. Met le jeu en pause (comme la carte M). |
| `game.world.largages` (B) | `caisseProche`, `ouvrir`, `positions` : A ouvre les caisses larguées avec E ; kits et munitions vont dans le sac, les grenades restent dans la caisse tant qu'elles n'existent pas |
| `public/icones/index.json` (facultatif) | liste des PNG à fond transparent fournis dans `public/icones/` (voir src/hud/icones.js) ; sinon les images sont dessinées par le code |
| `game.player.butin.poser(x, z, contenu?)` | pose une boîte de butin (aussi posée automatiquement à chaque `enemy:killed`) |
| `game.player.setVolume(0..1)` / `getVolume()` / `getVolumeDefaut()` | volume des sons du jeu (0 = muet, mémorisé). Sons fabriqués par code, aucun fichier audio. |
| `game.player.rejouer()` | remet le joueur à zéro et émet `game:reset` |

Menu de départ : mettre `game.pause()` dès le chargement ; sur « Jouer » : `game.resume()` puis `game.player.lockPointer()`.
Menu pause : quand l'utilisateur appuie sur Échap, le navigateur libère la souris tout seul (événement `pointerlockchange` du `document`) : C affiche alors son menu et appelle `game.pause()`.
Le menu doit être au-dessus de l'interface de A (`z-index` élevé) : l'interface de A est en `position:fixed` sans `z-index`.
Si C a besoin d'autre chose, il le demande à l'utilisateur.

## 5. Événements (`game.events`)

`events.on(nom, fonction)`, `events.off(nom, fonction)`, `events.emit(nom, données)`.

| Événement | Émis par | Données |
|---|---|---|
| `player:damaged` | A | `{ amount, health }` |
| `player:died` | A | `{}` |
| `game:reset` | A | `{}` — le joueur choisit de rejouer après sa mort : C retire les bots et remet les vagues à zéro |
| `game:paused` | A | `{}` — le jeu vient d'être mis en pause (`game.pause()`) |
| `game:resumed` | A | `{}` — le jeu repart (`game.resume()`) |
| `enemy:killed` | C | `{ enemy }` |

Pour ajouter un événement : l'ajouter à ce tableau (via l'utilisateur).

## 6. Règles générales

- Pas de mots de passe ni de clés dans le dépôt.
- Étapes petites ; un commit Git après chaque étape validée.
- Pas de fonctionnalité en avance sur le plan.
- Les fichiers `index.js` marqués PLACEHOLDER sont remplacés par leur propriétaire.

## Carte plein écran (touche M, par A)
A dessine une carte 2D de toute la carte du monde (touche **M** : molette = zoom, glisser = déplacer, clic = poser un repère ; elle met le jeu en pause).
Elle utilise `game.world.colliders` (petites boîtes = arbres/véhicules, grandes = bâtiments). Pour que les noms de zones et le lac soient justes,
B peut ajouter à l'objet renvoyé par `createWorld` (facultatif ; sans cela A utilise des valeurs par défaut qui décrivent la Grande Île actuelle) :

```js
carte: {
  zones: [{ nom: 'Port', x: 150, z: 0 }, /* ... */],   // nom affiché et centre de la zone (mètres)
  lac: { x: -130, z: 140, rayon: 48 },                 // ou null s'il n'y a pas de lac
}
```