// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { POIS, RESERVED } from '../js/map.js';
import * as R from '../js/roads.js';
import { STORIES } from '../js/missions.js';
import { GOODS, SHOPS, CLIENTS, MAX, freshTrade, fixTrade, tradeOffers, settleTrade } from '../js/trade.js';
import { GANGS, MISSIONS, TRACKS, trackPath } from '../js/gangs.js';

const lots = POIS.map(R.lotOf);

test('każde skrzyżowanie ma co najmniej dwie ulice i cała mapa jest połączona', () => {
  const seen = new Set(['P1']), q = ['P1'];
  while (q.length) for (const e of R.nodes[q.pop()].edges) for (const n of [e.a, e.b]) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.equal(seen.size, Object.keys(R.nodes).length);
  for (const n of Object.values(R.nodes)) assert.ok(n.edges.length >= 2, n.id);
});
test('ulice zostają po przycięciu przy skrzyżowaniach', () => {
  for (const e of R.edges) assert.ok(e.len - e.trimA - e.trimB > 25, `${e.id} ${e.len} ${e.trimA} ${e.trimB}`);
});
test('ulice nie krzyżują się poza węzłami', () => {
  const bad = [];
  for (const e of R.edges) for (const f of R.edges) {
    if (f.i <= e.i || [f.a, f.b].some((n) => n === e.a || n === e.b)) continue;
    for (const p of e.pts) for (const q of f.pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 18) bad.push(e.id + ' x ' + f.id);
  }
  assert.deepEqual([...new Set(bad)], []);
});
test('działki nie zachodzą na ulice, siebie nawzajem ani na Wisłę', () => {
  const bad = [];
  lots.forEach((l, i) => {
    if (!l.w) return;
    if (!R.obbRoadClear(l.obb, 1.2)) bad.push(l.id + ' na ulicy');
    for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) if (R.riverDist(l.fx + sx * l.w / 2 * l.nz + sz * l.d * l.nx, l.fz - sx * l.w / 2 * l.nx + sz * l.d * l.nz) < 3) bad.push(l.id + ' w rzece');
    lots.slice(i + 1).forEach((m) => { if (m.w && R.obbOverlap(l.obb, m.obb)) bad.push(l.id + ' x ' + m.id); });
    for (const [x, z, hw, hd] of RESERVED) if (R.obbOverlap(l.obb, { x, z, nx: 0, nz: 1, hw, hd })) bad.push(l.id + ' x rezerwat ' + x);
  });
  assert.deepEqual(bad, []);
});
test('między każdą parą miejsc istnieje ciągła trasa', () => {
  for (const a of lots) for (const b of lots) {
    if (a === b) continue;
    const r = R.route({ e: a.edge, s: a.s }, { e: b.edge, s: b.s }), p = R.routePath(r);
    const end = p[p.length - 1];
    // ten sam promień, w którym gra uznaje przyjazd
    assert.ok(Math.hypot(end.x - b.stop.x, end.z - b.stop.z) < b.edge.half + 7.6, `${a.id}->${b.id}`);
    for (let i = 1; i < p.length; i++) assert.ok(Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) < 16, `${a.id}->${b.id} skok ${i}`);
  }
});
test('zlecenia specjalne prowadzą między istniejącymi miejscami i obejmują każde miejsce', () => {
  const used = new Set(STORIES.flatMap((s) => [s.from, s.to]));
  for (const id of used) assert.ok(POIS.some((p) => p.id === id), id);
  assert.deepEqual(POIS.filter((p) => !p.trade && !(p.fuel && p.id !== 'orlen')).map((p) => p.id).filter((id) => !used.has(id)), []);
});

test('zadania gangów i trasy wyścigów prowadzą po istniejących ulicach', () => {
  const ids = new Set(POIS.map((p) => p.id));
  for (const [g, list] of Object.entries(MISSIONS)) { assert.ok(GANGS[g]); assert.equal(list.length, 5); for (const m of list) for (const q of [m.from, ...(m.via || []), m.to]) assert.ok(ids.has(q), `${g}: ${q}`); }
  for (const t of TRACKS) {
    const T = trackPath(t); assert.ok(T.len > 1000, t.id);
    T.path.forEach((p, i) => { assert.ok(Number.isFinite(p.tx) && Number.isFinite(p.tz) && Number.isFinite(T.v[i]), `${t.id}: punkt ${i} bez kierunku`); if (i) assert.ok(Math.hypot(p.x - T.path[i - 1].x, p.z - T.path[i - 1].z) < 16, `${t.id}: przerwa przy ${i}`); });
  }
});

test('handlarz: zlecenia mają istniejące miejsca, a zapasy zostają w granicach półki', () => {
  const ids = new Set(POIS.map((p) => p.id)), len = (a, b) => R.route({ e: a.edge, s: a.s }, { e: b.edge, s: b.s }).len, t = freshTrade(), kinds = new Set();
  for (const g of Object.values(GOODS)) assert.ok(ids.has(g.from), g.from); for (const s of Object.keys(SHOPS)) assert.ok(ids.has(s), s); for (const c of CLIENTS) assert.ok(ids.has(c.to) && GOODS[c.good], c.name);
  for (let i = 0; i < 300; i++) {
    const L = tradeOffers(t, lots, { x: 0, z: 0 }, len, 1 + i % 4); assert.equal(L.length, 3);
    for (const o of L) { kinds.add(o.kind); assert.ok(o.goods.length >= 1 && o.goods.length <= 4 && o.fare > 0 && o.limit > 20); if (o.kind !== 'order') assert.ok(t.stock[o.src][o.goods[0]] > 0); }
    settleTrade(t, L[i % 3]); for (const s of Object.values(t.stock)) for (const n of Object.values(s)) assert.ok(n >= 0 && n <= MAX);
  }
  assert.deepEqual([...kinds].sort(), ['client', 'move', 'order']); assert.equal(t.done, 300); assert.deepEqual(fixTrade(JSON.parse(JSON.stringify(t))), t); assert.equal(fixTrade(null).done, 0);
  // puste sklepy też muszą dostać trzy zlecenia
  const e = freshTrade(); for (const s of Object.values(e.stock)) for (const g in s) s[g] = 0; assert.equal(tradeOffers(e, lots, { x: 0, z: 0 }, len, 2).length, 3);
});
