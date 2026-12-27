// Autopilot: jedzie po linii nawigacji, pilnuje limitu, świateł, pieszych i aut z przodu.
import { nodes, armOf, trimEnd } from './roads.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function nearestIdx(path, P, from = 0, span = 40) { let b = from, bd = 1e9; for (let i = Math.max(0, from - 4); i < Math.min(path.length, from + span); i++) { const d = Math.hypot(path[i].x - P.x, path[i].z - P.z); if (d < bd) { bd = d; b = i; } } return [b, bd]; }

export function autopilot(P, nav, traffic, dt) {
  const { path, route } = nav, mu = Math.sqrt(P.mu ?? 1); if (!path) return { gas: 0, brake: P.v > .5 ? 1 : 0, steer: 0 };
  const i = nav.idx, L = 4.5 + Math.abs(P.v) * .5; let j = i, acc = 0; while (j < path.length - 1 && acc < L) { acc += Math.hypot(path[j + 1].x - path[j].x, path[j + 1].z - path[j].z); j++; }
  const q = path[j], diff = wrap(Math.atan2(q.x - P.x, q.z - P.z) - P.h), ang = Math.atan(2 * P.wb * Math.sin(diff) / Math.max(4, L)), maxS = .56 / (1 + Math.max(0, Math.abs(P.v) - 4) * .075);
  let steer = Math.max(-1, Math.min(1, -ang / maxS)), hop = route.hops[path[i].hop], lim = hop.e.limit / 3.6 * (.55 + .45 * mu) * (P.wx && P.wx.far < 200 ? .7 : 1); if (Math.abs(diff) > 1.6) { steer = diff > 0 ? -1 : 1; lim = 3.2; } else if (Math.abs(diff) > .7) lim = Math.min(lim, 5);
  // ograniczenie przed łukami i końcem trasy
  let d = 0; for (let k = i; k < path.length - 2 && d < 75; k++) { const a = path[k], b = path[k + 1], c = path[k + 2], l = Math.hypot(b.x - a.x, b.z - a.z) || .1, t = Math.abs(wrap(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z))), r = Math.sqrt(2.6 * mu / Math.max(.004, t / Math.max(2.5, l))); lim = Math.min(lim, Math.sqrt(Math.max(3.2 + mu, r) ** 2 + 2 * 2.4 * mu * d)); d += l; }
  let rest = 0; for (let k = i; k < path.length - 1 && rest < 90; k++) rest += Math.hypot(path[k + 1].x - path[k].x, path[k + 1].z - path[k].z);
  // punkty trasy są co 5 m, więc dokładne miejsce auta liczymy między nimi
  const n0 = path[i], n1 = path[Math.min(i + 1, path.length - 1)], nl = Math.hypot(n1.x - n0.x, n1.z - n0.z) || 1, here = (n0.s ?? 0) + Math.max(-4, Math.min(4, ((P.x - n0.x) * (n1.x - n0.x) + (P.z - n0.z) * (n1.z - n0.z)) / nl));
  let stop = rest;
  if (!path[i].turn) {
    const e = hop.e, left = e.len - trimEnd(hop) - here, n = nodes[hop.dir > 0 ? e.b : e.a], last = path[i].hop === route.hops.length - 1;
    if (n.lights && !last) { const st = traffic.phase(n, armOf(n, e)), line = left - 6.4 - P.len / 2; if (line > -1.5 && (st === 'red' || st === 'redyellow' || (st === 'yellow' && line > P.v * P.v / (10 * mu)))) stop = Math.min(stop, Math.max(0, line)); }
    for (const x of e.crossings) { const q2 = (hop.dir > 0 ? x.s : e.len - x.s) - here - 5; if (x.busy > 0 && q2 > -1 && q2 < 50) stop = Math.min(stop, q2); }
  }
  const o = { x: P.x, z: P.z, tx: P.tx, tz: P.tz, v: P.v, len: P.len, hw: P.hw }, g = Math.min(traffic.gap(o, o, 12 + P.v * 1.8) - 2.4, traffic.pedAhead(o, 12 + P.v * 1.8), Math.abs(diff) > .5 && traffic.peds.some((p) => { const dx = p.x - P.x, dz = p.z - P.z, f = dx * P.tx + dz * P.tz; return !p.dead && f > 0 && f < 7 && Math.abs(dx * -P.tz + dz * P.tx) < 3.4; }) ? 0 : 99);
  if (P.v < .3 && g < .6 && stop > 3) { nav.stuck = (nav.stuck || 0) + dt; if (nav.stuck > 7) { nav.ghost = 2; nav.stuck = 0; } } else nav.stuck = 0;
  if (nav.ghost > 0) { nav.ghost -= dt; lim = Math.min(lim, 2.5); } else stop = Math.min(stop, g);
  const want = Math.min(lim, Math.sqrt(Math.max(0, 2 * 2.6 * mu * Math.max(0, stop - .4)))), dv = want - P.v;
  return { steer, gas: dv > .15 ? Math.min(.62, dv * .45) : 0, brake: stop < .6 && P.v > .3 ? 1 : dv < -.6 ? Math.min(1, -dv * .16 / (P.mu ?? 1)) : want < .2 && P.v > 0 ? .3 : 0, hand: false, auto: true };
}
