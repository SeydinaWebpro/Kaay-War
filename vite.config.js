import { defineConfig } from 'vite';

// base './' : les chemins sont relatifs, donc le jeu marche sur GitHub Pages
// (https://ton-nom.github.io/nom-du-depot/) quel que soit le nom du dépôt.
export default defineConfig({
  base: './',
});
