// Geometria dróg, wyszukiwanie najbliższej ulicy i trasy. Bez zależności, działa też w Node (testy).
import { NODES, EDGES, RIVER, LAKES } from './map.js';

export const WALK = 3.2; // szerokość chodnika

export const mulberry = (a) => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

function smooth(pts, step = 9) {
  if (pts.length === 2) {
    const [a, b] = pts, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 24));
    return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  }
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i].map((v, k) => 2 * v - pts[i + 1][k]), p1 = pts[i], p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2.map((v, k) => 2 * v - p1[k]);
    const n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      out.push([0, 1].map((k) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export const nodes = {};
for (const [id, [x, z, lights]] of Object.entries(NODES)) nodes[id] = { id, x, z, lights: !!lights, edges: [] };

export const edges = EDGES.map(([a, b, o], i) => {
  const pts = smooth([[nodes[a].x, nodes[a].z], ...(o.via || []), [nodes[b].x, nodes[b].z]]);
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const e = { i, id: `${a}-${b}`, a, b, pts, cum, len: cum[cum.length - 1], lanes: o.main ? 2 : 1, half: o.main ? 8.6 : 4.8, ...o, crossings: [] };
  e.walk = ['trees'].includes(o.fill) ? 0 : WALK;
  nodes[a].edges.push(e); nodes[b].edges.push(e);
  return e;
});
export const edgeById = Object.fromEntries(edges.map((e) => [e.id, e]));

// Punkt na osi ulicy w odległości s od węzła a, ze styczną
export function at(e, s) {
  s = Math.max(0, Math.min(e.len, s));
  let lo = 0, hi = e.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.cum[m] <= s) lo = m; else hi = m; }
  const p = e.pts[lo], q = e.pts[hi], l = e.cum[hi] - e.cum[lo] || 1, t = (s - e.cum[lo]) / l;
  return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, tx: (q[0] - p[0]) / l, tz: (q[1] - p[1]) / l };
}
// Punkt przesunięty w prawo od kierunku a->b (ujemne off = w lewo)
export function off(e, s, o) { const p = at(e, s); return { ...p, x: p.x - p.tz * o, z: p.z + p.tx * o }; }

export const laneOff = (e, lane) => (e.lanes === 2 ? 2.2 + lane * 4 : 2.35);
// Pozycja na pasie: dir 1 = a->b, -1 = b->a; s liczone w kierunku jazdy
export function lanePos(e, dir, lane, s) {
  const p = off(e, dir > 0 ? s : e.len - s, dir * laneOff(e, lane));
  return { x: p.x, z: p.z, tx: p.tx * dir, tz: p.tz * dir };
}

// Przycięcie ulic przy skrzyżowaniach
export const outDir = (n, e) => { const p = at(e, n.id === e.a ? 6 : e.len - 6); const d = Math.hypot(p.x - n.x, p.z - n.z); return [(p.x - n.x) / d, (p.z - n.z) / d]; };
for (const n of Object.values(nodes)) {
  n.arms = n.edges.map((e) => ({ e, d: outDir(n, e), trim: 4 }));
  for (const A of n.arms) {
    for (const B of n.arms) {
      if (A === B) continue;
      const cos = A.d[0] * B.d[0] + A.d[1] * B.d[1], th = Math.acos(Math.max(-1, Math.min(1, cos)));
      if (n.arms.length === 2) { A.trim = Math.max(A.trim, Math.min(24, A.e.half / Math.tan(th / 2) + 2)); continue; }
      const need = (B.e.half + A.e.half * Math.abs(cos)) / Math.max(.35, Math.sin(th));
      if (th < 2.6) A.trim = Math.max(A.trim, Math.min(34, need + 2));
    }
    if (n.arms.length > 2) A.trim = Math.max(A.trim, 9);
  }
  for (const A of n.arms) if (A.e.a === n.id) A.e.trimA = A.trim; else A.e.trimB = A.trim;
  // Dwie grupy świateł według osi ulic
  if (n.lights) {
    const ref = n.arms[0].d;
    for (const A of n.arms) A.group = Math.abs(A.d[0] * ref[0] + A.d[1] * ref[1]) > .72 ? 0 : 1;
    if (n.arms.every((A) => A.group === 0)) n.arms[n.arms.length - 1].group = 1;
    n.offset = (Math.abs(n.x * 7 + n.z * 13) % 24);
  }
}
export const armOf = (n, e) => n.arms.find((a) => a.e === e);

