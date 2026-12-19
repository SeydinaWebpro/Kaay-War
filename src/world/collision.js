// Collisions du joueur avec le monde (Claude B). Calculs sur des nombres, vus de dessus : pas de Three.js ici.
// Trois sortes d'obstacles, tous rangés dans une grille pour rester rapides :
//  - boîtes (caisses, murs) : rectangles vus de dessus, avec leur hauteur de bas en haut
//  - murs fins (faces verticales d'un modèle 3D) : segments, avec leur hauteur
//  - sols (planchers, marches) : triangles à plat, sur lesquels on peut monter
// Le joueur est un cercle (rayon) dont les pieds sont à la hauteur footY.

export function createCollision({ stepHeight = 0.95, bodyHeight = 1.7, cell = 3 } = {}) {
  const walls = new Map();
  const floors = new Map();
  const counts = { boxes: 0, walls: 0, floors: 0 };

  const key = (ix, iz) => ix * 100003 + iz;
  function insert(map, item, minX, maxX, minZ, maxZ) {
    for (let ix = Math.floor(minX / cell); ix <= Math.floor(maxX / cell); ix++) {
      for (let iz = Math.floor(minZ / cell); iz <= Math.floor(maxZ / cell); iz++) {
        const k = key(ix, iz);
        let list = map.get(k);
        if (!list) map.set(k, (list = []));
        list.push(item);
      }
    }
  }

  return {
    counts,

    // Une boîte (caisse, mur) : de (minX, minZ) à (maxX, maxZ), entre les hauteurs yMin et yMax
    addBox(minX, minZ, maxX, maxZ, yMin, yMax) {
      insert(walls, { box: true, minX, minZ, maxX, maxZ, yMin, yMax }, minX, maxX, minZ, maxZ);
      counts.boxes++;
    },

    // Un mur fin : segment (x1, z1) -> (x2, z2), entre les hauteurs yMin et yMax
    addWall(x1, z1, x2, z2, yMin, yMax) {
      insert(walls, { box: false, x1, z1, x2, z2, yMin, yMax }, Math.min(x1, x2), Math.max(x1, x2), Math.min(z1, z2), Math.max(z1, z2));
      counts.walls++;
    },

    // Un morceau de sol : triangle à plat à la hauteur y
    addFloor(x1, z1, x2, z2, x3, z3, y) {
      insert(floors, { x1, z1, x2, z2, x3, z3, y }, Math.min(x1, x2, x3), Math.max(x1, x2, x3), Math.min(z1, z2, z3), Math.max(z1, z2, z3));
      counts.floors++;
    },

    // Hauteur du sol sous (x, z) pour quelqu'un dont les pieds sont à footY : le sol de base (y = 0) ou
    // un plancher plus haut, s'il ne dépasse pas les pieds de plus d'une marche.
    groundHeightAt(x, z, footY = 0) {
      let best = 0;
      const list = floors.get(key(Math.floor(x / cell), Math.floor(z / cell)));
      if (!list) return best;
      for (const t of list) {
        if (t.y > footY + stepHeight || t.y <= best) continue;
        const d = (t.z2 - t.z3) * (t.x1 - t.x3) + (t.x3 - t.x2) * (t.z1 - t.z3);
        if (Math.abs(d) < 1e-9) continue;
        const a = ((t.z2 - t.z3) * (x - t.x3) + (t.x3 - t.x2) * (z - t.z3)) / d;
        const b = ((t.z3 - t.z1) * (x - t.x3) + (t.x1 - t.x3) * (z - t.z3)) / d;
        if (a >= 0 && b >= 0 && a + b <= 1) best = t.y;
      }
      return best;
    },

    // Repousse "position" ({ x, z } : modifiée sur place) hors des obstacles. Le joueur glisse le long des murs.
    resolveMove(position, radius, footY = 0) {
      const low = footY + stepHeight;
      const high = footY + bodyHeight;
      for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        const cx = Math.floor(position.x / cell);
        const cz = Math.floor(position.z / cell);
        for (let ix = cx - 1; ix <= cx + 1; ix++) {
          for (let iz = cz - 1; iz <= cz + 1; iz++) {
            const list = walls.get(key(ix, iz));
            if (!list) continue;
            for (const w of list) {
              if (w.yMax <= low || w.yMin >= high) continue; // sous la marche ou au-dessus de la tête
              let nearestX;
              let nearestZ;
              if (w.box) {
                nearestX = Math.max(w.minX, Math.min(w.maxX, position.x));
                nearestZ = Math.max(w.minZ, Math.min(w.maxZ, position.z));
              } else {
                const sx = w.x2 - w.x1;
                const sz = w.z2 - w.z1;
                const lengthSq = sx * sx + sz * sz;
                const t = lengthSq > 0 ? Math.max(0, Math.min(1, ((position.x - w.x1) * sx + (position.z - w.z1) * sz) / lengthSq)) : 0;
                nearestX = w.x1 + sx * t;
                nearestZ = w.z1 + sz * t;
              }
              const dx = position.x - nearestX;
              const dz = position.z - nearestZ;
              const distSq = dx * dx + dz * dz;
              if (distSq >= radius * radius) continue;
              const dist = Math.sqrt(distSq);
              if (dist > 1e-6) {
                position.x = nearestX + (dx / dist) * radius;
                position.z = nearestZ + (dz / dist) * radius;
              } else if (w.box) {
                // Le centre est à l'intérieur de la boîte : on sort par le côté le plus proche
                const out = [position.x - w.minX, w.maxX - position.x, position.z - w.minZ, w.maxZ - position.z];
                const side = out.indexOf(Math.min(...out));
                if (side === 0) position.x = w.minX - radius;
                else if (side === 1) position.x = w.maxX + radius;
                else if (side === 2) position.z = w.minZ - radius;
                else position.z = w.maxZ + radius;
              } else {
                const length = Math.hypot(w.x2 - w.x1, w.z2 - w.z1) || 1;
                position.x += (-(w.z2 - w.z1) / length) * radius;
                position.z += ((w.x2 - w.x1) / length) * radius;
              }
              moved = true;
            }
          }
        }
        if (!moved) break;
      }
      return position;
    },
  };
}
