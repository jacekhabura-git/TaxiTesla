// Uszkodzenia pojazdu gracza: wgniecenia blach, zdarty lakier, stłuczone lampy, pęknięte szyby, wiszący zderzak, dym i odłamki.
import * as THREE from '../vendor/three.module.min.js';

const V = new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), MAX = .4;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const ghost = new THREE.MeshStandardMaterial({ color: '#23272b', roughness: .9 }), crackM = new THREE.LineBasicMaterial({ color: '#e9f2f6', transparent: true, opacity: .8 });

// przekrój nadwozia ma mało punktów wzdłuż auta; przed pierwszym wgnieceniem dokładamy pośrednie, bez zmiany kształtu
function refine(g) {
  const n = g.userData.ring; if (!n) return g; const P = g.attributes.position, N = g.attributes.normal, m = P.count / n, pos = [], nor = [], idx = [], rows = [];
  for (let i = 0; i < m; i++) { const a = i * n, b = a + n, k = i < m - 1 ? Math.max(1, Math.ceil(Math.abs(P.getZ(b) - P.getZ(a)) / .16)) : 1; for (let q = 0; q < k; q++) rows.push([a, i < m - 1 ? b : a, q / k]); }
  for (const [a, b, t] of rows) for (let j = 0; j < n; j++) { for (const [A, out] of [[P, pos], [N, nor]]) { V.set(A.getX(a + j) * (1 - t) + A.getX(b + j) * t, A.getY(a + j) * (1 - t) + A.getY(b + j) * t, A.getZ(a + j) * (1 - t) + A.getZ(b + j) * t); if (out === nor) V.normalize(); out.push(V.x, V.y, V.z); } }
  const flip = g.userData.flip, tri = (a, b, c) => (flip ? idx.push(b, a, c) : idx.push(a, b, c));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; tri(a, b, a + n); tri(b, b + n, a + n); }
  const e = (rows.length - 1) * n; for (let j = 1; j < n - 1; j++) { tri(0, j + 1, j); tri(e, e + j, e + j + 1); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); r.setIndex(idx); return r;
}

