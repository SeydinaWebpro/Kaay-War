// Menu d'objets (Claude A) : relie l'interface transparente (src/hud/inventaire.js) au sac, aux boîtes de butin,
// aux caisses larguées et aux armes.
//   Tab  : ouvre le sac. On clique un kit ou un lot pour le DÉPOSER (il est posé dans une boîte à tes pieds).
//   E    : près d'une boîte de butin ou d'une caisse larguée, ouvre le sac ET la caisse côte à côte :
//          clic sur un objet de la caisse = le PRENDRE ; clic sur un objet du sac = le DÉPOSER dans la caisse.
//   Tab, E ou Échap referment. Le jeu est en pause pendant que le menu est ouvert (on se sert de la souris).
import { createInventaire } from '../hud/inventaire.js';
import { SOIN } from './sac.js';

const NOMS_MUNITIONS = { fusil: 'Munitions de fusil', pistolet: 'Munitions de pistolet', pompe: 'Munitions de pompe', sac: 'Lot de munitions' };

export function createMenuObjets(game, { sac, butin, weapons, son, armure, position, devant }) {
  const inventaire = createInventaire(game);
  let boite = null;   // la boîte / caisse affichée à droite (null = sac seul)
  let depot = null;   // boîte créée aux pieds du joueur pour y déposer, quand on n'ouvre pas de caisse

  // ---- Vignettes ----
  function vignettesSac() {
    const liste = weapons.listeArmes().map((a) => ({
      type: 'arme', nom: a.nom, detail: `${a.chargeur} / ${a.reserve}`, badge: a.courante ? 'En main' : '', indice: 'Arme équipée (les armes ne se jettent pas pour l’instant)',
    }));
    const { kits, lots, grenades } = sac.etat();
    if (kits > 0) liste.push({ type: 'kit', nom: 'Kit médical', detail: `+${SOIN} PV · touche H`, quantite: kits, indice: 'Clic : déposer un kit' });
    if (armure?.possede()) liste.push({ type: 'gilet', nom: 'Gilet pare-balles', detail: `protection ${armure.niveau()} / 100`, indice: 'Glisser vers « jeter » ou clic : l’enlever et le déposer' });
    if (grenades > 0) liste.push({ type: 'grenade', nom: 'Grenade', detail: 'touche F', quantite: grenades, indice: 'Clic : déposer une grenade' });
    if (lots > 0) liste.push({ type: 'munitions', nom: 'Lot de munitions', detail: 'touche G', quantite: lots, indice: 'Clic : déposer un lot' });
    return liste;
  }

  function vignettesBoite() {
    return boite.contenu.map((o) => {
      if (o.type === 'arme') return { type: 'arme', nom: o.def.nom, detail: `${o.chargeur} / ${o.reserve}`, indice: `Clic : prendre (remplace ${weapons.listeArmes().find((a) => a.courante)?.nom ?? 'l’arme en main'})` };
      if (o.type === 'gilet') return { type: 'gilet', nom: 'Gilet pare-balles', detail: `protection ${o.valeur ?? 100}`, indice: 'Clic : l’enfiler (protège de 60 % des dégâts)' };
      if (o.type === 'soin') return { type: 'kit', nom: 'Kit médical', detail: `+${SOIN} PV`, quantite: o.quantite ?? 1, indice: 'Clic : prendre' };
      if (o.type === 'munitions') return { type: 'munitions', nom: NOMS_MUNITIONS[o.variante] ?? 'Munitions', quantite: o.quantite ?? 1, indice: 'Clic : prendre' };
      return { type: 'grenade', nom: 'Grenade', detail: 'touche F pour lancer', quantite: o.quantite ?? 1, indice: 'Clic : prendre' };
    });
  }

  // ---- Clics ----
  function prendre(i) {
    const o = boite?.contenu[i];
    if (!o) return;
    if (o.type === 'arme') {
      weapons.prendreArme(o.def, o.chargeur, o.reserve);
      boite.contenu.splice(i, 1);
    } else if (o.type === 'gilet') {
      if (armure?.equiper(o.valeur ?? 100)) { o.quantite = 0; son?.jouer('ramasser'); }
    } else if (o.type === 'soin' || o.type === 'munitions' || o.type === 'grenade') {
      const ajouter = o.type === 'soin' ? () => sac.ajouterKit() : o.type === 'grenade' ? () => sac.ajouterGrenade() : () => sac.ajouterLot();
      let pris = 0;
      while ((o.quantite ?? 1) - pris > 0 && ajouter()) pris++;
      o.quantite = (o.quantite ?? 1) - pris;
    }
    butin.nettoyer(boite);
    if (!butin.existe(boite)) { if (boite === depot) depot = null; }
  }

  function deposer(i, versSol = false) {
    const vignette = vignettesSac()[i];
    if (!vignette) return;
    let objet = null;
    if (vignette.type === 'gilet') { const v = armure?.retirer() ?? 0; if (v > 0) objet = { type: 'gilet', quantite: 1, valeur: v }; }
    else if (vignette.type === 'grenade' && sac.retirerGrenade()) objet = { type: 'grenade', quantite: 1 };
    else if (vignette.type === 'kit' && sac.retirerKit()) objet = { type: 'soin', quantite: 1 };
    else if (vignette.type === 'munitions' && sac.retirerLot()) objet = { type: 'munitions', variante: 'sac', quantite: 1 };
    if (!objet) return;
    if (versSol || !boite || !butin.existe(boite)) {
      // Pas de caisse ouverte : on dépose dans une boîte devant les pieds (la même pour tous les dépôts)
      const p = position(), d = devant();
      // On réutilise une boîte déjà posée tout près (par exemple celle d'un dépôt précédent) plutôt que d'en empiler
      if (!depot || !butin.existe(depot)) depot = butin.boiteProche(p.x + d.x * 0.9, p.z + d.z * 0.9, 1.6) ?? butin.poser(p.x + d.x * 0.9, p.z + d.z * 0.9, []);
      if (!versSol) boite = depot;
    }
    butin.ajouter(versSol ? depot : boite, objet);
    son?.jouer('ramasser');
  }

  function ouvrir(avecBoite) {
    const options = {
      titreSac: (() => { const l = sac.limites(), e = sac.etat(); return `Sac à dos — kits ${e.kits}/${l.kitsMax} · munitions ${e.lots}/${l.lotsMax} · grenades ${e.grenades}/${l.grenadesMax}`; })(),
      lireSac: vignettesSac,
      cliquerSac: (i) => deposer(i),
      jeterSac: (i) => deposer(i, true),
      aide: avecBoite ? 'Clique ou glisse : caisse → sac = prendre · sac → caisse = déposer · E / Tab / Échap : fermer' : 'Glisse un objet vers « jeter » pour le laisser par terre · Tab / Échap : fermer',
    };
    // Le titre du sac suit les quantités : on le recalcule à chaque redessin
    Object.defineProperty(options, 'titreSac', { get: () => { const l = sac.limites(), e = sac.etat(); return `Sac à dos — kits ${e.kits}/${l.kitsMax} · munitions ${e.lots}/${l.lotsMax} · grenades ${e.grenades}/${l.grenadesMax}`; } });
    if (avecBoite) {
      options.titreBoite = boite.contenu.some((o) => o.type === 'arme') && boite.age !== undefined && boite.duree > 200 ? 'Caisse larguée' : 'Boîte de butin';
      options.lireBoite = vignettesBoite;
      options.cliquerBoite = prendre;
    }
    return inventaire.ouvrir(options);
  }

  return {
    estOuvert: () => inventaire.estOuvert(),
    // Tab : le sac seul
    ouvrirSac() { boite = null; depot = null; return ouvrir(false); },
    // E : la caisse ou la boîte la plus proche, avec le sac à côté
    ouvrirProche() {
      const p = position();
      const b = butin.ouvrir(p.x, p.z);
      if (!b) return false;
      boite = b; depot = null;
      son?.jouer('ramasser');
      return ouvrir(true);
    },
    fermer() {
      if (!inventaire.fermer()) return false;
      if (boite) butin.nettoyer(boite);
      boite = null; depot = null;
      return true;
    },
    rafraichir: () => inventaire.rafraichir(),
  };
}
