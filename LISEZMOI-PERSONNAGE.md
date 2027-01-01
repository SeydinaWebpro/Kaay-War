# Personnage animé (B65, remplace B64)
- `public/models/private/characters/heros.glb` (1 Mo, NE PAS mettre sur GitHub) : ton personnage + 9 animations : Idle (repos), IdleLook (repos : regarde à gauche puis à droite), Walk, Jog (course), Run (course rapide), Jump, Climb (grimper), Melee (coup de poing), SideKick (coup de pied).
  Les 7 premières+coups viennent des animations de l'ancien personnage (tes fichiers Idle_1, Walk_1, Jog, Run, Jump_In_Place_2, Left_Hook, Side_Kick), recalées sur le squelette du nouveau. Climb est fabriquée à la main. IdleLook = Idle + rotation du cou.
- `src/world/characters/miora.js` : même fonction `loadMioraCharacter()`, même `animator.update(dt, { speed, airborne, crouch })`. Nouveautés optionnelles : `climb: true` dans update (grimper), `animator.attack('melee' | 'kick')`.
- Au repos, au bout de 5 s d'immobilité, il regarde à gauche puis à droite, puis revient au repos.
- Les mains à l'écran (vue du joueur) sont dessinées par `src/weapons/mains.js` (Claude A) : pas touché.

## B66 : doigts
- Le squelette a déjà 15 os par main (5 doigts x 3 phalanges). `miora.js` les replie : main détendue par défaut ; dès qu'une arme est dans le même groupe que le personnage (cas du menu d'accueil), le code mesure l'épaisseur de l'arme à l'endroit de chaque main (images 8, 40 et 150) et referme les doigts en conséquence (arme fine = poing serré, gros garde-main = doigts moins fermés).
- Pas de changement chez Claude C : le menu appelle toujours loadMioraCharacter().

## B67 : bras à l'écran (vue du joueur)
- `public/models/private/characters/bras.glb` (0,18 Mo) : le bras droit (main serrée sur la poignée) et le bras gauche (main en coupe sous le garde-main), de ton personnage, avec les doigts repliés. Taille x1,2 pour bien remplir l'écran.
- `src/world/characters/bras-vue.js` : `remplacerParBrasPerso(mains)`.
- **Pour Claude A** (src/weapons/index.js, 2 endroits) : après `const mains = creerMains(THREE, def);` ajouter `remplacerParBrasPerso(mains);` ; idem pour `poings` ; et en haut : `import { remplacerParBrasPerso } from '../world/characters/bras-vue.js';`. Rien d'autre à changer.