export class Wreck {
  constructor(car) {
    this.car = car; this.parts = []; this.cracks = []; this.front = this.back = 0; car.body.updateMatrixWorld(true);
    for (const m of [...car.body.children]) {
      if (!m.isMesh) continue; m.updateMatrix(); m.geometry = refine(m.geometry); const g = m.geometry, p = g.attributes.position;
      if (m.material === car.paint) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
      const c = new THREE.Box3().setFromBufferAttribute(p).getCenter(new THREE.Vector3()).applyMatrix4(m.matrix);
      this.parts.push({ m, c, mat: m.material, pos: m.position.clone(), rot: m.rotation.clone(), inv: m.matrix.clone().invert(), p0: p.array.slice(), n0: g.attributes.normal.array.slice() });
    }
    car.paint.vertexColors = true; car.paint.needsUpdate = true;
  }
  reset() {
    this.front = this.back = 0; for (const c of this.cracks) { this.car.body.remove(c); c.geometry.dispose(); } this.cracks = [];
    for (const q of this.parts) { const g = q.m.geometry; q.m.material = q.mat; q.m.position.copy(q.pos); q.m.rotation.copy(q.rot); g.attributes.position.array.set(q.p0); g.attributes.normal.array.set(q.n0); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; if (g.attributes.color) { g.attributes.color.array.fill(1); g.attributes.color.needsUpdate = true; } }
    for (const w of this.car.wheels) w.st.rotation.z = 0;
  }
  // x, y, z: miejsce uderzenia względem auta; nx, nz: kierunek wgniatania; s: głębokość w metrach
  dent([x, y, z, nx, nz, s]) {
    const R = .5 + s * 2.2; if (z > 0) this.front += s; else this.back += s;
    for (const q of this.parts) {
      const g = q.m.geometry, P = g.attributes.position, A = P.array, C = g.attributes.color, moved = new Map();
      for (let i = 0; i < P.count; i++) {
        V.fromBufferAttribute(P, i).applyMatrix4(q.m.matrix); const d = Math.hypot(V.x - x, (V.y - y) * .8, V.z - z); if (d > R) continue;
        const f = (1 - d / R) ** 1.3, h = hash(Math.round(V.x * 9), Math.round(V.y * 9), Math.round(V.z * 9)), k = s * f * (.65 + h * .7); V.x += nx * k; V.z += nz * k; V.y -= k * .25 * h; V.applyMatrix4(q.inv);
        const j = i * 3; V.x = clamp(V.x, q.p0[j] - MAX, q.p0[j] + MAX); V.y = clamp(V.y, q.p0[j + 1] - .18, q.p0[j + 1] + .18); V.z = clamp(V.z, q.p0[j + 2] - MAX, q.p0[j + 2] + MAX); A[j] = V.x; A[j + 1] = V.y; A[j + 2] = V.z; moved.set(i, Math.min(1, k * 9));
        if (C && h > .35) { const w = Math.max(.07, 1 - f * (.7 + s * 4.5) * h); for (let u = 0; u < 3; u++) C.array[j + u] = Math.min(C.array[j + u], w); }
      }
      if (!moved.size) continue; P.needsUpdate = true; if (C) C.needsUpdate = true;
      const N = g.attributes.normal, old = N.array.slice(); g.computeVertexNormals(); for (let i = 0; i < N.count; i++) { const k = moved.get(i) || 0; V.set(old[i * 3] * (1 - k) + N.array[i * 3] * k, old[i * 3 + 1] * (1 - k) + N.array[i * 3 + 1] * k, old[i * 3 + 2] * (1 - k) + N.array[i * 3 + 2] * k).normalize(); N.setXYZ(i, V.x, V.y, V.z); } N.needsUpdate = true;
      if (s > .1 && [this.car.head, this.car.tail, this.car.blinkL, this.car.blinkR].includes(q.mat) && Math.hypot(q.c.x - x, q.c.z - z) < .75) q.m.material = ghost;
    }
  }
  // skutki zależne od ogólnego stanu, 0 do 100
  level(d) {
    const len = this.front >= this.back;
    for (const q of this.parts) if (q.m.name === 'przod' || q.m.name === 'tyl') { const on = d > 40 && ((q.m.name === 'przod') === len || d > 72), s = q.m.name === 'tyl' ? 1 : -1; q.m.rotation.z = on ? .13 * s : q.rot.z; q.m.position.y = on ? -.07 : q.pos.y; }
    const w = this.car.wheels.find((o) => o.front === len); if (w) w.st.rotation.z = d > 62 ? .16 : 0;
    const want = d > 74 ? 2 : d > 48 ? 1 : 0; while (this.cracks.length < want) this.crack(this.cracks.length ? !len : len);
  }
  crack(front) {
    const glass = this.car.mats[0], ms = this.car.body.children.filter((m) => m.material === glass && m.geometry.attributes.position.count > 60), pts = [], inv = this.car.body.matrixWorld, L = [];
    this.car.group.updateMatrixWorld(true); const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0, -.75, front ? -1 : 1).normalize().transformDirection(inv), box = new THREE.Box3().setFromObject(ms[0]), H = box.max.y;
    const hit = (x, y) => { const z = front ? 4 : -4, o = new THREE.Vector3(x, y + 3, z).applyMatrix4(inv); ray.set(o, dir); const r = ray.intersectObjects(ms, false)[0]; return r ? this.car.body.worldToLocal(r.point.addScaledVector(dir, -.012)) : null; };
    const y0 = H - .55 - (front ? 0 : .02), cx = (this.cracks.length ? -.22 : .24); for (let a = 0; a < 11; a++) { const t = a / 11 * 6.283 + hash(a, 1, 2) * .4, len = .16 + hash(a, 3, 5) * .32; let prev = hit(cx, y0); for (let k = 1; k <= 4; k++) { const r = len * k / 4, w = t + (hash(a, k, 9) - .5) * .5, p = hit(cx + Math.cos(w) * r, y0 + Math.sin(w) * r * .7); if (p && prev && p.distanceTo(prev) < .4) L.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); if (k === 2) pts.push(p); prev = p; } }
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (p && q && p.distanceTo(q) < .4) L.push(p.x, p.y, p.z, q.x, q.y, q.z); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const m = new THREE.LineSegments(g, crackM); this.car.body.add(m); this.cracks.push(m);
  }
}

