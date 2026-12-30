// Réseau routier de la grande carte (Claude B) : cherche, entre les « portes » des secteurs, le chemin le plus facile (peu de pente, peu de rivière,
// jamais à travers un autre secteur ni dans la mer), puis le lisse. Calculé une fois au chargement (quelques millisecondes).
// planifierRoutes({ hauteur, distRiviere, rects, H, portes, liaisons }) -> tableau de routes, chacune = liste de points [x, z] espacés de ~8 m.
export function planifierRoutes({ hauteur, distRiviere, rects, H, portes, liaisons, largEau = 7.5 }) {
  const C = 10, n = Math.floor((2 * H) / C) + 1, o = -H;                       // grille de 10 m
  const hn = new Float32Array(n * n), rd = new Float32Array(n * n), mer = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = o + i * C, z = o + j * C, k = i * n + j;
    hn[k] = hauteur(x, z); rd[k] = distRiviere(x, z);
    mer[k] = Math.sqrt(Math.sqrt(x ** 4 + z ** 4)) > H - 70 ? 1 : 0;
  }
  const interdit = (x, z, g0, g1, marge) => {                                          // dans un secteur (marge 8 m), sauf près des portes de CETTE route
    if (Math.hypot(x - g0[0], z - g0[1]) < 26 || Math.hypot(x - g1[0], z - g1[1]) < 26) return false;
    return rects.some((r) => Math.abs(x - r.cx) < r.demiX + marge && Math.abs(z - r.cz) < r.demiZ + marge);
  };
  const chercher = (g0, g1, penteMax, marge) => {
  const idx = (p) => [Math.round((p[0] - o) / C), Math.round((p[1] - o) / C)];
    const [si, sj] = idx(g0), [ei, ej] = idx(g1);
  const cout = new Float32Array(n * n).fill(1e9), prev = new Int32Array(n * n).fill(-1), clos = new Uint8Array(n * n);
    const tas = [];                                                             // tas binaire [f, k]
    const pousse = (f, k) => { tas.push([f, k]); let c = tas.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (tas[p][0] <= tas[c][0]) break; [tas[p], tas[c]] = [tas[c], tas[p]]; c = p; } };
    const tire = () => { const t = tas[0], d = tas.pop(); if (tas.length) { tas[0] = d; let c = 0; for (;;) { let m = c; const l = 2 * c + 1, r = l + 1; if (l < tas.length && tas[l][0] < tas[m][0]) m = l; if (r < tas.length && tas[r][0] < tas[m][0]) m = r; if (m === c) break; [tas[m], tas[c]] = [tas[c], tas[m]]; c = m; } } return t; };
    const k0 = si * n + sj, kf = ei * n + ej;
    cout[k0] = 0; pousse(0, k0);
    while (tas.length) {
      const [, k] = tire(); if (clos[k]) continue; clos[k] = 1; if (k === kf) break;
      const i = Math.floor(k / n), j = k % n;
      for (const [di, dj] of voisins) {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
        const kk = ni * n + nj; if (clos[kk]) continue;
        const x = o + ni * C, z = o + nj * C;
        if (mer[kk] && kk !== kf) continue;
        if (interdit(x, z, g0, g1, marge)) continue;
        const d = Math.hypot(di, dj) * C, s = Math.abs(hn[kk] - hn[k]) / d;
        if (s > penteMax) continue;                                                 // pente interdite
        let c = d * (1 + 60 * s * s);
        if (hn[kk] < 0.1) c += d * 0.6;                                         // bas-fond : on préfère le sec (la route sera surélevée en digue)
        if (rd[kk] < largEau + 6) c += 18;                                      // traversée de la rivière : possible mais évitée
        const nc = cout[k] + c; if (nc >= cout[kk]) continue;
        cout[kk] = nc; prev[kk] = k;
        pousse(nc + Math.hypot(ni - ei, nj - ej) * C, kk);
      }
    }
    return prev[kf] < 0 && kf !== k0 ? null : { prev, kf, k0 };
  };
  const voisins = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const routes = [];
  for (const [a, b] of liaisons) {
    const g0 = portes[a], g1 = portes[b];
    let prev = null, kf = 0, k0 = 0;
    for (const [penteMax, marge] of [[0.22, 4], [0.3, 3], [0.45, 3]]) {
      const r = chercher(g0, g1, penteMax, marge); if (r) { prev = r.prev; kf = r.kf; k0 = r.k0; break; }
    }
    if (!prev) { console.warn('[routes] pas de chemin entre', a, 'et', b); continue; }
    let pts = []; for (let k = kf; k >= 0; k = prev[k]) { pts.push([o + Math.floor(k / n) * C, o + (k % n) * C]); if (k === k0) break; }
    pts.reverse(); pts[0] = [g0[0], g0[1]]; pts[pts.length - 1] = [g1[0], g1[1]];
    for (let pass = 0; pass < 6; pass++) pts = pts.map((p, i) => (i === 0 || i === pts.length - 1) ? p : [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4]);   // lissage
    const out = [pts[0]]; let reste = 0;                                        // points tous les ~8 m
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      let t = 8 - reste; while (t <= L) { out.push([ax + (bx - ax) * t / L, az + (bz - az) * t / L]); t += 8; }
      reste = L - (t - 8);
    }
    out.push([g1[0], g1[1]]);
    routes.push(out);
  }
  return routes;
}