// Przejścia dla pieszych: przy skrzyżowaniach i w połowie dłuższych ulic
for (const e of edges) {
  if (!e.walk || e.fill === 'bridge') continue;
  const add = (s, node) => e.crossings.push({ e, s, node, busy: 0, ...at(e, s) });
  if (nodes[e.a].arms.length > 2) add(e.trimA + 3, nodes[e.a]);
  if (nodes[e.b].arms.length > 2) add(e.len - e.trimB - 3, nodes[e.b]);
  if (e.len > 150) add(e.len * (e.i % 2 ? .4 : .62), null);
}

// Siatka odcinków do szybkiego wyszukiwania
const CELL = 60, REACH = 45, grid = new Map();
const key = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);
for (const e of edges) for (let k = 1; k < e.pts.length; k++) {
  const [ax, az] = e.pts[k - 1], [bx, bz] = e.pts[k];
  for (let x = Math.floor((Math.min(ax, bx) - REACH) / CELL); x <= Math.floor((Math.max(ax, bx) + REACH) / CELL); x++)
    for (let z = Math.floor((Math.min(az, bz) - REACH) / CELL); z <= Math.floor((Math.max(az, bz) + REACH) / CELL); z++) {
      const g = x * 100003 + z; if (!grid.has(g)) grid.set(g, []);
      grid.get(g).push([e, k]);
    }
}
const all = edges.flatMap((e) => e.pts.slice(1).map((_, k) => [e, k + 1]));
export function nearest(x, z, global = false) {
  let best = null, bd = 1e9;
  for (const [e, k] of (global ? all : grid.get(key(x, z)) || [])) {
    const [ax, az] = e.pts[k - 1], [bx, bz] = e.pts[k], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz), m = d - e.half;
    if (m < bd) { bd = m; best = { e, s: e.cum[k - 1] + Math.hypot(dx, dz) * t, dist: d, edgeDist: m, side: dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1 }; }
  }
  if (!best && !global) return null;
  return best;
}
export function onRoad(x, z, margin = 0) {
  const n = nearest(x, z);
  if (n && n.edgeDist < margin) return n;
  return null;
}