// dym spod maski i odłamki po uderzeniu, wspólne dla wszystkich pojazdów
export class Smoke {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 2, 32, 32, 31); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(.5, 'rgba(255,255,255,.4)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
    this.puffs = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.userData = { t: 9, v: [0, 0, 0] }; scene.add(s); return s; }); this.next = 0;
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .03, .08), new THREE.MeshLambertMaterial(), 28); this.bits.frustumCulled = false; this.bits.visible = false; this.list = Array.from({ length: 28 }, () => ({ t: 9 })); scene.add(this.bits); this.o = new THREE.Object3D();
  }
  burst(x, y, z, vx, vz, n, color) { let k = 0; for (const [i, b] of this.list.entries()) { if (b.t < 4 && k < n) continue; if (k++ >= n) break; const a = Math.random() * 6.28, r = 1 + Math.random() * 2.6; Object.assign(b, { t: 0, x, y, z, vx: vx * .45 + Math.cos(a) * r, vy: 1.5 + Math.random() * 2.6, vz: vz * .45 + Math.sin(a) * r, a: Math.random() * 6, w: 6 + Math.random() * 9 }); this.bits.setColorAt(i, new THREE.Color(i % 3 ? (i % 3 > 1 ? '#dfe9ee' : '#22262a') : color)); } if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true; this.bits.visible = true; }
  update(dt, P, d, night) {
    this.next -= dt; if (d > 52 && this.next < 0) { this.next = d > 80 ? .11 : .22; const s = this.puffs.find((q) => q.userData.t > 1.9); if (s) { const f = P.len / 2 - .7, u = s.userData; s.position.set(P.x + P.tx * f + (Math.random() - .5) * .5, P.h2 * .62, P.z + P.tz * f + (Math.random() - .5) * .5); u.t = 0; u.v = [P.vx * .35 + (Math.random() - .5) * .5, 1.3 + Math.random() * .6, P.vz * .35 + (Math.random() - .5) * .5]; u.o = clamp((d - 45) / 60, .2, .75); const b = (d > 80 ? .16 : .8) * (1 - night * .6); s.material.color.setRGB(b, b, b); s.visible = true; } }
    for (const s of this.puffs) { const u = s.userData; if (!s.visible) continue; u.t += dt; if (u.t > 1.9) { s.visible = false; continue; } const k = u.t / 1.9; s.position.x += u.v[0] * dt; s.position.y += u.v[1] * dt; s.position.z += u.v[2] * dt; s.scale.setScalar(.5 + k * 2); s.material.opacity = u.o * Math.min(1, k * 6) * (1 - k); }
    if (!this.bits.visible) return; let live = false; const o = this.o;
    this.list.forEach((b, i) => { if (b.t < 6) { b.t += dt; live = true; if (b.y > .03 || b.vy > 0) { b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y = Math.max(.03, b.y + b.vy * dt); b.z += b.vz * dt; b.a += b.w * dt; } o.position.set(b.x, b.y, b.z); o.rotation.set(b.y > .03 ? b.a : 0, b.a, 0); o.scale.setScalar(b.t > 5 ? 6 - b.t : 1); } else o.scale.setScalar(0); o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); }); this.bits.instanceMatrix.needsUpdate = true; this.bits.visible = live;
  }
}
