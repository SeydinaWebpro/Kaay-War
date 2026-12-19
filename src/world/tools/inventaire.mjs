// Inventaire des modèles 3D OBJ (étape B1, Claude B). Ne modifie rien : il lit et il écrit un rapport.
//
// Utilisation (dans le terminal, à la racine du projet) :
//   node src/world/tools/inventaire.mjs "C:\chemin\vers\ton\dossier"
// Le dossier est exploré avec tous ses sous-dossiers. Résultat : un tableau à l'écran et deux fichiers
// créés dans le dossier courant : inventaire-modeles.csv (s'ouvre dans Excel) et inventaire-modeles.json.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const folder = process.argv[2];
if (!folder || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
  console.log('Donne le dossier à examiner, entre guillemets. Exemple :');
  console.log('  node src/world/tools/inventaire.mjs "C:\\Modeles"');
  process.exit(1);
}

const HEAVY_TRIANGLES = 100000; // au-delà : à alléger avant de l'utiliser dans le jeu
const TEXTURE_KEYS = ['map_kd', 'map_ka', 'map_ks', 'map_bump', 'bump', 'map_d', 'map_ke', 'norm', 'map_pr', 'map_pm'];

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.name.toLowerCase().endsWith('.obj')) yield full;
  }
}

// Lit l'OBJ ligne par ligne (les gros fichiers ne sont jamais chargés d'un coup en mémoire)
async function readObj(file) {
  const info = {
    vertices: 0, triangles: 0, hasUV: false, hasNormals: false, objects: 0, materials: new Set(), mtlFiles: [],
    min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity],
  };
  const lines = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'latin1' }), crlfDelay: Infinity });
  for await (const raw of lines) {
    const c = raw.charCodeAt(0);
    if (c === 118 /* v */) {
      if (raw.charCodeAt(1) === 32) {
        const p = raw.split(/\s+/);
        const x = +p[1], y = +p[2], z = +p[3];
        if (Number.isFinite(x + y + z)) {
          info.vertices++;
          if (x < info.min[0]) info.min[0] = x; if (x > info.max[0]) info.max[0] = x;
          if (y < info.min[1]) info.min[1] = y; if (y > info.max[1]) info.max[1] = y;
          if (z < info.min[2]) info.min[2] = z; if (z > info.max[2]) info.max[2] = z;
        }
      } else if (raw.charCodeAt(1) === 116 /* vt */) info.hasUV = true;
      else if (raw.charCodeAt(1) === 110 /* vn */) info.hasNormals = true;
    } else if (c === 102 /* f */) {
      const n = raw.trim().split(/\s+/).length - 1;
      if (n >= 3) info.triangles += n - 2; // un polygone à n côtés = n-2 triangles
    } else if (c === 111 /* o */ || c === 103 /* g */) {
      if (raw.charCodeAt(1) === 32) info.objects++;
    } else if (raw.startsWith('usemtl ')) info.materials.add(raw.slice(7).trim());
    else if (raw.startsWith('mtllib ')) info.mtlFiles.push(raw.slice(7).trim());
  }
  return info;
}

// Cherche les textures citées par le fichier .mtl et dit lesquelles manquent
function checkTextures(objFile, mtlNames) {
  const found = [];
  const missing = [];
  let mtlMissing = 0;
  for (const name of mtlNames) {
    const candidates = [path.join(path.dirname(objFile), name), path.join(path.dirname(objFile), path.basename(name))];
    const mtlPath = candidates.find((p) => fs.existsSync(p));
    if (!mtlPath) { mtlMissing++; continue; }
    for (const line of fs.readFileSync(mtlPath, 'latin1').split(/\r?\n/)) {
      const t = line.trim();
      const key = t.split(/\s+/)[0].toLowerCase();
      if (!TEXTURE_KEYS.includes(key)) continue;
      const texName = t.split(/\s+/).slice(-1)[0].replace(/\\/g, '/');
      const base = path.basename(texName);
      const ok = [path.join(path.dirname(mtlPath), texName), path.join(path.dirname(objFile), base), path.join(path.dirname(mtlPath), base)].some((p) => fs.existsSync(p));
      (ok ? found : missing).push(base);
    }
  }
  return { found: [...new Set(found)], missing: [...new Set(missing)], mtlMissing };
}