// Rzeka
const riverPts = smooth(RIVER.pts, 20);
export const river = { pts: riverPts, half: RIVER.half };
export function riverDist(x, z) {
  let bd = 1e9;
  for (let k = 1; k < riverPts.length; k++) {
    const [ax, az] = riverPts[k - 1], [bx, bz] = riverPts[k], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  bd -= RIVER.half; for (const [cx, cz, a, b] of LAKES) bd = Math.min(bd, (Math.hypot((x - cx) / a, (z - cz) / b) - 1) * Math.min(a, b)); // jezioro liczy się jak rzeka
  return bd;
}

// Trasa: od (edge, s) z kierunkiem jazdy dir (0 = dowolny) do (edge, s)
export function route(from, to, dir = 0, turn = 90) {
  const dist = {}, prev = {}, open = new Set(), done = new Set();
  if (from.e === to.e) {
    const d = to.s >= from.s ? 1 : -1;
    if (!dir || d === dir || Math.abs(to.s - from.s) < 40) return { hops: [{ e: from.e, dir: d, s0: d > 0 ? from.s : from.e.len - from.s, s1: d > 0 ? to.s : to.e.len - to.s }], len: Math.abs(to.s - from.s) };
  }
  const init = (n, d, dr) => { dist[n] = d + (dir && dr !== dir ? turn : 0); prev[n] = { e: from.e, dir: dr }; open.add(n); };
  init(from.e.b, from.e.len - from.s, 1); init(from.e.a, from.s, -1);
  while (open.size) {
    let u = null; for (const n of open) if (u === null || dist[n] < dist[u]) u = n;
    open.delete(u); done.add(u);
    for (const e of nodes[u].edges) {
      if (e === prev[u].e) continue;
      const v = e.a === u ? e.b : e.a, d = dist[u] + e.len * (50 / Math.max(40, e.limit)) + 12;
      if (!done.has(v) && d < (dist[v] ?? 1e9)) { dist[v] = d; prev[v] = { e, dir: e.a === u ? 1 : -1, from: u }; open.add(v); }
    }
  }
  const endCost = (n) => (dist[n] ?? 1e9) + (n === to.e.a ? to.s : to.e.len - to.s) + (prev[n]?.e === to.e ? 400 : 0);
  let n = endCost(to.e.a) < endCost(to.e.b) ? to.e.a : to.e.b;
  const last = n === to.e.a ? { e: to.e, dir: 1, s0: 0, s1: to.s } : { e: to.e, dir: -1, s0: 0, s1: to.e.len - to.s };
  const hops = [last];
  while (prev[n].from) { hops.unshift({ e: prev[n].e, dir: prev[n].dir, s0: 0, s1: prev[n].e.len }); n = prev[n].from; }
  hops.unshift({ e: from.e, dir: prev[n].dir, s0: prev[n].dir > 0 ? from.s : from.e.len - from.s, s1: from.e.len });
  return { hops, len: hops.reduce((a, h) => a + Math.max(0, h.s1 - h.s0), 0) };
}
const trimStart = (h) => (h.dir > 0 ? h.e.trimA : h.e.trimB), trimEnd = (h) => (h.dir > 0 ? h.e.trimB : h.e.trimA);
export { trimStart, trimEnd };

export function turnCurve(p, q, n = 9) {
  const d = Math.hypot(q.x - p.x, q.z - p.z) * .42, out = [];
  for (let i = 1; i < n; i++) {
    const t = i / n, u = 1 - t, a = u ** 3, b = 3 * u * u * t, c = 3 * u * t * t, f = t ** 3;
    out.push({ x: a * p.x + b * (p.x + p.tx * d) + c * (q.x - q.tx * d) + f * q.x, z: a * p.z + b * (p.z + p.tz * d) + c * (q.z - q.tz * d) + f * q.z });
  }
  return out;
}
// Łamana prowadząca pasem ruchu (linia nawigacji i autopilot)
export function routePath(r) {
  const out = [];
  r.hops.forEach((h, i) => {
    const lane = h.e.lanes - 1, first = i === 0, last = i === r.hops.length - 1;
    const s0 = first ? h.s0 : Math.min(trimStart(h) + 1, h.s1), s1 = last ? h.s1 : Math.max(s0, h.e.len - trimEnd(h) - 1);
    const start = lanePos(h.e, h.dir, lane, s0);
    if (!first) { const p = out[out.length - 1]; out.push(...turnCurve(p, start).map((c) => ({ ...c, turn: 1, hop: i }))); }
    for (let s = s0; s < s1; s += 5) out.push({ ...lanePos(h.e, h.dir, lane, s), hop: i, s });
    out.push({ ...lanePos(h.e, h.dir, lane, s1), hop: i, s: s1 });
  });
  return out;
}

// Prostokąty obrócone (działki, budynki)
export function obbOverlap(a, b) {
  const ax = [[a.nz, -a.nx], [a.nx, a.nz], [b.nz, -b.nx], [b.nx, b.nz]], dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of ax) {
    const ra = a.hw * Math.abs(a.nz * ux - a.nx * uz) + a.hd * Math.abs(a.nx * ux + a.nz * uz);
    const rb = b.hw * Math.abs(b.nz * ux - b.nx * uz) + b.hd * Math.abs(b.nx * ux + b.nz * uz);
    if (Math.abs(dx * ux + dz * uz) > ra + rb) return false;
  }
  return true;
}
export function obbRoadClear(o, margin) {
  const nx = Math.ceil(o.hw / 3), nz = Math.ceil(o.hd / 3);
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) {
    const lx = o.hw * i / nx, lz = o.hd * j / nz;
    const n = nearest(o.x + lx * o.nz + lz * o.nx, o.z - lx * o.nx + lz * o.nz);
    if (n && n.edgeDist < margin) return false;
  }
  return true;
}
// Działka miejsca: front przy krawędzi chodnika, oś n skierowana od ulicy
export function lotOf(p) {
  const e = edgeById[p.e], s = p.t * e.len, c = off(e, s, p.side * (e.half + Math.max(e.walk, 1.5)));
  const nx = -c.tz * p.side, nz = c.tx * p.side;
  const stop = off(e, s, p.side * (e.half - 1.9));
  return { ...p, edge: e, s, fx: c.x, fz: c.z, nx, nz, stop, obb: { x: c.x + nx * p.d / 2, z: c.z + nz * p.d / 2, nx, nz, hw: p.w / 2, hd: p.d / 2 } };
}
