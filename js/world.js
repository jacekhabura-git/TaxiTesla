// Buduje cały świat: ulice, rzekę, zabudowę, zieleń, sygnalizację i miejsca z listy.
import * as THREE from '../vendor/three.module.min.js';
import { POIS, RESERVED, TOWNS, GUIDES, RUNWAY, LAKES, BOUNDS } from './map.js';
import { nodes, edges, edgeById, at, off, nearest, onRoad, river, riverDist, lotOf, obbOverlap, obbRoadClear, mulberry, WALK } from './roads.js';
import { Batch } from './batch.js';
import { makeMaterials, Signs } from './textures.js';
import { buildPlace } from './places.js';
import { TYPES, CAR_COLORS, carMaterial, merge } from './cars.js';
import { Props, signFace } from './props.js';

export class Colliders {
  constructor() { this.g = new Map(); this.cell = 40; }
  add(o) {
    o.r = o.r || Math.hypot(o.hw, o.hd); const c = this.cell;
    for (let x = Math.floor((o.x - o.r) / c); x <= Math.floor((o.x + o.r) / c); x++) for (let z = Math.floor((o.z - o.r) / c); z <= Math.floor((o.z + o.r) / c); z++) { const k = x * 100003 + z; if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(o); }
  }
  // wypycha koło z przeszkód; zwraca normalną i głębokość
  hit(x, z, r) {
    const c = this.cell; let best = null;
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
      for (const o of this.g.get(i * 100003 + j) || []) {
        const dx = x - o.x, dz = z - o.z; let nx, nz, depth;
        if (o.hw === undefined) { const d = Math.hypot(dx, dz) || .01; depth = o.r + r - d; nx = dx / d; nz = dz / d; } else {
          const lx = dx * o.nz - dz * o.nx, lz = dx * o.nx + dz * o.nz, qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
          let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
          if (d > .001) { depth = r - d; ex /= d; ez /= d; } else { const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; depth = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; depth = pz + r; } }
          nx = ex * o.nz + ez * o.nx; nz = -ex * o.nx + ez * o.nz;
        }
        if (depth > 0 && (!best || depth > best.depth)) best = { nx, nz, depth, o };
      }
    }
    return best;
  }
}

