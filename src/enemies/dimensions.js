// Les dimensions d'un bot, utilisées par enemy.js (collisions) et navigation.js (chemins).
// Elles sont ici, à un seul endroit, pour que les deux fichiers ne se contredisent jamais.
export const RAYON = 0.4; // "épaisseur" du bot pour les collisions (vu du dessus : un cercle), en mètres
export const HAUTEUR_BOT = 1.85; // mètres
export const HAUTEUR_MARCHE = 0.3; // un obstacle plus bas que ça (sol, bordure) ne bloque pas le bot
