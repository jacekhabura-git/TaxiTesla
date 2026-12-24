// Zbiera proste bryły w duże siatki (po jednej na materiał i kafelek mapy), żeby scena miała mało wywołań rysowania.
import * as THREE from '../vendor/three.module.min.js';
const CHUNK = 260, C = new THREE.Color(), cache = {};
export const rgb = (c) => cache[c] || (cache[c] = (C.set(c), [C.r, C.g, C.b]));

export class Batch {
  constructor(mats) { this.mats = mats; this.data = new Map(); this.frame(0, 0, 0, 1); }
  // układ lokalny: x wzdłuż frontu, z w głąb działki
  frame(x, z, nx, nz) { this.f = { x, z, nx, nz }; return this; }
  P(x, y, z) { const f = this.f; return [f.x + x * f.nz + z * f.nx, y, f.z - x * f.nx + z * f.nz]; }
  buf(mat, p) {
    const k = mat + '|' + Math.floor(p[0] / CHUNK) + '|' + Math.floor(p[2] / CHUNK);
    let d = this.data.get(k);
    if (!d) this.data.set(k, d = { mat, pos: [], nor: [], uv: [], col: [] });
    return d;
  }
  // punkty już w układzie świata, przeciwnie do ruchu wskazówek patrząc z zewnątrz
  world(mat, pts, col, uv, normals) {
    const d = this.buf(mat, pts[0]), c = rgb(col), [a, b, e] = pts;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    for (let i = 1; i < pts.length - 1; i++) for (const j of [0, i, i + 1]) {
      d.pos.push(...pts[j]); d.nor.push(...(normals ? normals[j] : n)); d.col.push(...c);
      d.uv.push(...(uv ? uv[j] : [pts[j][0] / 8, pts[j][2] / 8]));
    }
  }
  poly(mat, pts, col, uv) { this.world(mat, pts.map((p) => this.P(...p)), col, uv); }
  // płaski prostokąt na ziemi
  flat(mat, x0, z0, x1, z1, col, y = 0) { this.poly(mat, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], col); }
  box(mat, cx, cz, w, h, d, col, o = {}) {
    const { y = 0, top = 'flat', topCol = '#6d6a66', tile = 12, only } = o;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y + h;
    const q = (l) => { const n = Math.max(1, Math.round(l / 3)) / (tile / 3), m = Math.max(1, Math.round(h / 3)) / (tile / 3); return [[0, 0], [n, 0], [n, m], [0, m]]; };
    if (!only || only.includes('f')) this.poly(mat, [[x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]], col, q(w));
    if (!only || only.includes('b')) this.poly(mat, [[x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]], col, q(w));
    if (!only || only.includes('r')) this.poly(mat, [[x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]], col, q(d));
    if (!only || only.includes('l')) this.poly(mat, [[x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]], col, q(d));
    if (top) this.poly(top, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], mat === 'flat' && !o.topCol ? col : topCol);
    if (y > .3 && mat === 'flat') this.poly('flat', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col);
  }
  // dach dwuspadowy, kalenica wzdłuż x (albo z gdy alongZ)
  gable(cx, cz, w, h, d, y, col, wall, o = 0.5, alongZ = false) {
    const V = alongZ ? (a, b, c) => [cx + c, b, cz - a] : (a, b, c) => [cx + a, b, cz + c];
    const [W, D] = alongZ ? [d / 2 + o, w / 2 + o] : [w / 2 + o, d / 2 + o], e = y - o * h / D;
    this.poly('roof', [V(W, e, -D), V(-W, e, -D), V(-W, y + h, 0), V(W, y + h, 0)], col, [[0, 0], [W / 3, 0], [W / 3, 1.5], [0, 1.5]]);
    this.poly('roof', [V(-W, e, D), V(W, e, D), V(W, y + h, 0), V(-W, y + h, 0)], col, [[0, 0], [W / 3, 0], [W / 3, 1.5], [0, 1.5]]);
    const w2 = W - o, d2 = D - o;
    this.poly('flat', [V(w2, y, d2), V(w2, y, -d2), V(w2, y + h, 0)], wall);
    this.poly('flat', [V(-w2, y, -d2), V(-w2, y, d2), V(-w2, y + h, 0)], wall);
  }
  // ostrosłup / dach czterospadowy
  hip(cx, cz, w, h, d, y, col, r = 0) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, t = y + h, a = cx - r, b = cx + r;
    const uv = [[0, 0], [w / 6, 0], [w / 7, 1.5], [w / 14, 1.5]];
    this.poly('roof', [[x1, y, z0], [x0, y, z0], [a, t, cz], [b, t, cz]], col, uv);
    this.poly('roof', [[x0, y, z1], [x1, y, z1], [b, t, cz], [a, t, cz]], col, uv);
    this.poly('roof', [[x1, y, z1], [x1, y, z0], [b, t, cz]], col, uv);
    this.poly('roof', [[x0, y, z0], [x0, y, z1], [a, t, cz]], col, uv);
  }
  // bryła obrotowa z listy [promień, wysokość]
  lathe(mat, cx, cz, prof, col, n = 16, o = {}) {
    const { a0 = 0, a1 = Math.PI * 2, smooth = true } = o;
    for (let j = 1; j < prof.length; j++) {
      const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l;
      for (let i = 0; i < n; i++) {
        const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n;
        const p = (r, y, t) => this.P(cx + Math.cos(t) * r, y, cz - Math.sin(t) * r);
        const N = (t) => { const f = this.f, x = Math.cos(t) * nr, z = -Math.sin(t) * nr; return [x * f.nz + z * f.nx, ny, -x * f.nx + z * f.nz]; };
        const pts = [p(r0, y0, A), p(r0, y0, B), p(r1, y1, B), p(r1, y1, A)], ns = [N(A), N(B), N(B), N(A)];
        const uv = [[i / 2, y0 / 6], [i / 2 + .5, y0 / 6], [i / 2 + .5, y1 / 6], [i / 2, y1 / 6]];
        if (r0 < .001) { pts.splice(0, 1); ns.splice(0, 1); uv.splice(0, 1); } else if (r1 < .001) { pts.splice(3, 1); ns.splice(3, 1); uv.splice(3, 1); }
        this.world(mat, pts, col, uv, smooth ? ns : null);
      }
    }
  }
  cyl(cx, cz, r, y0, y1, col, n = 10, mat = 'flat') { this.lathe(mat, cx, cz, [[r, y0], [r, y1], [0, y1]], col, n); }
  dome(cx, cz, r, y, col, mat = 'flat', sq = 1, n = 20) {
    this.lathe(mat, cx, cz, Array.from({ length: 9 }, (_, i) => [i === 8 ? 0 : Math.cos(i / 8 * Math.PI / 2) * r, y + Math.sin(i / 8 * Math.PI / 2) * r * sq]), col, n);
  }
  // rura po łamanej
  tube(pts, r, col, n = 8, mat = 'flat') {
    const V = pts.map((p) => new THREE.Vector3(...this.P(...p)));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V), pts.length * 5, r, n);
    this.geo(mat, g, col);
  }
  geo(mat, g, col, m) {
    if (m) g.applyMatrix4(m);
    const t = g.index ? g.toNonIndexed() : g, d = this.buf(mat, [t.attributes.position.array[0], 0, t.attributes.position.array[2]]), c = rgb(col);
    for (const [k, a] of [['pos', 'position'], ['nor', 'normal'], ['uv', 'uv']]) { const s = t.attributes[a].array; for (let i = 0; i < s.length; i++) d[k].push(s[i]); }
    for (let i = 0; i < t.attributes.position.count; i++) d.col.push(...c);
  }
  build(scene) {
    for (const d of this.data.values()) {
      const m = this.mats[d.mat], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(d.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.col, 3));
      const mesh = new THREE.Mesh(g, m), u = m.userData;
      mesh.renderOrder = u.order || 0;
      mesh.castShadow = !u.ground && !u.noShadow; mesh.receiveShadow = !u.noShadow;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
    this.data.clear();
  }
}
