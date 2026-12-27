// Ruch uliczny, sygnalizacja i piesi. Pojazdy żyją w promieniu wokół gracza i są przenoszone, gdy zostaną daleko.
import * as THREE from '../vendor/three.module.min.js';
import { nodes, edges, lanePos, trimStart, trimEnd, turnCurve, off, armOf, nearest } from './roads.js';
import { TYPES, CAR_COLORS, carMaterial, merge } from './cars.js';

const pick = (a) => a[Math.random() * a.length | 0];
export const CYCLE = 24;
export function signalAt(n, A, time) {
  if (!n.lights) return 'green';
  const t = (time + n.offset + (A.group ? CYCLE / 2 : 0)) % CYCLE;
  return t < 9 ? 'green' : t < 11 ? 'yellow' : t > CYCLE - 1 ? 'redyellow' : 'red';
}
const endNode = (e, dir) => nodes[dir > 0 ? e.b : e.a];

export class Traffic {
  constructor(scene, world, { cars = 34, peds = 44 } = {}) {
    this.world = world; this.time = 0; this.cars = []; this.peds = []; this.scene = scene;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), paint = carMaterial(), D = this.D = new THREE.Object3D();
    this.meshes = {};
    const plan = ['hatch', 'sedan', 'suv', 'hatch', 'van', 'sedan', 'suv', 'hatch', 'bus', 'sedan'];
    for (let i = 0; i < cars; i++) { const type = plan[i % plan.length], T = TYPES[type]; this.cars.push({ type, len: T.len, hw: T.hw, r: T.hw, x: 0, z: -9999, tx: 1, tz: 0, v: 0, wait: 0, stun: 0, dead: true, color: type === 'bus' ? '#ffffff' : type === 'van' ? pick(['#ffffff', '#e9eaec', '#f0b323']) : pick(CAR_COLORS) }); }
    for (const t in TYPES) { const L = this.cars.filter((c) => c.type === t), m = new THREE.InstancedMesh(TYPES[t].geo(), paint, Math.max(1, L.length)); m.count = L.length; m.frustumCulled = false; m.castShadow = true; L.forEach((c, i) => { c.i = i; m.setColorAt(i, new THREE.Color(c.color)); }); scene.add(m); this.meshes[t] = m; }
    // piesi: tułów z rękami, głowa z włosami, dwie nogi
    const statics = world.people.map(([x, z, a]) => ({ x, z, a, still: true, phase: Math.random() * 6, sc: .9 + Math.random() * .2 }));
    for (let i = 0; i < peds; i++) this.peds.push({ x: 0, z: -9999, a: 0, phase: Math.random() * 6, sc: .88 + Math.random() * .22, v: 1.1 + Math.random() * .7, dead: true });
    this.all = [...this.peds, ...statics];
    const N = this.all.length, tors = merge([[new THREE.CapsuleGeometry(.2, .42, 3, 8).scale(1.1, 1, .75).translate(0, 1.14, 0), '#fff'], ...[-1, 1].map((s) => [new THREE.CapsuleGeometry(.065, .5, 2, 6).rotateZ(s * .12).translate(s * .3, 1.12, 0), '#e4e4e4'])]);
    const head = merge([[new THREE.SphereGeometry(.13, 10, 8).scale(.92, 1.1, 1).translate(0, 1.66, 0), '#fff'], [new THREE.SphereGeometry(.142, 10, 6, 0, 6.3, 0, 1.5).rotateX(-.35).translate(0, 1.69, -.015), '#6b4a35']]);
    const leg = merge([[new THREE.CapsuleGeometry(.082, .62, 2, 6).translate(0, -.4, 0), '#fff'], [new THREE.BoxGeometry(.13, .08, .27).translate(0, -.8, .05), '#444']]);
    const mk = (g, colors) => { const m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < N; i++) m.setColorAt(i, new THREE.Color(pick(colors))); scene.add(m); return m; };
    const legs = ['#2c3442', '#3d3a36', '#51607a', '#1e1f22', '#6b5a48'];
    this.pm = { t: mk(tors, ['#b3403a', '#2f5d8a', '#d9a441', '#4d7a55', '#e6e2d8', '#3b3e46', '#8a5a86', '#d47a4a', '#5e8f9c']), h: mk(head, ['#f0c9a8', '#e3b48e', '#d9a47c', '#f4d5ba']), l: mk(leg, legs), r: mk(leg, legs) };
    for (let i = 0; i < N; i++) { const c = new THREE.Color(); this.pm.l.getColorAt(i, c); this.pm.r.setColorAt(i, c); }
    // statyczne sylwetki rysujemy raz
    statics.forEach((p, k) => this.drawPed(this.peds.length + k, p)); D.scale.setScalar(1);
  }
  // nocą sygnalizacja miga na żółto: 'blink' znaczy, że nikt nie ma czerwonego
  phase = (n, A) => (this.night && n.lights ? 'blink' : signalAt(n, A, this.time));
  lamp = (n, A) => (this.night ? (this.time * 1.5 % 1 < .5 ? 'yellow' : 'off') : signalAt(n, A, this.time));
  clear() { for (const c of [...this.cars, ...this.peds]) { c.dead = true; c.x = 0; c.z = -9999; c.v = 0; } }

  placeCar(c, P, first) {
    for (let k = 0; k < 50; k++) {
      const e = pick(edges), dir = Math.random() < .5 ? 1 : -1, s0 = dir > 0 ? e.trimA : e.trimB, s1 = e.len - (dir > 0 ? e.trimB : e.trimA) - 12, s = s0 + Math.random() * (s1 - s0), lane = Math.random() * e.lanes | 0;
      if (s1 < s0 + 10) continue;
      const p = lanePos(e, dir, lane, s), d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d < (first ? 28 : 150) || d > 330 || this.cars.some((o) => o !== c && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
      Object.assign(c, { e, dir, lane, s, ...p, v: 8, mode: 'road', dead: false, wait: 0, stun: 0, ghost: 0, served: null, cruise: .82 + Math.random() * .25, ox: 0, oz: 0, spin: 0 });
      return true;
    }
    return false;
  }
  // wolna przestrzeń przed pojazdem o; zwraca odległość do przeszkody
  gap(o, P, reach) {
    let g = reach; const tight = o.wait > 1.5; // po chwili czekania auto przeciska się obok, zamiast stać na zielonym
    const test = (q, len, hw, look = 0) => { const dx = q.x + q.tx * q.v * look - o.x, dz = q.z + q.tz * q.v * look - o.z, f = dx * o.tx + dz * o.tz; if (f < .5 || f > reach + 8) return; const l = Math.abs(dx * -o.tz + dz * o.tx), al = Math.abs(q.tx * o.tx + q.tz * o.tz), W = hw * al + len / 2 * (1 - al) + o.hw + (tight ? -.35 : .25); if (l < W) g = Math.min(g, f - (len / 2 * al + hw * (1 - al)) - o.len / 2);
      if (!look && al < .75 && q.v > 1.5 && o.v > 1) test(q, len, hw, .9); // tor poprzeczny: patrzymy, gdzie auto będzie za chwilę
    };
    if (!o.ghost) for (const q of this.cars) if (q !== o && !q.dead && !(q.v < .4 && o.mode && q.mode && (o.mode === 'turn' || q.mode === 'turn') && q.tx * o.tx + q.tz * o.tz < .5 && this.cars.indexOf(o) < this.cars.indexOf(q)) && Math.abs(q.x - o.x) < reach + 10 && Math.abs(q.z - o.z) < reach + 10) test(q, q.len, q.hw);
    if (P !== o) test(P, P.len || 4.7, P.hw || .95);
    return g;
  }
  pedAhead(o, reach, all = false) { for (const p of this.peds) { if (p.dead || (!all && p.mode === 'walk')) continue; const dx = p.x - o.x, dz = p.z - o.z, f = dx * o.tx + dz * o.tz; if (f > 0 && f < reach && Math.abs(dx * -o.tz + dz * o.tx) < (p.mode === 'cross' ? 3.4 : all ? 1.9 : 0)) return f - o.len / 2 - 1.2; } return 1e9; }

  // z bliska liczy się tylko pieszy, który jest na torze auta albo do niego dochodzi; kto już przeszedł, nie blokuje
  blocked(x, c) { return x.wait || this.peds.some((p) => { if (p.dead || p.mode !== 'cross' || p.x0 !== x) return false; const d = (c.x - p.x) * Math.sin(p.a) + (c.z - p.z) * Math.cos(p.a); return d > -2.2 && d < 7; }); }

  update(dt, P) {
    const mu = this.mu ?? 1; this.time += dt; this.world.updateSignals(this.lamp);
    // poza miastem ruch jest rzadszy
    const fill = nearest(P.x, P.z)?.e.fill, rural = fill === 'house' || fill === 'trees' || fill === 'park'; this.carCap = this.cars.length * (rural ? .55 : 1) * (this.race ? .06 : this.night ? .16 : 1); this.pedCap = this.peds.length * (fill === 'trees' ? .15 : rural ? .32 : 1) * (this.race ? 0 : this.night ? .2 : 1) * (this.rain > .3 ? .6 : 1);
    for (const [ci, c] of this.cars.entries()) {
      if (ci >= this.carCap && (c.dead || Math.hypot(c.x - P.x, c.z - P.z) > 200)) { c.dead = true; c.x = 0; c.z = -9999; c.v = 0; continue; }
      if (c.dead || Math.hypot(c.x - P.x, c.z - P.z) > 360) { c.dead = !this.placeCar(c, P, this.time < 1); if (c.dead) { c.x = 0; c.z = -9999; continue; } }
      if (c.stun > 0) { c.stun -= dt; c.v = 0; c.x += c.ox * dt; c.z += c.oz * dt; c.ox *= 1 - 4 * dt; c.oz *= 1 - 4 * dt; c.off = [c.x, c.z]; continue; }
      let want = Math.min(c.e.limit / 3.6, 21) * c.cruise * (.6 + .4 * mu) * (this.mist ? .7 : 1) * (c.type === 'bus' ? .85 : 1), stop = 1e9;
      const reach = 9 + c.v * 1.6;
      if (c.mode === 'road') {
        const end = c.e.len - (c.dir > 0 ? c.e.trimB : c.e.trimA), n = endNode(c.e, c.dir), left = end - c.s;
        const line = left - 6.6 - c.len / 2;
        if (n.lights && line > -2) { const st = this.phase(n, armOf(n, c.e)); if (st === 'red' || st === 'redyellow' || (st === 'yellow' && line > c.v * c.v / (9 * mu))) stop = Math.min(stop, line); }
        if (!n.lights || left < 30) want = Math.min(want, 5.5 + Math.max(0, left) * .32);
        for (const x of c.e.crossings) { const d = (c.dir > 0 ? x.s : c.e.len - x.s) - c.s - c.len / 2 - 2.8; if (x.busy > 0 && d > -1.5 && d < 45 && (d > 14 || this.blocked(x, c))) stop = Math.min(stop, d); }
        if (c.type === 'bus') for (const S of this.world.stops) if (S.e === c.e && S.dir === c.dir && c.served !== S) { const d = S.s - c.s; if (d < 1 && d > -3) { c.dwell = (c.dwell || 0) + dt; stop = 0; if (c.dwell > 4) { c.served = S; c.dwell = 0; } } else if (d > 0) stop = Math.min(stop, d); }
      } else want = Math.min(want, 6.5 * (.6 + .4 * mu));
      const g = Math.min(this.gap(c, P, reach) - 2, this.pedAhead(c, reach), stop);
      const vmax = g < reach + 30 ? Math.sqrt(Math.max(0, 2 * 3.4 * mu * Math.max(0, g))) : 99, target = Math.min(want, g < .3 ? 0 : vmax);
      c.v += Math.max(-9 * dt, Math.min(2.6 * mu * dt, target - c.v)); if (target < .05 && c.v < .05) c.v = 0;
      if (c.v < .3 && stop > 3) { c.wait += dt; if (c.wait > 4 && !c.beeped && Math.hypot(P.x - c.x, P.z - c.z) < 14) { c.beeped = 1; this.onBeep?.(); } if (c.wait > 5) { c.ghost = 2.5; c.wait = 2; } } else if (c.v > 3) { c.wait = 0; c.beeped = 0; } if (c.ghost) c.ghost = Math.max(0, c.ghost - dt);
      c.s += c.v * dt;
      let p;
      if (c.mode === 'road') {
        const end = c.e.len - (c.dir > 0 ? c.e.trimB : c.e.trimA);
        if (c.s >= end) {
          const n = endNode(c.e, c.dir), all = n.edges.filter((e) => e !== c.e), opts = all.filter((e) => { const d = e.a === n.id ? 1 : -1, s = trimStart({ e, dir: d }); return !this.cars.some((q) => q !== c && !q.dead && q.mode === 'road' && q.e === e && q.dir === d && q.v < 1.5 && q.s < s + 11); }), e = pick(opts.length ? opts : all), dir = e.a === n.id ? 1 : -1, lane = Math.min(c.lane, e.lanes - 1), h = { e, dir };
          const a = lanePos(c.e, c.dir, c.lane, end), q = lanePos(e, dir, lane, trimStart(h)); const pts = [a, ...turnCurve(a, q), q]; let L = 0; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); pts[i].l = L; } pts[0].l = 0;
          Object.assign(c, { mode: 'turn', path: pts, L, s: c.s - end, next: { e, dir, lane, s: trimStart(h) } });
        } else p = lanePos(c.e, c.dir, c.lane, c.s);
      }
      if (c.mode === 'turn') {
        if (c.s >= c.L) { const s = c.next.s + c.s - c.L; Object.assign(c, c.next, { mode: 'road', s }); p = lanePos(c.e, c.dir, c.lane, c.s); } else { let i = 1; while (c.path[i].l < c.s) i++; const a = c.path[i - 1], b = c.path[i], t = (c.s - a.l) / (b.l - a.l || 1), d = b.l - a.l || 1; p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: (b.x - a.x) / d, tz: (b.z - a.z) / d }; }
      }
      const k = 1 - Math.exp(-dt * (c.off ? 1.6 : 9)); // po stłuczce wraca płynnie na pas
      if (c.off) { c.x += (p.x - c.x) * k; c.z += (p.z - c.z) * k; if (Math.hypot(p.x - c.x, p.z - c.z) < .1) c.off = null; } else { c.x = p.x; c.z = p.z; }
      c.tx += (p.tx - c.tx) * k; c.tz += (p.tz - c.tz) * k; const l = Math.hypot(c.tx, c.tz) || 1; c.tx /= l; c.tz /= l;
    }
    const D = this.D;
    for (const c of this.cars) { D.position.set(c.x, 0, c.z); D.rotation.set(0, Math.atan2(c.tx, c.tz), 0); D.scale.setScalar(1); D.updateMatrix(); this.meshes[c.type].setMatrixAt(c.i, D.matrix); }
    for (const t in this.meshes) this.meshes[t].instanceMatrix.needsUpdate = true;
    this.updatePeds(dt, P);
  }

  placePed(p, P, first) {
    for (let k = 0; k < 10; k++) {
      const e = pick(edges); if (!e.walk) continue; const s = e.trimA + 4 + Math.random() * (e.len - e.trimA - e.trimB - 8), side = Math.random() < .5 ? 1 : -1, q = off(e, s, side * (e.half + 1.7)), d = Math.hypot(q.x - P.x, q.z - P.z);
      if (d > 190 || d < (first ? 8 : 90)) continue;
      Object.assign(p, { e, s, side, dir: Math.random() < .5 ? 1 : -1, mode: 'walk', lat: e.half + 1.2 + Math.random() * 1.4, dead: false, used: null, x: q.x, z: q.z }); return true;
    }
    return false;
  }
  updatePeds(dt, P) {
    for (const e of edges) for (const x of e.crossings) { // po dłuższym ciągu pieszych auta dostają chwilę dla siebie
      if (x.busy) { x.run = (x.run || 0) + dt; x.free = 0; } else { x.free = (x.free || 0) + dt; if (x.free > 6) x.run = 0; } x.busy = 0; x.wait = false;
    }
    this.peds.forEach((p, i) => {
      if (i >= this.pedCap && (p.dead || Math.hypot(p.x - P.x, p.z - P.z) > 110)) { p.dead = true; p.x = 0; p.z = -9999; this.drawPed(i, p); return; }
      if (p.dead || Math.hypot(p.x - P.x, p.z - P.z) > 210) { p.dead = !this.placePed(p, P, this.time < 1); if (p.dead) { p.x = 0; p.z = -9999; this.drawPed(i, p); return; } }
      let moving = true; const e = p.e;
      if (p.mode === 'walk') {
        p.s += p.dir * p.v * dt; if (p.s < e.trimA + 1 || p.s > e.len - e.trimB - 1) { p.dir *= -1; p.s += p.dir * p.v * dt * 2; }
        const x = e.crossings.find((q) => Math.abs(q.s - p.s) < .6 && p.used !== q); if (x) { p.used = x; if (Math.random() < .55) { p.mode = 'wait'; p.x0 = x; p.t = 0; } }
        const q = off(e, p.s, p.side * p.lat); p.x = q.x; p.z = q.z; p.a = Math.atan2(q.tx * p.dir, q.tz * p.dir);
      } else if (p.mode === 'wait') {
        moving = false; p.t += dt; const x = p.x0; p.a = Math.atan2(x.tz * p.side, -x.tx * p.side); let go;
        if (x.node && x.node.lights && !this.night) go = this.phase(x.node, armOf(x.node, e)) === 'red' && (this.time + x.node.offset + (armOf(x.node, e).group ? CYCLE / 2 : 0)) % CYCLE < 14.5;
        else if ((x.run || 0) > 5) go = false; else { x.busy = 1; x.wait = true; const near = (c) => { const dx = x.x - c.x, dz = x.z - c.z, f = dx * c.tx + dz * c.tz; return c.v > 2 && f > -2 && f < 6 + c.v * 1.7 && Math.abs(dx * -c.tz + dz * c.tx) < e.half + 1; }; go = p.t > .8 && (p.t > 3.5 || !this.cars.some(near)) && !near(P); }
        if (go) { p.mode = 'cross'; p.y = p.side * p.lat; p.to = -p.side; p.cv = x.node && x.node.lights ? Math.max(p.v * 1.15, p.lat * 2 / 7.5) : p.v * 1.15; }
      } else if (p.mode === 'cross') {
        p.x0.busy = 1; p.y += p.to * p.cv * dt; p.s += (p.x0.s - p.s) * dt * 2; const q = off(e, p.s, p.y); p.x = q.x; p.z = q.z; p.a = Math.atan2(-q.tz * p.to, q.tx * p.to);
        if (p.y * p.to >= p.lat) { p.side = p.to; p.mode = 'walk'; }
      } else if (p.mode === 'dodge') { p.t -= dt; p.x += p.dx * dt * Math.min(1, p.t * 2); p.z += p.dz * dt * Math.min(1, p.t * 2); moving = p.t > .3; if (p.t < -1.2) p.dead = true; }
      if (moving) p.phase += dt * p.v * 5.4; p.moving = moving; this.drawPed(i, p);
    });
    for (const m of Object.values(this.pm)) m.instanceMatrix.needsUpdate = true;
  }
  drawPed(i, p) {
    const D = this.D, sw = p.moving ? Math.sin(p.phase) * .55 : 0, s = p.sc, y = p.mode === 'dodge' && p.t > 0 ? Math.sin(Math.min(1, p.t) * Math.PI) * .7 : 0; D.rotation.order = 'YXZ'; D.scale.setScalar(s);
    D.position.set(p.x, y + (p.moving ? Math.abs(Math.cos(p.phase)) * .04 : 0), p.z); D.rotation.set(0, p.a, 0); D.updateMatrix(); this.pm.t.setMatrixAt(i, D.matrix); this.pm.h.setMatrixAt(i, D.matrix);
    const cx = Math.cos(p.a) * .1 * s, cz = -Math.sin(p.a) * .1 * s;
    for (const [m, k] of [[this.pm.l, 1], [this.pm.r, -1]]) { D.position.set(p.x + cx * k, y + .86 * s, p.z + cz * k); D.rotation.set(sw * k, p.a, 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }
    D.rotation.order = 'XYZ';
  }
  // zderzenia gracza z ruchem i pieszymi
  collide(P, circles, on) {
    for (const c of this.rivals ? [...this.cars, ...this.rivals] : this.cars) {
      if (c.dead || Math.abs(c.x - P.x) > 12 || Math.abs(c.z - P.z) > 12) continue;
      const n = Math.max(2, Math.round(c.len / 1.8)), half = c.len / 2 - c.hw;
      for (const [x, z, r] of circles()) for (let i = 0; i < n; i++) {
        const o = -half + 2 * half * i / (n - 1), qx = c.x + c.tx * o, qz = c.z + c.tz * o, dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz) || .01, dep = r + c.hw - d;
        if (dep > 0) { const nx = dx / d, nz = dz / d, heavy = c.type === 'bus' ? 1 : .7; P.x += nx * dep * heavy; P.z += nz * dep * heavy; c.x -= nx * dep * (1 - heavy); c.z -= nz * dep * (1 - heavy); const vn = (P.vx - c.tx * c.v) * nx + (P.vz - c.tz * c.v) * nz; if (vn < 0 && c.skill) { // rywal w wyścigu oddaje połowę pędu i jedzie dalej
          P.vx -= vn * nx * .6; P.vz -= vn * nz * .6; c.v = Math.max(0, c.v + (nx * c.tx + nz * c.tz) * vn * .6); c.push(nx * vn * .5, nz * vn * .5); on('car', -vn * .6, c, { x: x - nx * r, z: z - nz * r, nx, nz });
        } else if (vn < 0) { P.vx -= vn * nx * 1.15; P.vz -= vn * nz * 1.15; if (vn < -1.2) { c.stun = 2.2; c.ox = nx * vn * .45; c.oz = nz * vn * .45; } on('car', -vn, c, { x: x - nx * r, z: z - nz * r, nx, nz }); } }
      }
    }
    if (P.speed > 1.5) for (const p of this.peds) { if (p.dead || p.mode === 'dodge') continue; const dx = p.x - P.x, dz = p.z - P.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const f = dx * P.tx + dz * P.tz, l = dx * -P.tz + dz * P.tx; if (Math.abs(f - .15) < P.len / 2 + .3 && Math.abs(l) < P.hw + .3) { const s = Math.sign(l) || 1; Object.assign(p, { mode: 'dodge', t: 1, dx: -P.tz * s * 4.5, dz: P.tx * s * 4.5 }); on('ped', P.speed, p); } }
  }
}
