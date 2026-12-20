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
  update(dt) {},
}
```
B ajoute lui-même ses objets à `game.scene`.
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
  getPosition(),          // THREE.Vector3 (position des pieds ou de la caméra)
  takeDamage(amount),     // appelée par les ennemis de C
  update(dt) {},
}
```
Quand le joueur meurt, A émet `player:died`.

## 4. Les menus et modes (C)

C décide comment démarrer, mettre en pause et terminer une partie.
Si C a besoin que le joueur ou le monde se remette à zéro, C le demande
à l'utilisateur et un événement `game:reset` sera ajouté ici au besoin.
(Rien n'est prévu d'avance dans cette version.)

## 5. Événements (`game.events`)

`events.on(nom, fonction)`, `events.off(nom, fonction)`, `events.emit(nom, données)`.

| Événement | Émis par | Données |
|---|---|---|
| `player:damaged` | A | `{ amount, health }` |
| `player:died` | A | `{}` |
| `enemy:killed` | C | `{ enemy }` |

Pour ajouter un événement : l'ajouter à ce tableau (via l'utilisateur).

## 6. Règles générales

- Pas de mots de passe ni de clés dans le dépôt.
- Étapes petites ; un commit Git après chaque étape validée.
- Pas de fonctionnalité en avance sur le plan.
- Les fichiers `index.js` marqués PLACEHOLDER sont remplacés par leur propriétaire.
Le monde (B) fournit en plus :
- world.resolveMove(position, radius, footY) : repousse position {x, z} hors des murs (glisse le long).
- world.groundHeightAt(x, z, footY) : hauteur du sol, planchers et marches compris (montée automatique jusqu'à 0,95 m).
- src/world/models.js : loadModel(id) charge un modèle du catalogue (public/models/CATALOGUE.md). Un appel par exemplaire.
Les modèles sont dans public/models/private/ (absents de GitHub) : ils n'existent que sur le PC de l'utilisateur.