export function buildWorld(scene, font) {
  const mats = makeMaterials(), b = new Batch(mats), rnd = mulberry(1257), signs = new Signs(font), col = new Colliders(), props = new Props(), boards = [], posts = [];
  const pick = (a) => a[rnd() * a.length | 0], lots = POIS.map(lotOf), placed = lots.filter((l) => l.w).map((l) => l.obb);
  const reserved = RESERVED.map(([x, z, hw, hd]) => ({ x, z, nx: 0, nz: 1, hw, hd }));
  const trees = [], pines = [], lamps = [], parked = [], people = [], chargers = [], pumps = [];
  mats.sign = null;
  const solid = (x, z, w, d) => { const [X, , Z] = b.P(x, 0, z); col.add({ x: X, z: Z, nx: b.f.nx, nz: b.f.nz, hw: w / 2, hd: d / 2 }); };
  const addTree = (x, z, s, pine) => { (pine ? pines : trees).push([x, z, s * (.85 + rnd() * .4), rnd()]); if (s > .5) col.add({ x, z, r: .35 }); };
  const sign = (x, y, z, w, h, text, o = {}, back = false) => {
    const uv = signs.add(text, o), X = w / 2, Y = h / 2;
    b.poly('sign', back ? [[x - X, y - Y, z], [x + X, y - Y, z], [x + X, y + Y, z], [x - X, y + Y, z]] : [[x + X, y - Y, z], [x - X, y - Y, z], [x - X, y + Y, z], [x + X, y + Y, z]], '#fff', uv);
  };
  const pylon = (x, z, h, text, o, w, sh) => { b.box('flat', x, z, .7, h - sh - .3, .7, '#7b8085'); b.box('flat', x, z, w + .3, sh + .3, .5, '#e9e9e6', { y: h - sh - .3 }); sign(x, h - sh / 2 - .15, z - .3, w, sh, text, o); sign(x, h - sh / 2 - .15, z + .3, w, sh, text, o, true); solid(x, z, .8, .8); };

  // --- teren -------------------------------------------------------------
  const MX = (BOUNDS.x0 + BOUNDS.x1) / 2, MZ = (BOUNDS.z0 + BOUNDS.z1) / 2; { const s = 3600, cx = MX, cz = MZ; b.world('grass', [[cx - s, 0, cz + s], [cx + s, 0, cz + s], [cx + s, 0, cz - s], [cx - s, 0, cz - s]], '#7d9c58', [[0, 0], [120, 0], [120, 120], [0, 120]]); }
  const patchPoly = (pts, c, mat = 'patch', sc = 34) => { let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) pts = [...pts].reverse(); b.world(mat, pts.map(([x, z]) => [x, 0, z]), c, pts.map(([x, z]) => [x / sc, z / sc])); };
  // pola uprawne na zachodzie
  for (let i = 0; i < 330; i++) {
    const x = -2750 + rnd() * 2050, z = -900 + rnd() * 1400, w = 35 + rnd() * 70, d = 60 + rnd() * 90, a = .25 + rnd() * .2, c = Math.cos(a), s = Math.sin(a);
    if (z > 60 && x > -900) continue;
    patchPoly([[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + (p * c - q * s) / 2, z + (p * s + q * c) / 2]), pick(['#c9b45d', '#b9a24c', '#8fa84e', '#6f9446', '#a3b45e', '#d6c46f', '#7f8f4a', '#977c50']));
  }
  // pola na północy, wschodzie i południu
  for (const [x0, x1, z0, z1, n] of [[-150, 1850, -1350, -640, 170], [1080, 1860, -640, 190, 80], [-650, 800, 640, 1300, 110]]) for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), w = 40 + rnd() * 70, d = 60 + rnd() * 90, a = -.2 + rnd() * .4, c = Math.cos(a), s = Math.sin(a);
    patchPoly([[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + (p * c - q * s) / 2, z + (p * s + q * c) / 2]), pick(['#c9b45d', '#8fa84e', '#6f9446', '#a3b45e', '#d6c46f', '#7f8f4a', '#977c50', '#7da04a']));
  }
  // rzeka
  const ribbon = (mat, pts, l, r, c) => { // l, r: przesunięcia w prawo od osi
    const n = pts.length, R = pts.map((p, i) => { const q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[1] - o[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; });
    for (let i = 1; i < n; i++) { const P = (k, o) => [pts[k][0] + R[k][0] * o, 0, pts[k][1] + R[k][1] * o]; b.world(mat, [P(i - 1, l), P(i - 1, r), P(i, r), P(i, l)], c); }
  };
  ribbon('patch', river.pts, -river.half - 9, river.half + 9, '#a9a27c');
  mats.water.userData.order = -7.5; ribbon('water', river.pts, -river.half, river.half, '#ffffff');

  for (const [cx, cz, a, c] of LAKES) { const el = (k) => Array.from({ length: 40 }, (_, i) => { const t = i / 40 * 6.283, w = 1 + .035 * Math.sin(t * 5) + .03 * Math.sin(t * 3 + 1); return [cx + Math.cos(t) * (a * w + k), cz + Math.sin(t) * (c * w + k)]; }); patchPoly(el(9), '#dccb95'); patchPoly(el(0), '#ffffff', 'water'); }
  // lotnisko: trawa, pas startowy, droga kołowania i lampy
  const rwl = []; { const { x0, x1, z, half: H } = RUNWAY, L = x1 - x0, rect = (a, c, d, e, col, m = 'mark') => patchPoly([[a, c], [d, c], [d, e], [a, e]], col, m, 8);
    rect(x0 - 28, z - 40, x1 + 22, z + 44, '#86a95a', 'patch'); rect(x0, z - H, x1, z + H, '#5b5e63', 'road'); rect(x0 + 60, z - 33, x1 - 90, z - 25, '#7d8186', 'road'); for (const x of [x0 + 64, -1640, -1430, x1 - 98]) rect(x, z - 27, x + 9, z - H + .1, '#7d8186', 'road');
    for (const x of [-1770, -1585, -1330]) rect(x, z - 46, x + 9, z - 32, '#7d8186', 'road');
    for (const s of [-1, 1]) rect(x0 + 4, z + s * (H - 1.2) - .3, x1 - 4, z + s * (H - 1.2) + .3, '#f1f1ec'); for (let x = x0 + 60; x < x1 - 70; x += 34) rect(x, z - .45, x + 20, z + .45, '#f1f1ec');
    for (const [x, d] of [[x0 + 8, 1], [x1 - 8, -1]]) for (let i = -4; i <= 4; i++) if (i) rect(Math.min(x, x + d * 26), z + i * 4 - 1.1, Math.max(x, x + d * 26), z + i * 4 + 1.1, '#f1f1ec'); rect(x0 + 62, z - 29.1, x1 - 92, z - 28.8, '#f2b61b');
    for (let x = x0; x <= x1; x += L / 26) for (const s of [-1, 1]) rwl.push([x, z + s * (H + 1.5), '#fff3cf']); for (let q = -H + 3; q < H; q += 5) rwl.push([x0 - 3, z + q, '#ff3b30'], [x1 + 3, z + q, '#3fe06a']); for (let x = x0 + 70; x < x1 - 95; x += 24) rwl.push([x, z - 34.5, '#4d8dff']);
    b.frame(-1700, z + 30, 0, 1); b.cyl(0, 0, .14, 0, 6, '#ddd', 6); b.tube([[0, 5.8, 0], [2.4, 5.6, .3], [4.6, 5, .6]], .55, '#e8622c', 8); }

  // --- ulice ---------------------------------------------------------------
  const sub = (e, s0, s1, step = 8) => { const o = [], n = Math.max(1, Math.ceil((s1 - s0) / step)); for (let i = 0; i <= n; i++) { const p = at(e, s0 + (s1 - s0) * i / n); o.push([p.x, p.z]); } return o; };
  const hull = (P) => { P = [...P].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), h = (A) => { const s = []; for (const p of A) { while (s.length > 1 && cr(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); } s.pop(); return s; }; return [...h(P), ...h([...P].reverse())]; };
  const ASPH = '#73767b', LINE = '#e9e9e4', CURB = '#b9b6ae';
  for (const n of Object.values(nodes)) {
    for (const [mat, ex, c] of [['walk', WALK, '#b5b1a8'], ['road', 0, ASPH]]) {
      const P = [];
      for (const A of n.arms) { const s = A.e.a === n.id ? A.trim + .3 : A.e.len - A.trim - .3, h = A.e.half + (A.e.walk ? ex : 0); for (const q of [-h, h]) { const p = off(A.e, s, q); P.push([p.x, p.z]); } }
      patchPoly(hull(P), c, mat, 8);
    }
  }
  const markQuad = (e, s, l, o, w, c = LINE) => ribbon('mark', sub(e, s, s + l), o - w / 2, o + w / 2, c);
  for (const e of edges) {
    const s0 = e.trimA, s1 = e.len - e.trimB, P = sub(e, s0, s1), H = e.half;
    if (e.walk) ribbon('walk', P, -H - WALK, H + WALK, e.fill === 'old' ? '#c2bbae' : '#b5b1a8');
    else ribbon('walk', P, -H - 1.1, H + 1.1, '#a39b80');
    ribbon('road', P, -H, H, e.walk ? ASPH : '#75777a');
    for (const s of [-1, 1]) { if (e.walk) ribbon('mark', P, s * H - .16, s * H + .16, CURB); else ribbon('mark', P, s * (H - .45) - .08, s * (H - .45) + .08, LINE); }
    if (e.main) { const N = sub(e, s0 + 2, s1 - 2); ribbon('mark', N, -.22, -.08, LINE); ribbon('mark', N, .08, .22, LINE); }
    for (let s = s0 + 12; s < s1 - 14; s += 11) { if (e.main) { markQuad(e, s, 4, 4.25, .14); markQuad(e, s, 4, -4.25, .14); } else markQuad(e, s, 4.5, 0, .14); }
    for (const c of e.crossings) for (let o = -H + .7; o < H - .4; o += 1.05) markQuad(e, c.s - 1.7, 3.4, o + .2, .52, '#f3f3ef');
    // linia zatrzymania
    for (const [nid, s, dir] of [[e.a, e.trimA + 6, -1], [e.b, e.len - e.trimB - 6, 1]]) if (nodes[nid].lights) ribbon('mark', sub(e, s - .22, s + .22), dir > 0 ? .3 : -H + .3, dir > 0 ? H - .3 : -.3, LINE);
    // latarnie
    if (e.fill !== 'trees') for (let s = s0 + 8, k = 0; s < s1 - 6; s += 27, k++) for (const sd of (e.main ? [-1, 1] : [k % 2 ? 1 : -1])) { const p = off(e, s, sd * (H + .7)); lamps.push([p.x, p.z, Math.atan2(sd * p.tz, -sd * p.tx)]); }
    // balustrady mostów
    if (e.fill === 'bridge') { for (const sd of [-1, 1]) { let prev = null; for (let s = s0; s <= s1; s += 6) { const p = off(e, s, sd * (H + WALK)); if (riverDist(p.x, p.z) < 12) { if (prev) { const L = Math.hypot(p.x - prev.x, p.z - prev.z); b.frame((p.x + prev.x) / 2, (p.z + prev.z) / 2, -p.tz, p.tx); b.box('flat', 0, 0, L, .18, .22, '#3f6b8c', { y: 1 }); b.box('flat', 0, 0, .18, 1.05, .22, '#3f6b8c'); if (e.main) { const q = Math.sin(Math.max(0, Math.min(1, (s - s0 - 20) / (s1 - s0 - 40))) * Math.PI) * 11; if (q > 1) { b.box('flat', 0, 0, .22, q, .22, '#4d7a9c', { y: 1 }); b.box('flat', 0, 0, L + .4, .7, .6, '#3f6b8c', { y: q }); } } } prev = p; } } } }
  }
  // tablice
  const boardAt = (e, s, dir, w, h, y, text, o, post = '#8b9094') => { const p = off(e, dir > 0 ? s : e.len - s, dir * (e.half + (e.walk ? 1.2 : 2) + w / 2 - .6)); boards.push({ x: p.x, z: p.z, yaw: Math.atan2(p.tx * dir, p.tz * dir), w, h, y, post, uv: signs.add(text, o) }); };
  for (const t of TOWNS) { const e = edgeById[t.e]; boardAt(e, t.t * e.len, t.dir, 4.4, 1.1, 2.4, t.name, { bg: '#0b7a3e', fg: '#fff', border: '#fff' }); }
  for (const t of GUIDES) { const e = edgeById[t.e]; boardAt(e, t.t * e.len, t.dir, 6.4, 1.6, 3.6, t.lines.join('/'), { bg: '#0b7a3e', fg: '#fff', lines: t.lines, border: '#fff' }); }

  // --- miejsca z listy -------------------------------------------------------
  const kit = {
    b, sign, pylon, solid, tree: (x, z, s) => { const [X, , Z] = b.P(x, 0, z); addTree(X, Z, s); }, person: (x, z) => { const [X, , Z] = b.P(x, 0, z); people.push([X, Z, rnd() * 6.3]); },
    park: (x0, x1, z, fill) => {
      for (let x = x0; x <= x1; x += 2.9) {
        b.flat('mark', x - 1.5, z - 2.5, x - 1.38, z + 2.5, '#ddd');
        if (Math.abs(x) < 4.5 || x > x1 - 1.6 || rnd() > fill) continue;
        const [X, , Z] = b.P(x, 0, z), a = Math.atan2(b.f.nx, b.f.nz) + (rnd() < .5 ? Math.PI : 0); parked.push([X, Z, a]); solid(x, z, 1.8, 4.3);
      }
    },
  };
  for (const l of lots) buildPlace(l, kit);
  for (const l of lots) if (l.charger) {
    const x = -l.w / 2 + (l.id === 'm1' || l.id === 'lidl' ? 11 : 13), sgn = l.id === 'ikea' ? 1 : -1; b.frame(l.fx, l.fz, l.nx, l.nz);
    const cx = l.fuel ? 25 : sgn * -x; b.flat('road', cx - 6, .2, cx + 6, 6.6, '#3c7a55');
    for (let i = -1; i < 2; i++) { b.box('flat', cx + i * 4, 7.4, .8, 2.1, .45, '#f7f7f7'); b.box('lit', cx + i * 4, 7.14, .3, 1.3, .08, '#d3222a', { y: .5 }); b.flat('mark', cx + i * 4 - 2, .4, cx + i * 4 - 1.86, 6.4, '#fff'); solid(cx + i * 4, 7.4, .8, .45); }
    sign(cx, 3.3, 7.6, 5.4, 1.35, 'Ładowanie', { bg: '#1c1f22', fg: '#fff' }); b.cyl(cx, 7.7, .08, 0, 3, '#777', 6);
    const [X, , Z] = b.P(cx, 0, 3); chargers.push({ x: X, z: Z, r: 8, name: l.name, poi: l.id });
    if (l.fuel) { const [x, , z] = b.P(1, 0, 15); pumps.push({ x, z, r: 17, name: l.name, poi: l.id }); }
  }
  // zaparkowane auta nie mogą stać na polu ładowania
  for (let i = parked.length - 1; i >= 0; i--) if (chargers.some((c) => Math.hypot(c.x - parked[i][0], c.z - parked[i][1]) < 8)) parked.splice(i, 1);

  // --- Rynek, Planty, Barbakan --------------------------------------------------
  b.frame(0, 0, 0, 1);
  patchPoly([[-84, -82], [84, -82], [92, 0], [84, 58], [0, 112], [-84, 58], [-92, 0]], '#7fa65a');
  patchPoly([[-66, -66], [66, -66], [66, 62], [-66, 62]], '#cfc6b3', 'paving', 8);
  for (const [x0, z0, x1, z1] of [[-6, -90, 6, -60], [-6, 56, 6, 122], [-112, -5, -60, 5], [60, -5, 112, 5]]) patchPoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], '#c9bfab', 'paving', 8);
  const tenement = (x, z, nx, nz, w, h, d, o = {}) => {
    b.frame(x, z, nx, nz); const c = pick(['#f0d9a8', '#e9c48f', '#f3e6cd', '#d9b59a', '#cfd6c4', '#e7cfc0', '#d8c9e0', '#c7d4dc', '#efe0b0', '#e2b9a6']);
    b.box('old', 0, d / 2, w, h, d, c, { top: null }); b.box('flat', 0, d / 2, w + .5, .5, d + .5, '#efe7d6', { y: h - .3 });
    const rc = pick(['#8f4632', '#7a3b2c', '#5e5a57', '#9c5138', '#6f7f78']); if (rnd() < .5) b.gable(0, d / 2, w, 3.5 + rnd() * 2, d, h + .2, rc, c, .2); else b.hip(0, d / 2, w, 4, d, h + .2, rc, w * .28);
    b.box('flat', 0, -.12, w - .4, 3.1, .3, pick(['#4c3a2f', '#2f4a43', '#6b2f2b', '#3a4657', '#7a5a35', '#d7cbb4'])); const n = Math.round(w / 3.5); for (let i = 0; i < n; i++) b.box('lit', (i + .5) * w / n - w / 2, -.3, w / n - 1, 2.2, .12, '#a9bcc4', { y: .4 });
    if (rnd() < .5) b.poly('flat', [[w * .4, 2.7, -1.8], [-w * .1, 2.7, -1.8], [-w * .1, 3.4, -.2], [w * .4, 3.4, -.2]], pick(['#b3202c', '#1f6b4a', '#e0a63c', '#28518a']));
    if (rnd() < (o.shop ?? .4)) sign(-w * .1, 3.75, -.32, Math.min(6.4, w * .6), 1, pick(['Cukiernia', 'Księgarnia', 'Obwarzanki', 'Fryzjer', 'Kwiaty', 'Kawiarnia', 'Antykwariat', 'Pierogarnia', 'Optyk', 'Szewc', 'Zegarmistrz', 'Bar mleczny']), pick([{ bg: '#3b2a22', fg: '#f3dfb4' }, { bg: '#f3ead6', fg: '#3b2a22' }, { bg: '#20473d', fg: '#fff' }]));
    if (rnd() < .5) b.box('flat', w * .3, d / 2, 1.2, 3, 1.2, '#8d5a48', { y: h + 2 });
    solid(0, d / 2, w, d);
  };
  for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) for (const c of [-37.5, -22.5, 22.5, 37.5]) { const r = 50; if (nx === 1 && c < 0) continue; if (nx === 0 && nz === -1 && c > 30) continue; tenement(nx * r + nz * c, nz * r - nx * c * 1, nx, nz, 15, 12 + rnd() * 5 | 0, 11, { shop: .9 }); }
  // Sukiennice
  b.frame(-6, 0, 1, 0); b.box('stone', 0, 0, 56, 7, 13, '#f1dfb2', { top: null }); b.gable(0, 0, 56, 5, 12, 8, '#a2543a', '#f1dfb2', 0); for (const s of [-1, 1]) { b.box('flat', 0, s * 7.6, 57, 4.4, 3, '#ecd6a4'); for (let i = -9; i <= 9; i++) b.box('flat', i * 3, s * 9.15, 1.7, 3.2, .1, '#5b4a3a'); for (let i = -18; i <= 18; i++) b.box('flat', i * 1.52, s * 6.3, .8, 1.5 + (i % 2 ? .6 : 0), .5, '#f7ebc9', { y: 7 }); } b.box('stone', 0, 0, 9, 11, 19, '#f1dfb2', { top: null }); b.gable(0, 0, 9, 4, 19, 11, '#a2543a', '#f1dfb2', .2, true); solid(0, 0, 57, 19);
  // Kościół Mariacki
  b.frame(42, -30, 1, 0); const brick = '#b0644a'; b.box('stone', 0, 18, 15, 17, 30, brick, { top: null }); b.gable(0, 18, 15, 9, 30, 17, '#5f7f73', brick, .4, true);
  for (const [x, h, big] of [[6, 38, 1], [-6, 31, 0]]) { b.box('stone', x, 0, 7.5, h, 7.5, brick, { top: null }); for (const y of [12, 19, 26]) if (y < h - 3) b.box('flat', x, 0, 2, 4, 7.7, '#4b2f27', { y }); if (big) { b.lathe('flat', x, 0, [[4.4, h], [4.2, h + 4], [2.6, h + 7], [.8, h + 13], [.2, h + 24]], '#3c4a48', 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.lathe('flat', x + Math.cos(a) * 3.9, Math.sin(a) * 3.9, [[.6, h], [.6, h + 4], [0, h + 9]], '#3c4a48', 5); } b.lathe('lit', x, 0, [[1.9, h + 8.6], [2.2, h + 9.4], [1.5, h + 10.2]], '#e2b33c', 10); } else b.lathe('flat', x, 0, [[4.4, h], [4.6, h + 1], [3.4, h + 4.5], [1.2, h + 6], [1.2, h + 8], [0, h + 10]], '#4d6f60', 8); }
  solid(0, 14, 20, 38);
  // Wieża Ratuszowa, Adaś, Barbakan
  b.frame(-32, 16, 0, 1); b.box('stone', 0, 0, 8, 26, 8, '#c79a74', { top: null }); b.lathe('flat', 0, 0, [[5, 26], [5, 28], [3.4, 31], [1.6, 32.5], [1.6, 35], [.2, 41]], '#4d6f60', 8); b.box('glow', 0, 0, 3.4, 3.4, 8.2, '#fff6df', { y: 19 }); solid(0, 0, 8, 8);
  b.frame(24, 6, 0, 1); b.box('stone', 0, 0, 5, 1.2, 5, '#cfc3aa'); b.box('stone', 0, 0, 2.6, 4.6, 2.6, '#d9cdb4'); b.cyl(0, 0, .6, 4.6, 7.4, '#4c6358'); b.dome(0, 0, .45, 7.3, '#4c6358'); solid(0, 0, 5, 5);
  b.frame(27, -74, 0, 1); b.lathe('stone', 0, 0, [[8, 0], [8, 7], [8.8, 7.4], [8.8, 9.4]], '#b87554', 20); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.lathe('flat', Math.cos(a) * 8, Math.sin(a) * 8, [[1.1, 6], [1.1, 11], [0, 15]], i % 2 ? '#8f4632' : '#b87554', 8); } b.lathe('roof', 0, 0, [[8.6, 9.2], [0, 13]], '#8f4632', 20); solid(0, 0, 15, 15);
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, q = 70 + rnd() * 9, x = Math.cos(a) * q * 1.05, z = Math.sin(a) * q - 4; if (Math.abs(x) < 9 || Math.abs(z) < 8 || Math.hypot(x - 27, z + 74) < 12 || onRoad(x, z, 5) || Math.max(Math.abs(x), Math.abs(z)) < 64) continue; addTree(x, z, 1.15); }
  for (let i = 0; i < 26; i++) people.push([-44 + rnd() * 88, (rnd() < .5 ? -1 : 1) * (12 + rnd() * 28), rnd() * 6.3]);

  // --- Wawel, Smok, Kopiec, Błonia ---------------------------------------------
  b.frame(-115, 186, 0, -1); b.lathe('stone', 0, 0, [[43, 0], [38, 6], [38, 8]], '#b9a487', 26); b.lathe('flat', 0, 0, [[38, 8], [0, 8.05]], '#8aa861', 26); col.add({ x: -115, z: 186, r: 43 });
  { const B = (m, x, z, w, h, d, c, y = 8, t = null) => b.box(m, x, z, w, h, d, c, { y, top: t });
    for (const [x, z, w, d] of [[14, -15, 36, 9], [14, 15, 36, 9], [28, 0, 9, 38], [-2, 0, 8, 30]]) { B('old', x, z, w, 12, d, '#f2dfb6'); b.hip(x, z, w + 1, 4.5, d + 1, 20, '#a2543a', Math.max(0, (w - d) / 2.4)); }
    B('stone', -20, 2, 13, 14, 26, '#e6d6b3'); b.gable(-20, 2, 13, 7, 26, 22, '#5d7d70', '#e6d6b3', .3, true);
    for (const [x, z, h, c, w] of [[-27, -12, 30, '#4d7a68', 7], [-13, -12, 24, '#4d7a68', 6], [-28, 14, 22, '#4d7a68', 6]]) { B('stone', x, z, w, h, w, '#cdb48d'); b.lathe('flat', x, z, [[w * .62, 8 + h], [w * .55, 10 + h], [w * .22, 13 + h], [w * .22, 15 + h], [.1, 21 + h]], c, 8); }
    b.lathe('flat', -11, 5, [[4, 14], [4, 21]], '#e6d6b3', 14); b.dome(-11, 5, 4.1, 21, '#e3b43a', 'lit', 1.1); b.cyl(-11, 5, .4, 25, 28, '#e3b43a');
    for (const [x, z] of [[33, 24], [-6, 32], [-33, 20], [35, -22]]) { b.lathe('stone', x, z, [[4, 4], [4, 18], [4.6, 18.4]], '#b0644a', 12); b.lathe('roof', x, z, [[5, 18.2], [0, 25]], '#a2543a', 12); } }
  b.frame(-168, 252, 0, -1); b.lathe('stone', 0, 0, [[3, 0], [2.4, 1.6], [0, 1.7]], '#a89a83', 9); // Smok Wawelski
  b.tube([[1.5, 1.6, .5], [1.2, 3, .3], [0, 4.4, 0], [-.4, 6, .2], [-1.6, 6.9, .1]], .62, '#4f7d4a', 8); b.box('flat', -2.4, .1, 1.7, .7, .8, '#5b8d54', { y: 6.6 }); b.tube([[1.4, 1.8, .4], [2.6, 1.6, 1.2], [3.2, 2.2, 2]], .3, '#4f7d4a', 6); for (const s of [-1, 1]) for (const f of [0, 1]) { const w = [[.3, 4.6, s * .4], [2.2, 6.2, s * 2.4], [1.9, 4, s * 1.6]]; b.poly('flat', f ? w : [...w].reverse(), '#8a4b36'); } solid(0, 0, 5, 5);
  const dragon = b.P(-3.4, 6.9, .1);
  b.frame(-690, 130, 0, 1); b.lathe('flat', 0, 0, [[34, 0], [27, 7], [20, 15], [13, 23], [6, 29.5], [3, 30.5], [0, 30.6]], '#6d9a4c', 28); b.tube(Array.from({ length: 60 }, (_, i) => { const t = i / 59, r = 33 * (1 - t) + 4 * t; return [Math.cos(t * 15) * r, 1 + t * 28.5, Math.sin(t * 15) * r]; }), .7, '#d8c79a', 5); b.cyl(0, 0, .12, 30, 38, '#eee', 6); b.box('flat', 1.6, 0, 3, .9, .06, '#fff', { y: 37 }); b.box('flat', 1.6, 0, 3, .9, .06, '#dc143c', { y: 36.1 }); b.lathe('stone', 0, 0, [[42, 0], [42, 4], [40, 4], [40, 0]], '#b0644a', 24); col.add({ x: -690, z: 130, r: 42 });
  patchPoly([[-340, -68], [-468, -100], [-570, -70], [-618, -20], [-570, 62], [-468, 98], [-330, 100]], '#8fbb5b'); ribbon('mark', [[-350, -30], [-450, -10], [-560, 0]], -1.6, 1.6, '#cbbf9c'); ribbon('mark', [[-450, 88], [-450, -10], [-455, -92]], -1.4, 1.4, '#cbbf9c');

  // --- zabudowa wzdłuż ulic ---------------------------------------------------
  const tryPlace = (e, s, sd, setback, w, d) => { const p = off(e, s, sd * (e.half + Math.max(1.4, e.walk) + setback)), nx = -p.tz * sd, nz = p.tx * sd, o = { x: p.x + nx * d / 2, z: p.z + nz * d / 2, nx, nz, hw: w / 2, hd: d / 2 };
    if (riverDist(o.x, o.z) < 12 + d / 2 || !obbRoadClear(o, 3.4) || placed.some((q) => Math.abs(q.x - o.x) < 130 && Math.abs(q.z - o.z) < 130 && obbOverlap(o, q)) || reserved.some((q) => obbOverlap(o, q))) return null; placed.push(o); b.frame(p.x, p.z, nx, nz); return p; };
  const S = {
    old: { set: () => .3, gap: () => (rnd() < .12 ? 5 : .05), dim: () => [pick([12, 15, 15, 18, 21]), 12], make(w, d) { const f = { ...b.f }; tenement(f.x, f.z, f.nx, f.nz, w, pick([12, 12, 15, 15, 18]), d); } },
    blok: { set: () => 7 + rnd() * 7, gap: () => 12 + rnd() * 16, dim: () => [pick([27, 36, 48, 60]), 12], make(w, d) {
      const h = w < 30 ? pick([33, 30, 36]) : pick([15, 15, 30, 33]), c = pick(['#f1e3c8', '#d5e3ea', '#f0d3bd', '#dfe7cf', '#e9e6e0', '#efe0a8']); b.box('blok', 0, 6, w, h, d, c); b.box('flat', 0, 6, w + .3, .5, d + .3, '#d9d6cf', { y: h - .2 }); b.box('flat', w * .25, 6, 5, 2.4, 5, '#c9c5bc', { y: h }); solid(0, 6, w, d);
      for (let x = -w / 2 + 6; x < w / 2; x += 12) { b.box('flat', x, -.8, 3.6, .3, 1.8, '#77736d', { y: 2.8 }); b.box('flat', x, -.1, 2, 2.6, .3, '#3d4a50'); } for (let i = 0; i < w / 14; i++) if (rnd() < .7) kit.tree(-w / 2 + 5 + i * 14 + rnd() * 5, -4, .8); } },
    office: { set: () => 5, gap: () => 9 + rnd() * 10, dim: () => [pick([24, 30, 36, 42]), pick([18, 21, 24])], make(w, d) { const h = pick([18, 24, 30, 42]), m = pick(['office', 'glass']); b.box(m, 0, d / 2, w, h, d, pick(['#f2f5f7', '#d9ecf5', '#e9dfd0', '#cfdce4'])); b.box('flat', 0, d / 2, w * .5, 2.6, d * .5, '#8a9094', { y: h }); solid(0, d / 2, w, d); b.flat('paving', -w / 2, -5, w / 2, 0, '#c3c0b9'); for (let x = -w / 2 + 4; x < w / 2; x += 8) kit.tree(x, -3.4, .55); } },
    house: { set: () => 5 + rnd() * 4, gap: () => 7 + rnd() * 13, dim: () => [pick([9, 12, 12]), 9], make(w, d) {
      const h = pick([3, 3, 6]), c = pick(['#f3e3c3', '#fff', '#e8cfae', '#dfe6df', '#f1d9a3', '#d9c7b8', '#e9e9e4']), r = pick(['#9c3f2a', '#4a4f55', '#7c3424', '#3f4a52', '#8a4f36']), z = rnd() < .4;
      b.box('house', 0, d / 2, w, h, d, c, { top: null }); b.gable(0, d / 2, w, 4.4, d, h, r, c, .6, z); if (!z) b.box('flat', w * .28, d * .62, .9, 2.4, .9, '#a5563f', { y: h + 2.2 }); b.box('flat', 0, -.05, 1.5, 2.2, .3, pick(['#6b4a33', '#3e4a3c', '#7a2f28'])); solid(0, d / 2, w, d);
      b.flat('paving', w / 2 + .6, -8, w / 2 + 3.4, d, '#aaa59b'); if (rnd() < .5) { b.box('flat', w / 2 + 2, d - 1, 3.4, 2.7, 6, c, { topCol: r }); solid(w / 2 + 2, d - 1, 3.4, 6); } b.box('flat', -1.2, -4.6, w, .9, .2, pick(['#d8d5cc', '#8c6b4a', '#5f7d4c'])); if (rnd() < .8) kit.tree(-w / 2 - 2.4, d * rnd() + 1, .75); if (rnd() < .5) kit.tree(2, d + 6, .9); } },
  };
  for (const e of edges) for (const sd of [-1, 1]) {
    const st = S[e.fill]; if (!st || (e.inner && sd > 0)) continue;
    let s = e.trimA + (e.fill === 'old' ? 3 : 8); const end = e.len - e.trimB - 3;
    while (s < end) { const [w, d] = st.dim(); if (s + w > end) { if (e.fill !== 'old' || end - s < 12) break; } const W = Math.min(w, Math.max(12, Math.floor((end - s) / 3) * 3)); if (tryPlace(e, s + W / 2, sd, st.set(), W, d)) { st.make(W, d); s += W + st.gap(); } else s += 4; }
  }
  // drugi rząd kamienic i bloków w mieście
  for (const e of edges) if (['old', 'blok'].includes(e.fill)) for (const sd of [-1, 1]) { if (e.inner && sd > 0) continue; for (let s = e.trimA + 14; s < e.len - e.trimB - 14; s += e.fill === 'old' ? 17 : 34) if (tryPlace(e, s, sd, e.fill === 'old' ? 22 : 42, e.fill === 'old' ? 15 : 30, 12)) S[e.fill].make(e.fill === 'old' ? 15 : 30, 12); }

  // --- przystanki MPK -----------------------------------------------------------
  const stops = [];
  for (const e of edges) {
    if (!e.walk || e.fill === 'bridge' || e.len < 130 || (e.i % 2 && e.fill !== 'old' && e.len < 230)) continue;
    for (const dir of [1, -1]) {
      const s = e.trimA + (e.len - e.trimA - e.trimB) * (dir > 0 ? .74 : .26); if (e.crossings.some((c) => Math.abs(c.s - s) < 13)) continue;
      const p = off(e, s, dir * (e.half + 1.9)), nx = -p.tz * dir, nz = p.tx * dir; b.frame(p.x, p.z, nx, nz);
      b.box('flat', 0, .9, 5, .14, 1.7, '#2b3a47', { y: 2.35 }); b.box('glass', 0, 1.6, 5, 2, .08, '#dff0f7', { y: .3 }); for (const x of [-2.4, 2.4]) b.box('flat', x, 1.6, .1, 2.4, .1, '#2b3a47'); b.box('flat', 0, 1.2, 3, .1, .45, '#8c6b4a', { y: .5 });
      { const [X, , Z] = b.P(3.6, 0, -.9); posts.push({ kind: 'mpk', x: X, z: Z, yaw: Math.atan2(p.tx * dir, p.tz * dir) }); }
      col.add({ x: p.x + nx * 1.6, z: p.z + nz * 1.6, nx, nz, hw: 2.5, hd: .15 }); ribbon('mark', sub(e, s - 7, s + 7), dir * (e.half - .55) - .1, dir * (e.half - .55) + .1, '#f0c419');
      people.push([p.x + nx * .6 + p.tx, p.z + nz * .6 + p.tz, Math.atan2(-nx, -nz)]); if (rnd() < .5) people.push([p.x + nx * .5 - p.tx * 1.4, p.z + nz * .5 - p.tz * 1.4, Math.atan2(-nx, -nz) + .5]);
      stops.push({ e, dir, s: dir > 0 ? s : e.len - s, x: p.x, z: p.z });
    }
  }

  // --- znaki drogowe ------------------------------------------------------------
  for (const e of edges) for (const dir of [1, -1]) {
    const put = (kind, s) => { const p = off(e, dir > 0 ? s : e.len - s, dir * (e.half + (e.walk ? .95 : 1.5))); if (lamps.some((l) => Math.hypot(l[0] - p.x, l[1] - p.z) < 1.4) || posts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 3)) return; posts.push({ kind, x: p.x, z: p.z, yaw: Math.atan2(p.tx * dir, p.tz * dir) }); };
    const t0 = dir > 0 ? e.trimA : e.trimB; if (e.len > 110) put(String(e.limit), t0 + 15); if (e.len > 420) put(String(e.limit), e.len * .55);
    for (const c of e.crossings) if (!c.node || !c.node.lights) { const s = (dir > 0 ? c.s : e.len - c.s) - 2.8; if (s > t0 + 2) put('cross', s); }
  }

  // --- drzewa -----------------------------------------------------------------
  const free = (x, z, m) => { const n = nearest(x, z); return (!n || n.edgeDist > m) && riverDist(x, z) > 6 && !placed.some((q) => { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > 90 || Math.abs(dz) > 90) return false; return Math.abs(dx * q.nz - dz * q.nx) < q.hw + 1.5 && Math.abs(dx * q.nx + dz * q.nz) < q.hd + 1.5; }) && !reserved.some((q) => Math.abs(x - q.x) < q.hw && Math.abs(z - q.z) < q.hd); };
  for (const e of edges) if (['trees', 'park'].includes(e.fill)) for (let s = e.trimA; s < e.len - e.trimB; s += e.fill === 'park' ? 11 : 8) for (const sd of [-1, 1]) { const p = off(e, s + rnd() * 4, sd * (e.half + (e.fill === 'park' ? 4.6 : 6 + rnd() * 30))); if (rnd() < (e.fill === 'park' ? .9 : .5) && (e.fill === 'park' ? !onRoad(p.x, p.z, 4) && !placed.some((q) => obbOverlap(q, { x: p.x, z: p.z, nx: 0, nz: 1, hw: 1, hd: 1 })) : free(p.x, p.z, 4.5))) addTree(p.x, p.z, 1 + rnd() * .5, e.fill === 'trees' && rnd() < .35); }
  // Las Zabierzowski, skałki i kępy drzew
  for (const [x, z, r, n, pine] of [[-1540, -760, 90, 130, .6], [-1860, -620, 42, 40, .4], [-2070, -650, 62, 80, .5], [-2060, -430, 70, 90, .6], [-1180, -440, 60, 60, .3], [-980, -400, 45, 40, .2], [-2330, -690, 45, 40, .3], [-2320, -880, 90, 90, .6], [-1200, -200, 110, 110, .5], [-760, 20, 60, 60, .2], [-1000, -80, 110, 100, .4], [-1700, -250, 90, 80, .5], [-900, -640, 80, 60, .3], [300, 570, 110, 80, .2], [-650, 480, 120, 90, .3], [900, 200, 90, 50, .2], [620, -30, 60, 36, .1], [200, 20, 20, 8, 0], [-2650, -820, 80, 70, .6], [-2560, -480, 80, 70, .6], [60, -900, 90, 80, .3], [420, -960, 100, 90, .4], [760, -1230, 90, 80, .5], [1050, -880, 110, 100, .4], [1300, -330, 90, 80, .3], [1560, -420, 70, 60, .3], [1250, 60, 90, 80, .3], [-420, 900, 110, 110, .6], [80, 900, 50, 50, .4], [330, 1100, 100, 100, .5], [-260, 1180, 100, 90, .5], [500, 760, 100, 70, .3]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (free(X, Z, 4)) addTree(X, Z, 1 + rnd() * .7, rnd() < pine); }
  for (const [x, z] of [[-1560, -655], [-1590, -668], [-1870, -640], [-2060, -690], [-2090, -480], [-2130, -735]]) for (let i = 0; i < 4; i++) { const X = x + rnd() * 16, Z = z + rnd() * 12, r = 3 + rnd() * 4; if (!free(X, Z, r + 2)) continue; b.geo('flat', new THREE.DodecahedronGeometry(r, 0).scale(1, 1.5 + rnd(), 1).rotateY(rnd() * 6).translate(X, r * .7, Z), '#e2dccb'); col.add({ x: X, z: Z, r: r * .9 }); }
  // wzgórza na horyzoncie
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 170 + rnd() * 180, c = Math.cos(a), s = Math.sin(a), q = Math.min((BOUNDS.x1 - MX + 15 + r) / Math.max(.001, Math.abs(c)), (BOUNDS.z1 - MZ + 15 + r) / Math.max(.001, Math.abs(s))), x = MX + c * q, z = MZ + s * q; b.frame(x, z, 0, 1); b.lathe('hill', 0, 0, [[r, -2], [r * .75, r * .1], [r * .42, r * .19], [0, r * .23]], pick(['#5d7f4a', '#557a4c', '#688a50', '#4e7248']), 14); }

  mats.hill = new THREE.MeshLambertMaterial({ vertexColors: true }); mats.hill.userData = { noShadow: 1 };
  mats.sign = signs.material();
  const env = scene.environment;
  Object.assign(mats, { water: new THREE.MeshStandardMaterial({ color: '#3f6f86', roughness: .12, metalness: .3, envMap: env, depthWrite: false, name: 'water' }) }); mats.water.userData = { ground: 1, order: -7.5 };
  const oldGlass = mats.glass; mats.glass = new THREE.MeshStandardMaterial({ vertexColors: true, map: oldGlass.map, emissiveMap: oldGlass.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: .18, metalness: .45, envMap: env, envMapIntensity: .9 });
  b.build(scene);

  // --- instancje ---------------------------------------------------------------
  const inst = (geo, mat, list, fn, o = {}) => { const refs = new Map(); // dzieli na kafelki, by działało odrzucanie niewidocznych
    const cells = new Map(); for (const it of list) { const k = Math.floor(it[0] / 330) + '|' + Math.floor(it[1] / 330); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); }
    const D = new THREE.Object3D(), c = new THREE.Color();
    for (const L of cells.values()) { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((it, i) => { D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.position.set(it[0], 0, it[1]); const q = fn(it, D); D.updateMatrix(); m.setMatrixAt(i, D.matrix); refs.set(it, { mesh: m, i }); if (q) m.setColorAt(i, c.set(q)); }); m.castShadow = o.shadow !== false; m.receiveShadow = !!o.recv; m.renderOrder = o.order || 0; m.computeBoundingSphere(); scene.add(m); }
    return refs;
  };
  const VC = new THREE.MeshLambertMaterial({ vertexColors: true });
  const blob = (r, y, s, x = 0, z = 0) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .13 * Math.sin(p.getX(i) * 5 + p.getY(i) * 7 + p.getZ(i) * 3); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * s + y, p.getZ(i) * k + z); } g.computeVertexNormals(); return g; };
  const treeG = merge([[new THREE.CylinderGeometry(.16, .28, 2.8, 6).translate(0, 1.4, 0), '#6b4e35'], [blob(1.9, 4.3, 1.05), '#fff'], [blob(1.25, 3.5, .9, 1.1, .5), '#e6e6e6'], [blob(1.2, 5.5, .9, -.5, -.4), '#ffffff']]);
  const pineG = merge([[new THREE.CylinderGeometry(.14, .24, 1.6, 6).translate(0, .8, 0), '#5a4330'], ...[[2, 3.2, 2.6], [1.55, 2.8, 4.4], [1.05, 2.4, 6.1]].map(([r, h, y]) => [new THREE.ConeGeometry(r, h, 8).translate(0, y, 0), '#ffffff'])]);
  inst(treeG, VC, trees, (t, D) => { D.scale.setScalar(t[2]); D.rotation.y = t[3] * 6.3; return ['#6f9c46', '#5f8f42', '#80a84c', '#578444', '#93ad4a'][t[3] * 5 | 0]; });
  inst(pineG, VC, pines, (t, D) => { D.scale.setScalar(t[2] * 1.05); D.rotation.y = t[3] * 6.3; return ['#3d6b43', '#35603d', '#46754a'][t[3] * 3 | 0]; });
  const lampG = merge([[new THREE.CylinderGeometry(.07, .11, 7, 6).translate(0, 3.5, 0), '#8a9298'], [new THREE.BoxGeometry(.09, .09, 2.2).translate(0, 7, 1), '#8a9298'], [new THREE.BoxGeometry(.3, .12, .8).translate(0, 7, 2.2), '#8a9298']]);
  const lampRef = inst(lampG, VC, lamps, (l, D) => { D.rotation.y = l[2]; }, { shadow: false });
  const bulb = new THREE.MeshBasicMaterial({ color: '#d8d8d0' }); const bulbRef = inst(new THREE.BoxGeometry(.24, .05, .7).translate(0, 6.92, 2.2), bulb, lamps, (l, D) => { D.rotation.y = l[2]; }, { shadow: false });
  const pc = document.createElement('canvas'); pc.width = pc.height = 128; { const g = pc.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,214,150,1)'); a.addColorStop(.45, 'rgba(255,200,130,.42)'); a.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }
  const pool = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const poolRef = inst(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2).translate(0, .02, 2.6), pool, lamps, (l, D) => { D.rotation.y = l[2]; }, { shadow: false, order: 2 });
  const carM = carMaterial();
  for (const [i, t] of ['hatch', 'sedan', 'suv'].entries()) { const L = parked.filter((_, k) => k % 3 === i); if (L.length) inst(TYPES[t].geo(), carM, L, (p, D) => { D.rotation.y = p[2]; return pick(CAR_COLORS); }); }

  for (const l of lamps) props.add({ kind: 'lamp', x: l[0], z: l[1], yaw: l[2], parts: [lampRef.get(l), bulbRef.get(l)], hide: [poolRef.get(l)] });
  // znaki: wspólny słupek i osobna tarcza dla każdego rodzaju
  const postG = merge([[new THREE.CylinderGeometry(.045, .045, 2.9, 6).translate(0, 1.45, 0), '#a7adb1']]), kinds = [...new Set(posts.map((p) => p.kind))], backs = new THREE.MeshLambertMaterial({ color: '#9aa0a4' });
  for (const kind of kinds) {
    const L = posts.filter((p) => p.kind === kind), round = !['mpk', 'cross'].includes(kind), face = (round ? new THREE.CircleGeometry(.42, 24) : new THREE.PlaneGeometry(.78, .78)).rotateY(Math.PI).translate(0, 2.55, -.06), ms = [[postG, VC], [face, new THREE.MeshLambertMaterial({ map: signFace(kind, font) })], [(round ? new THREE.CircleGeometry(.42, 24) : new THREE.PlaneGeometry(.78, .78)).translate(0, 2.55, -.05), kind === 'mpk' ? new THREE.MeshLambertMaterial({ map: signFace(kind, font) }) : backs]].map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, L.length); x.frustumCulled = false; scene.add(x); return x; }); ms[0].castShadow = true;
    L.forEach((p, i) => props.pose(props.add({ kind, x: p.x, z: p.z, yaw: p.yaw, parts: ms.map((mesh) => ({ mesh, i })) }), 0));
  }
  for (const q of boards) {
    const g = new THREE.Group(), f = new THREE.PlaneGeometry(q.w, q.h).rotateY(Math.PI).translate(0, q.y, 0), uv = f.attributes.uv; [q.uv[3], q.uv[2], q.uv[0], q.uv[1]].forEach(([u, v], i) => uv.setXY(i, u, v)); f.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
    g.add(new THREE.Mesh(f, mats.sign), new THREE.Mesh(merge([[new THREE.BoxGeometry(q.w, q.h, .08).translate(0, q.y, .1), '#a9adb0'], ...[-1, 1].map((s) => [new THREE.CylinderGeometry(.07, .07, q.y, 6).translate(s * q.w * .35, q.y / 2, .2), q.post])]), VC)); g.children[1].castShadow = true; g.matrixAutoUpdate = false; scene.add(g);
    props.pose(props.add({ kind: 'board', x: q.x, z: q.z, yaw: q.yaw, w: q.w * .42, parts: [{ obj: g }] }), 0);
  }

  // --- sygnalizacja ------------------------------------------------------------
  const sig = [], poleG = merge([[new THREE.CylinderGeometry(.09, .11, 5.6, 6).translate(0, 2.8, 0), '#3d4347'], [new THREE.BoxGeometry(4.6, .11, .11).translate(2.2, 5.5, 0), '#3d4347'], [new THREE.BoxGeometry(.52, 1.5, .3).translate(4.2, 5.4, 0), '#17191b'], [new THREE.BoxGeometry(.44, 1.25, .28).translate(0, 2.9, 0), '#17191b']]);
  for (const n of Object.values(nodes)) if (n.lights) for (const A of n.arms) { const e = A.e, atB = e.b === n.id, s = atB ? e.len - e.trimB - 5 : e.trimA + 5, dir = atB ? 1 : -1, p = off(e, s, dir * (e.half + .7)); col.add({ x: p.x, z: p.z, r: .16 }); sig.push({ n, A, x: p.x, z: p.z, yaw: Math.atan2(p.tx * dir, p.tz * dir), w: e.main ? 1.35 : 1 }); }
  const poles = new THREE.InstancedMesh(poleG, VC, sig.length), bulbs = new THREE.InstancedMesh(new THREE.CircleGeometry(.17, 12).rotateY(Math.PI), new THREE.MeshBasicMaterial({ toneMapped: false }), sig.length * 6), D = new THREE.Object3D(), T = new THREE.Vector3(), OFFC = new THREE.Color('#23282a');
  sig.forEach((s, i) => { D.position.set(s.x, 0, s.z); D.rotation.set(0, s.yaw, 0); D.scale.set(s.w, 1, 1); D.updateMatrix(); poles.setMatrixAt(i, D.matrix); D.scale.setScalar(1);
    [[4.2 * s.w, 5.4, .43, 1.15], [0, 2.9, .36, 1]].forEach(([x, y, g, sc], q) => { for (let j = 0; j < 3; j++) { T.set(x, y + (1 - j) * g, -.17).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw); D.position.set(s.x + T.x, T.y, s.z + T.z); D.scale.setScalar(sc); D.updateMatrix(); bulbs.setMatrixAt(i * 6 + q * 3 + j, D.matrix); bulbs.setColorAt(i * 6 + q * 3 + j, OFFC); D.scale.setScalar(1); } }); });
  poles.frustumCulled = bulbs.frustumCulled = false; poles.castShadow = true; scene.add(poles, bulbs);
  const CC = [['#ff2a1f', 0], ['#ffb300', 1], ['#28e06a', 2]].map(([c]) => new THREE.Color(c)); let lastKey = '';
  function updateSignals(phase) { // phase(n, A) -> 'red' | 'yellow' | 'green' | 'redyellow'
    const st = sig.map((s) => phase(s.n, s.A)), key = st.join(); if (key === lastKey) return; lastKey = key;
    st.forEach((v, i) => { for (const q of [0, 3]) for (let j = 0; j < 3; j++) bulbs.setColorAt(i * 6 + q + j, (j === 0 && v[0] === 'r') || (j === 1 && v.includes('yellow')) || (j === 2 && v === 'green') ? CC[j] : OFFC); }); bulbs.instanceColor.needsUpdate = true;
  }
  const lit = ['old', 'blok', 'house', 'office', 'glass'].map((k) => mats[k]);
  // światła pasa i samolot, który na zmianę ląduje i startuje
  const rl = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), rwl.length); rwl.forEach(([x, z, c], i) => { D.position.set(x, .3, z); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); rl.setMatrixAt(i, D.matrix); rl.setColorAt(i, new THREE.Color(c)); }); rl.computeBoundingSphere(); scene.add(rl);
  const wing = (s) => { const g = new THREE.BufferGeometry(), v = [[-3, -.2, 0], [3.4, -.2, 0], [-3.4, .8, s * 17], [-6, .8, s * 17]], t = [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((i) => v[i]), 3)); g.computeVertexNormals(); return g; };
  const jet = new THREE.Mesh(merge([[new THREE.CapsuleGeometry(1.75, 27, 5, 14).rotateZ(Math.PI / 2), '#f5f6f7'], [new THREE.BoxGeometry(2.2, .7, 2.2).translate(14.2, .9, 0), '#1a232b'], [wing(1), '#dfe3e6'], [wing(-1), '#dfe3e6'], [new THREE.CylinderGeometry(2.6, 5, 6.4, 4, 1).rotateY(Math.PI / 4).scale(.75, 1, .05).translate(-14.4, 4.4, 0), '#c8102e'], [new THREE.BoxGeometry(2.6, .2, 11).translate(-14.4, 1, 0), '#dfe3e6'], ...[-1, 1].flatMap((s) => [[new THREE.CylinderGeometry(1, .8, 3.6, 12).rotateZ(Math.PI / 2).translate(1.6, -1.5, s * 6), '#c8102e'], [new THREE.CylinderGeometry(.5, .5, .5, 10).rotateX(Math.PI / 2).translate(-1, -2.7, s * 2.4), '#17191b']]), [new THREE.CylinderGeometry(.5, .5, .5, 10).rotateX(Math.PI / 2).translate(11, -2.7, 0), '#17191b'], ...Array.from({ length: 18 }, (_, i) => [new THREE.BoxGeometry(.5, .5, 3.56).translate(-10 + i * 1.2, .5, 0), '#33424d'])]), VC); jet.castShadow = true; scene.add(jet);
  let jt = 20; function updateJet(dt) { // 0..26 lądowanie, 26..34 postój na końcu pasa, 34..60 start, potem przerwa
    jt = (jt + dt) % 78; const { x0, x1, z } = RUNWAY, G0 = 3.2, E = (x) => Math.max(0, Math.min(1, x)); let x, y, p = 0;
    if (jt < 26) { const u = jt / 26; x = x1 + 760 - (1 - (1 - u) ** 1.9) * (x1 + 760 - x0 - 50); const d = Math.max(0, x - (x1 - 90)); y = G0 + d * .11; p = d > 0 ? .05 : 0; } else if (jt < 34) { x = x0 + 50; y = G0; } else { const u = (jt - 34) / 26; x = x0 + 50 + u ** 1.9 * 1650; const d = Math.max(0, x - (x0 + 430)); y = G0 + d * d / (d + 260) * .3; p = Math.min(.2, d * .0016); }
    jet.visible = jt < 60; const back = jt < 26; jet.position.set(x, y, z); jet.rotation.set(0, back ? Math.PI : jt < 34 ? Math.PI * (1 - E((jt - 27) / 6)) : 0, p, 'YXZ');
    return jet; }
  function setNight(n) { rl.material.color.setScalar(.35 + n * .65); for (const m of lit) m.emissiveIntensity = n * .95; mats.lit.emissiveIntensity = n * .5; pool.opacity = n * .62; bulb.color.set(n > .3 ? '#ffe2ad' : '#d8d8d0'); mats.hill.color.setScalar(1 - n * .6); mats.sign.color.setScalar(1 - n * .08); }
  return { updateJet, jet, props, lots, chargers, pumps, stops, people, colliders: col, updateSignals, setNight, dragon, stats: { trees: trees.length + pines.length, lamps: lamps.length, placed: placed.length, signs: signs.i } };
}
