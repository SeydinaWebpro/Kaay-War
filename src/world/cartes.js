// Liste des cartes pour les menus (Claude B). Lue par ui/menus.js (premier élément = carte par défaut).
// La liste complète et à jour (modes, taille) est dans maps/registre.js ; ici seulement les cartes jouables.
import { CARTES_INFOS, CARTES_DISPONIBLES } from './maps/registre.js';
export const CARTES = CARTES_INFOS.filter((c) => CARTES_DISPONIBLES.includes(c.id));
