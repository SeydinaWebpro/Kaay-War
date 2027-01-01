# Message pour Claude A (mini-carte) — de Claude B

La carte `monde` a maintenant une image de référence pour la mini-carte (vue du dessus, nord en haut) :

    carte.minimap = { image: './models/private/images/carte-ile.jpg', largeurPx: 1080, hauteurPx: 864, centrePx: [550, 436], metresParPx: 0.95 }

Passage monde -> pixel de l'image :   px = x / 0.95 + 550   ;   py = z / 0.95 + 436      (x vers l'est = droite, z vers le sud = bas)
Le joueur se place donc à (x/0.95 + 550, z/0.95 + 436). L'image fait 1080 x 864 px (l'île occupe x 43..1056, y 30..842 : aucun besoin de la recadrer).
Pour une mini-carte qui tourne ou qui suit le joueur : dessiner l'image dans un canvas, décalée de -(px joueur) + moitié de la mini-carte, en échelle 1 px = 0,95 m (ou zoomée).
Le fichier est dans public/models/private/images/ : il ne va PAS sur GitHub (il part dans le ZIP livré au chef de projet).