// Devine l'unité d'après la plus grande dimension (un humain fait environ 1,8 m, un bâtiment 5 à 30 m)
function guessUnit(maxDim) {
  if (maxDim >= 300) return 'mm ?';
  if (maxDim >= 40) return 'cm ?';
  if (maxDim < 0.05) return 'trop petit ?';
  return 'm';
}

const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : '-');
const files = [...walk(folder)];
console.log(`${files.length} fichier(s) OBJ trouvé(s) dans ${folder}\n`);

const rows = [];
for (const file of files) {
  const sizeMB = fs.statSync(file).size / 1048576;
  let row;
  try {
    const o = await readObj(file);
    const size = o.vertices ? o.max.map((v, i) => v - o.min[i]) : [NaN, NaN, NaN];
    const maxDim = Math.max(...size);
    const tex = checkTextures(file, o.mtlFiles);
    const notes = [];
    if (o.vertices === 0 || o.triangles === 0) notes.push('VIDE');
    if (o.triangles > HEAVY_TRIANGLES) notes.push('LOURD (à alléger)');
    if (!o.hasUV) notes.push('sans UV (texture impossible)');
    if (!o.hasNormals) notes.push('sans normales');
    if (o.mtlFiles.length === 0) notes.push('sans .mtl');
    if (tex.mtlMissing) notes.push('.mtl introuvable');
    if (tex.missing.length) notes.push('texture(s) manquante(s) : ' + tex.missing.join(' | '));
    row = {
      fichier: path.relative(folder, file), poidsMo: +sizeMB.toFixed(2), triangles: o.triangles, sommets: o.vertices,
      objets: o.objects, materiaux: o.materials.size, largeur: +fmt(size[0]), hauteur: +fmt(size[1]), profondeur: +fmt(size[2]),
      unite: guessUnit(maxDim), uv: o.hasUV ? 'oui' : 'non', textures: tex.found.length, notes: notes.join(' ; '),
    };
  } catch (error) {
    row = { fichier: path.relative(folder, file), poidsMo: +sizeMB.toFixed(2), notes: 'ERREUR de lecture : ' + error.message };
  }
  rows.push(row);
  console.log(`${String(rows.length).padStart(3)}/${files.length}  ${row.fichier}  ${row.triangles ?? '?'} triangles`);
}

rows.sort((a, b) => (b.triangles ?? 0) - (a.triangles ?? 0));

const columns = ['fichier', 'poidsMo', 'triangles', 'sommets', 'objets', 'materiaux', 'largeur', 'hauteur', 'profondeur', 'unite', 'uv', 'textures', 'notes'];
const csv = [columns.join(';'), ...rows.map((r) => columns.map((c) => String(r[c] ?? '').replace(/;/g, ',')).join(';'))].join('\n');
fs.writeFileSync('inventaire-modeles.csv', '\ufeff' + csv, 'utf8'); // le \ufeff aide Excel à lire les accents
fs.writeFileSync('inventaire-modeles.json', JSON.stringify(rows, null, 2), 'utf8');

const total = rows.reduce((s, r) => s + (r.triangles ?? 0), 0);
console.log(`\nTotal : ${rows.length} modèles, ${total.toLocaleString('fr-FR')} triangles.`);
console.log(`Lourds (plus de ${HEAVY_TRIANGLES.toLocaleString('fr-FR')} triangles) : ${rows.filter((r) => r.triangles > HEAVY_TRIANGLES).length}`);
console.log(`Avec une remarque : ${rows.filter((r) => r.notes).length}`);
console.log('\nRapports écrits dans le dossier courant : inventaire-modeles.csv et inventaire-modeles.json');
