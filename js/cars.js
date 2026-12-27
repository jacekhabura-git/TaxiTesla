// Modele pojazdów: przekroje poprzeczne rozciągnięte wzdłuż osi z (przód = +z).
import * as THREE from '../vendor/three.module.min.js';

const col = (c) => new THREE.Color(c);
// sekcje: [z, półszerokość, dół, bok, wierzch, ile wierzch jest węższy]
function loft(sections, power = 1) {
  const pos = [], idx = [], N = 13;
  const ring = ([z, w, y0, y1, y2, k = .8]) => {
    const h = [[0, y0], [w * .86, y0], [w * .985, y0 + .1], [w, (y0 + y1) / 2], [w * .985, y1], [w * (k + .09), y2 - (y2 - y1) * .18], [w * k * .8, y2]];
    const r = h.map(([x, y]) => [x, y, z]); return [...r, [0, y2 + .02 * power, z], ...r.slice(1).reverse().map(([x, y]) => [-x, y, z])];
  };
  const n = ring(sections[0]).length;
  for (const s of sections) for (const p of ring(s)) pos.push(...p);
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c);
  }
  const cap = (i, flip) => { const o = i * n; for (let j = 1; j < n - 1; j++) flip ? idx.push(o, o + j + 1, o + j) : idx.push(o, o + j, o + j + 1); };
  cap(0, true); cap(sections.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // pierścień idzie od dołu przez +x, więc odwracamy trójkąty, gdy normalna wychodzi do środka
  g.computeVertexNormals(); g.userData = { ring: n, flip: false };
  const p = g.attributes.position, q = g.attributes.normal; let s = 0; for (let i = 0; i < p.count; i++) s += p.getX(i) * q.getX(i);
  if (s < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); g.userData.flip = true; }
  return g;
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const wheel = (r, w, x, y, z, seg = 16) => new THREE.CylinderGeometry(r, r, w, seg).rotateZ(Math.PI / 2).translate(x, y, z);

export function merge(parts) {
  const pos = [], nor = [], c = [];
  for (const [g0, color] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, k = col(color), P = g.attributes.position.array, Q = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(Q[i]); }
    for (let i = 0; i < P.length / 3; i++) c.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

export const PAINTS = { 'Biała perła': '#f4f5f6', 'Czerwona': '#b5121b', 'Granatowa': '#17305c', 'Grafit': '#3b3f45', 'Czarna': '#0e1012', 'Żółta taxi': '#f4b400', 'Ciemne srebro': '#5d646a' };

function makeTesla(env) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: '#f4f5f6', metalness: .25, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, envMap: env, envMapIntensity: .9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b0f13', metalness: .2, roughness: .06, clearcoat: 1, envMap: env, envMapIntensity: 1.3 });
  const black = new THREE.MeshStandardMaterial({ color: '#111315', roughness: .7 });
  const add = (geo, m, parent = body) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; parent.add(x); return x; };
  add(loft([
    [-2.36, .8, .44, .8, .97, .86], [-2.3, .86, .34, .82, 1.045, .86], [-2.0, .912, .27, .83, 1.07, .83], [-1.4, .925, .22, .84, 1.04, .82], [-.6, .92, .2, .82, .98, .84], [.3, .92, .2, .8, .96, .84],
    [1.0, .925, .21, .79, .95, .83], [1.5, .92, .24, .77, .885, .8], [1.95, .885, .27, .71, .79, .76], [2.24, .8, .3, .64, .705, .74], [2.37, .66, .36, .56, .62, .74]]), paint);
  add(loft([[-2.02, .60, .86, .95, 1.06, .8], [-1.5, .72, .84, 1.0, 1.235, .74], [-.9, .765, .84, 1.04, 1.385, .72], [-.25, .775, .84, 1.05, 1.445, .72], [.3, .77, .84, 1.03, 1.41, .72], [.85, .755, .84, .97, 1.21, .75], [1.38, .70, .82, .885, .925, .8]]), glass);
  for (const s of [-1, 1]) { // słupki i listwa dachu w kolorze nadwozia
    const c = new THREE.CatmullRomCurve3([[.55, 1.02, -2.02], [.60, 1.21, -1.5], [.605, 1.352, -.9], [.605, 1.408, -.25], [.6, 1.376, .3], [.615, 1.18, .85], [.62, .915, 1.4]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    add(new THREE.TubeGeometry(c, 30, .036, 6), paint);
    add(box(.03, .025, 2.5, .795 * s, .955, -.35), black);
    add(new THREE.SphereGeometry(.13, 12, 8).scale(.9, .62, .75).translate(.985 * s, 1.0, .72), paint);
    add(box(.02, .03, .2, .94 * s, .8, -.25), black); add(box(.02, .03, .2, .94 * s, .8, .62), black);
    add(box(.05, .09, 2.3, .885 * s, .24, 0), black);
    for (const z of [-1.44, 1.43]) add(wheel(.395, .03, .922 * s, .36, z, 28), black);
  }
  add(box(1.3, .13, .06, 0, .4, 2.31), black).name = 'przod'; add(box(1.5, .16, .08, 0, .43, -2.33), black).name = 'tyl'; add(box(1.5, .03, .1, 0, 1.055, -2.24), paint);
  // szachownica taxi
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 32; const cx = cv.getContext('2d'); cx.fillStyle = '#f4b400'; cx.fillRect(0, 0, 512, 32); cx.fillStyle = '#111'; for (let i = 0; i < 32; i++) cx.fillRect(i * 16, (i % 2) * 16, 16, 16);
  const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
  for (const s of [-1, 1]) { const m = add(new THREE.PlaneGeometry(1.9, .12), new THREE.MeshLambertMaterial({ map: ct })); m.name = 'taxi'; m.rotation.y = s * Math.PI / 2; m.position.set(.932 * s, .58, -.02); m.castShadow = false; }
  // kogut TAXI
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 80; const tg = tc.getContext('2d'); tg.fillStyle = '#ffcf1f'; tg.fillRect(0, 0, 256, 80); tg.fillStyle = '#111'; tg.font = '800 66px "Barlow Semi Condensed", sans-serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.fillText('TAXI', 128, 44);
  const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: '#fff', emissiveIntensity: .35 }), side = new THREE.MeshStandardMaterial({ color: '#ffcf1f' });
  const kog = add(new THREE.BoxGeometry(.62, .19, .2), [side, side, side, side, face, face]); kog.position.set(0, 1.56, -.3); kog.name = 'taxi';
  // światła
  const L = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .3 });
  const head = L('#f4f8ff', .5), tail = L('#c4141c', .45), blinkL = L('#ff9a1f', 0), blinkR = L('#ff9a1f', 0);
  for (const s of [-1, 1]) {
    const h = add(box(.36, .055, .2, 0, 0, 0), head); h.position.set(.66 * s, .652, 2.215); h.rotation.set(.3, s * .62, -s * .1);
    const t = add(box(.46, .085, .06, 0, 0, 0), tail); t.position.set(.54 * s, .845, -2.352);
    const bl = s > 0 ? blinkL : blinkR; add(box(.13, .035, .1, .70 * s, .565, 2.27), bl); add(box(.2, .04, .05, .62 * s, .775, -2.35), bl);
  }
  const plate = document.createElement('canvas'); plate.width = 256; plate.height = 56; const pg = plate.getContext('2d'); pg.fillStyle = '#fff'; pg.fillRect(0, 0, 256, 56); pg.fillStyle = '#143f9b'; pg.fillRect(0, 0, 26, 56); pg.fillStyle = '#111'; pg.font = '700 46px Barlow, sans-serif'; pg.textBaseline = 'middle'; pg.fillText('KR 7ESLA', 42, 31);
  const pt = new THREE.CanvasTexture(plate); pt.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.MeshLambertMaterial({ map: pt });
  const p1 = add(new THREE.PlaneGeometry(.52, .115), pm); p1.position.set(0, .66, -2.375); p1.rotation.y = Math.PI; const p2 = add(new THREE.PlaneGeometry(.52, .115), pm); p2.position.set(0, .44, 2.375);
  // koła
  const tyre = new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .85 }), rim = new THREE.MeshStandardMaterial({ color: '#8d9399', metalness: .8, roughness: .35, envMap: env });
  const wheels = [];
  for (const [x, z] of [[.825, 1.43], [-.825, 1.43], [.825, -1.44], [-.825, -1.44]]) {
    const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x, .345, z); st.add(sp); g.add(st);
    add(wheel(.345, .24, 0, 0, 0, 24), tyre, sp); const o = Math.sign(x) * .118; add(wheel(.235, .02, o, 0, 0, 20), rim, sp);
    for (let i = 0; i < 5; i++) { const s = add(new THREE.BoxGeometry(.015, .2, .045), tyre, sp); const a = i / 5 * Math.PI * 2; s.position.set(o + Math.sign(x) * .012, Math.cos(a) * .13, Math.sin(a) * .13); s.rotation.x = a; }
    wheels.push({ st, sp, front: z > 0 });
  }
  return { taxi: body.children.filter((m) => m.name === 'taxi'), group: g, body, wheels, paint, head, tail, blinkL, blinkR, sign: face, mats: [glass, rim] };
}

// Pojazdy w ruchu: jeden zlany model na typ, kolor nadwozia z instancji
const W = '#ffffff', G = '#33444f', B = '#1d2023', H = '#fff6d8', R = '#c81e1e', RIM = '#8b9095';
const wheels = (x, zs, r = .33) => zs.flatMap((z) => [-1, 1].flatMap((s) => [[wheel(r, .24, x * s, r, z, 12), B], [wheel(r * .62, .02, (x + .125) * s, r, z, 10), RIM]]));
const lights = (w, yf, zf, yr, zr) => [-1, 1].flatMap((s) => [[box(.32, .13, .08, w * s, yf, zf), H], [box(.26, .16, .08, w * s, yr, zr), R]]);
export const TYPES = {
  hatch: { len: 4.1, hw: .9, geo: () => merge([
    [loft([[-2.0, .74, .4, .8, 1.0, .85], [-1.85, .86, .28, .85, 1.02, .85], [0, .88, .22, .84, 1.0, .85], [1.0, .88, .24, .82, .97, .82], [1.75, .84, .28, .72, .84, .8], [2.02, .66, .36, .62, .7, .75]]), W],
    [loft([[-1.96, .66, .9, 1.05, 1.18, .82], [-1.5, .74, .9, 1.15, 1.45, .8], [-.2, .76, .9, 1.15, 1.5, .8], [.45, .74, .9, 1.08, 1.36, .8], [1.15, .7, .88, .95, .99, .8]]), G], [box(.94, .04, 1.35, 0, 1.5, -.75), W], ...wheels(.77, [-1.25, 1.28]), ...lights(.6, .68, 1.93, .86, -1.97)]) },
  sedan: { len: 4.7, hw: .92, geo: () => merge([
    [loft([[-2.32, .74, .42, .8, .95, .85], [-2.1, .87, .3, .84, 1.0, .85], [-.5, .9, .22, .84, .98, .85], [1.0, .9, .22, .82, .95, .82], [2.0, .85, .28, .72, .83, .8], [2.34, .66, .36, .6, .68, .75]]), W],
    [loft([[-1.75, .66, .9, .97, 1.02, .82], [-1.05, .74, .9, 1.1, 1.38, .8], [-.1, .76, .9, 1.12, 1.44, .8], [.5, .74, .9, 1.06, 1.3, .8], [1.25, .7, .88, .93, .97, .8]]), G], [box(.92, .04, 1.05, 0, 1.435, -.5), W], ...wheels(.79, [-1.42, 1.42]), ...lights(.62, .66, 2.24, .84, -2.27)]) },
  suv: { len: 4.6, hw: .97, geo: () => merge([
    [loft([[-2.25, .82, .5, .95, 1.14, .86], [-2.1, .93, .38, 1.0, 1.18, .86], [0, .95, .3, .98, 1.14, .86], [1.1, .95, .3, .95, 1.12, .84], [2.0, .9, .36, .9, 1.02, .82], [2.28, .74, .44, .78, .86, .8]]), W],
    [loft([[-2.2, .74, 1.05, 1.25, 1.42, .84], [-1.8, .81, 1.05, 1.35, 1.68, .82], [-.1, .82, 1.05, 1.35, 1.74, .82], [.5, .8, 1.05, 1.25, 1.55, .82], [1.2, .76, 1.02, 1.1, 1.15, .82]]), G], [box(1.04, .05, 1.8, 0, 1.735, -.9), W], ...wheels(.84, [-1.38, 1.4], .38), ...lights(.68, .86, 2.18, 1.0, -2.22)]) },
  van: { len: 5.4, hw: 1.02, geo: () => merge([
    [loft([[-2.68, .96, .4, 1.6, 2.3, .9], [-2.5, 1.0, .32, 1.7, 2.36, .9], [.9, 1.0, .3, 1.7, 2.36, .9], [1.35, .98, .3, 1.5, 2.1, .86], [2.0, .95, .32, 1.0, 1.24, .84], [2.6, .82, .38, .78, .92, .8]]), W],
    [loft([[1.15, .9, 1.35, 1.7, 2.16, .84], [1.5, .88, 1.3, 1.55, 1.98, .84], [2.12, .82, 1.1, 1.18, 1.26, .84]]), G], ...[-1, 1].map((s) => [box(.03, .55, .9, .995 * s, 1.55, .85), G]), ...wheels(.88, [-1.7, 1.75], .36), ...lights(.7, .82, 2.5, 1.0, -2.66)]) },
  bus: { len: 11.4, hw: 1.28, geo: () => merge([
    [box(2.5, 1.05, 11.3, 0, .85, 0), '#1c5fb0'], [box(2.5, .32, 11.3, 0, 1.52, 0), W], [box(2.46, 1.15, 11.2, 0, 2.2, 0), G], [box(2.5, .42, 11.3, 0, 2.95, 0), W], [box(1.8, .3, 6, 0, 3.28, -1), W],
    ...[-4.6, -2.6, -.6, 1.4, 3.4].flatMap((z) => [-1, 1].map((s) => [box(.05, 1.15, .14, 1.24 * s, 2.2, z), '#1c5fb0'])), [box(1.5, .26, .06, 0, 2.93, 5.66), '#ffb13d'], [box(2.2, 1.3, .06, 0, 2.1, 5.64), G],
    ...wheels(1.16, [-3.3, 3.7], .48), ...lights(.95, .75, 5.66, .95, -5.66)]) },
};
// Kolor z instancji barwi tylko nadwozie (białe wierzchołki). Szyby, koła i lampy zachowują swój, a lampy świecą po zmroku.
export const carLight = { value: 0 };
export function carMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.patch = (s) => {
    s.uniforms.carLight = carLight;
    s.vertexShader = 'varying float carGlow;\n' + s.vertexShader.replace('#include <color_vertex>', `vColor=color; carGlow=color.r>.99&&color.g>.8&&color.b<.95?1.:color.r>.5&&color.g<.03?.75:0.;
      #ifdef USE_INSTANCING_COLOR
        if(min(color.g,color.b)>.99) vColor=instanceColor;
      #endif`);
    s.fragmentShader = 'varying float carGlow; uniform float carLight;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor*carGlow*(.12+carLight*1.6);');
  };
  m.onBeforeCompile = m.userData.patch; m.customProgramCacheKey = () => 'car'; return m;
}
// ten sam model w jednym kolorze, bez instancji
export function painted(type, color) { const g = TYPES[type].geo(), a = g.attributes.color.array, c = new THREE.Color(color); for (let i = 0; i < a.length; i += 3) if (Math.min(a[i], a[i + 1], a[i + 2]) > .99) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } return g; }
export const CAR_COLORS = ['#e9eaec', '#c8ccd0', '#7d8388', '#565d64', '#8f1f24', '#23456f', '#2f5e47', '#b98a3a', '#dfe3e6', '#5b7f9b'];

// Pojazdy do wyboru w garażu. need: cargo = kursy z meblami, group = kursy grupowe.
export const VEHICLES = {
  tesla: { name: 'Tesla', desc: 'Szybka i cicha. Do zwykłych kursów.', price: 0, phys: { len: 4.7, hw: .95, wb: 2.85, top: 44, base: 1, comfort: 1, use: 1, h: 1.45 } },
  van: { name: 'Dostawczy', desc: 'Mieści szafy i kanapy. Kursy z meblami.', price: 0, fuel: 1, cargo: 1, phys: { len: 5.4, hw: 1.02, wb: 3.45, top: 34, base: .78, comfort: 1.1, use: 1.25, h: 2.4 } },
  skoda: { name: 'Škoda kombi', desc: 'Ciemnosrebrna, z wielkim bagażnikiem. Dobra do handlu.', price: 0, fuel: 1, paint: 'Ciemne srebro', phys: { len: 4.85, hw: .94, wb: 2.85, top: 41, base: .92, comfort: .85, use: 1.05, h: 1.5 } },
  klasyk: { name: 'Mały klasyk', desc: 'Wolny, ale napiwki większe o połowę.', price: 300, fuel: 1, tip: 1.5, phys: { len: 3.1, hw: .72, wb: 1.9, top: 27, base: .62, comfort: 1.25, use: .7, h: 1.35 } },
  suv: { name: 'Rodzinny SUV', desc: 'Miękki. Pasażerowie mniej czują dziury i hamowanie.', price: 600, fuel: 1, phys: { len: 4.6, hw: .98, wb: 2.8, top: 42, base: 1.05, comfort: .6, use: 1.15, h: 1.75 } },
  bus: { name: 'Mikrobus', desc: 'Osiem miejsc. Kursy grupowe płacą więcej.', price: 900, fuel: 1, group: 1, phys: { len: 5.6, hw: 1.03, wb: 3.5, top: 36, base: .85, comfort: .95, use: 1.3, h: 2.35 } },
};
const SPEC = {
  skoda: { body: [[-2.42, .82, .42, .86, 1.0, .88], [-2.3, .9, .3, .9, 1.04, .88], [-1.5, .935, .22, .9, 1.02, .86], [-.4, .935, .2, .88, .99, .86], [.8, .935, .21, .86, .97, .84], [1.35, .925, .24, .83, .93, .82], [1.95, .89, .27, .77, .85, .8], [2.28, .8, .32, .68, .76, .8], [2.42, .68, .38, .6, .68, .82]], glass: [[-2.32, .69, .92, 1.0, 1.1, .84], [-1.98, .755, .92, 1.1, 1.4, .8], [-1.1, .785, .92, 1.12, 1.49, .78], [-.2, .79, .92, 1.11, 1.5, .78], [.35, .775, .9, 1.07, 1.41, .78], [.9, .755, .9, 1.0, 1.2, .8], [1.4, .7, .86, .92, .96, .82]], roof: [.98, 1.485, -.95, 1.95], wheels: [-1.42, 1.43], r: .35, wx: .82, lamp: [.62, .72, 2.29, .86, .42], tail: [.63, .92, -2.4, .4, .12], sign: [1.62, -.35], plate: [-2.44, .62, 2.47, .42], wagon: 1 },
  van: { body: [[-2.68, .98, .4, 1.6, 2.32, .92], [-2.56, 1.01, .32, 1.72, 2.38, .92], [.85, 1.01, .3, 1.72, 2.38, .92], [1.35, .98, .3, 1.5, 2.12, .88], [2.0, .96, .32, 1.02, 1.25, .86], [2.45, .9, .36, .88, 1.05, .84], [2.68, .76, .42, .74, .82, .82]], glass: [[1.12, .9, 1.35, 1.7, 2.2, .85], [1.5, .885, 1.3, 1.55, 2.0, .85], [2.14, .83, 1.12, 1.2, 1.28, .85]], side: [[.5, 1.55, .85, .95]], wheels: [-1.7, 1.75], r: .37, wx: .9, lamp: [.72, .85, 2.52, .82, .5], tail: [.86, 1.15, -2.67, .16, .5], sign: [2.5, .55], plate: [-2.7, .62, 2.69, .5], doors: 1 },
  bus: { body: [[-2.78, .98, .4, 1.5, 2.26, .9], [-2.66, 1.02, .32, 1.62, 2.33, .9], [1.2, 1.02, .3, 1.62, 2.33, .9], [1.7, .99, .3, 1.4, 2.0, .87], [2.25, .96, .32, 1.0, 1.2, .86], [2.6, .88, .36, .84, .98, .84], [2.8, .74, .42, .7, .78, .82]], glass: [[1.4, .91, 1.32, 1.65, 2.16, .85], [1.78, .89, 1.28, 1.5, 1.94, .85], [2.36, .83, 1.08, 1.16, 1.23, .85]], side: [[.62, 1.52, 1.0, .95], [.62, 1.52, .0, .9], [.62, 1.52, -1.0, .95], [.62, 1.52, -2.0, .9]], rear: [1.5, .62, 1.55], wheels: [-1.75, 1.8], r: .37, wx: .91, lamp: [.7, .82, 2.64, .8, .5], tail: [.88, 1.05, -2.77, .16, .5], sign: [2.45, .7], plate: [-2.8, .62, 2.81, .5] },
  suv: { body: [[-2.28, .86, .5, .95, 1.12, .87], [-2.16, .94, .38, 1.0, 1.18, .87], [0, .97, .3, .98, 1.14, .87], [1.1, .97, .3, .95, 1.12, .85], [2.0, .93, .36, .9, 1.02, .83], [2.28, .78, .44, .78, .86, .8]], glass: [[-2.2, .74, 1.05, 1.25, 1.42, .84], [-1.8, .82, 1.05, 1.35, 1.7, .82], [-.1, .83, 1.05, 1.35, 1.76, .82], [.5, .81, 1.05, 1.25, 1.56, .82], [1.25, .77, 1.02, 1.1, 1.15, .82]], roof: [1.06, 1.75, -.9, 1.9], wheels: [-1.38, 1.42], r: .39, wx: .86, lamp: [.7, .86, 2.19, .8, .36], tail: [.68, 1.0, -2.27, .4, .1], sign: [1.87, -.5], plate: [-2.3, .72, 2.3, .55] },
  klasyk: { body: [[-1.54, .58, .36, .68, .84, .82], [-1.42, .67, .27, .72, .9, .82], [-.8, .7, .2, .74, .88, .84], [.5, .7, .2, .73, .86, .84], [1.2, .67, .25, .66, .78, .82], [1.54, .54, .34, .56, .64, .8]], glass: [[-1.32, .52, .8, .86, .92, .82], [-.92, .6, .8, .98, 1.26, .82], [-.2, .615, .8, 1.0, 1.32, .84], [.28, .6, .8, .96, 1.24, .82], [.74, .56, .78, .83, .88, .82]], roof: [.8, 1.31, -.42, .95], wheels: [-.93, .97], r: .27, wx: .6, lamp: [.46, .58, 1.46, .2, .2], tail: [.52, .66, -1.52, .13, .2], sign: [1.43, -.3], plate: [-1.56, .5, 1.56, .36], bumper: 1, round: 1 },
};
export function makeVehicle(id, env) {
  if (id === 'tesla') return makeTesla(env);
  const t = makeTesla(env), S = SPEC[id], g = new THREE.Group(), body = new THREE.Group(), glass = t.mats[0], rim = t.mats[1], dark = new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .8 }), chrome = new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: .8, roughness: .25, envMap: env }); g.add(body);
  const add = (geo, m, to = body) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; to.add(x); return x; };
  add(loft(S.body), t.paint); add(loft(S.glass), glass); if (S.roof) add(box(S.roof[0], .05, S.roof[3], 0, S.roof[1], S.roof[2]), t.paint);
  const w0 = Math.max(...S.body.map((q) => q[1]));
  for (const s of [-1, 1]) {
    for (const [h, y, z, l] of S.side || []) add(box(.03, h, l, (w0 - .01) * s, y, z), glass);
    for (const z of S.wheels) add(wheel(S.r * 1.14, .03, (w0 - .005) * s, S.r * 1.03, z, 24), dark);
    add(new THREE.SphereGeometry(.13, 10, 8).scale(.7, id === 'van' || id === 'bus' ? 1.3 : .7, .6).translate((w0 + .1) * s, S.glass[S.glass.length - 1][3] + .12, S.glass[S.glass.length - 1][0] - .45), id === 'klasyk' ? chrome : dark);
    const [lx, ly, lz, lw, tilt] = S.lamp; if (S.round) add(new THREE.CylinderGeometry(.12, .12, .1, 18).rotateX(Math.PI / 2).translate(lx * s, ly, lz), t.head); else { const h = add(box(lw * .45, .15, .12, 0, 0, 0), t.head); h.position.set(lx * s, ly, lz); h.rotation.y = s * tilt; }
    const [tx, ty, tz, tw, th] = S.tail; add(box(tw, S.round ? .16 : th * .7 + .06, .06, tx * s, ty, tz), t.tail); const bl = s > 0 ? t.blinkL : t.blinkR; add(box(.12, .06, .06, lx * s, ly - .17, lz + .02), bl); add(box(tw * .8, .07, .06, tx * s, ty - (S.round ? .13 : .27), tz - .005), bl);
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const q = c.getContext('2d'); q.fillStyle = '#f4b400'; q.fillRect(0, 0, 256, 32); q.fillStyle = '#111'; for (let i = 0; i < 16; i++) q.fillRect(i * 16, (i % 2) * 16, 16, 16); const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; const L = (S.wheels[1] - S.wheels[0]) - S.r * 2.6, m = add(new THREE.PlaneGeometry(L, .13), new THREE.MeshLambertMaterial({ map: ct })); m.name = 'taxi'; m.rotation.y = s * Math.PI / 2; m.position.set((w0 + .004) * s, S.round ? .5 : .78, (S.wheels[0] + S.wheels[1]) / 2); m.castShadow = false;
  }
  const back = S.body[0], front = S.body[S.body.length - 1]; add(box(back[1] * 1.9, S.bumper ? .09 : .2, .12, 0, .42, back[0] - .02), S.bumper ? chrome : dark).name = 'tyl'; add(box(front[1] * 1.9, S.bumper ? .09 : .2, .14, 0, .4, front[0] - .03), S.bumper ? chrome : dark).name = 'przod';
  if (S.doors) { add(box(.025, 1.75, .02, 0, 1.35, -2.69), dark); for (const s of [-1, 1]) add(box(.06, .2, .04, .12 * s, 1.2, -2.7), dark); } if (S.rear) add(box(S.rear[0], S.rear[1], .04, 0, S.rear[2], -2.78), glass);
  if (S.wagon) { // relingi, chromowana listwa pod oknami, osłona chłodnicy z pionowymi żeberkami i spojler
    for (const s of [-1, 1]) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.6, 1.42, -1.95], [.6, 1.55, -1.75], [.6, 1.57, -.8], [.6, 1.545, .05], [.6, 1.44, .2]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), 24, .022, 6), chrome); add(box(.02, .025, 2.9, .8 * s, .965, -.45), chrome); for (const z of [-1.02, -.02, .74]) add(box(.03, .42, .055, .755 * s, 1.16, z, 0), dark); for (const z of [-.3, .7]) add(box(.02, .03, .2, .945 * s, .83, z), chrome); }
    add(box(.86, .24, .06, 0, .66, 2.42), dark); add(box(.92, .03, .07, 0, .79, 2.4), chrome); for (let i = -6; i <= 6; i++) add(box(.014, .2, .02, i * .064, .66, 2.455), chrome); add(box(1.1, .04, .26, 0, 1.45, -2.05), t.paint); add(box(1.2, .03, .04, 0, .8, -2.44), chrome);
  }
  const side = new THREE.MeshStandardMaterial({ color: '#ffcf1f' }), k = add(new THREE.BoxGeometry(.62, .19, .2), [side, side, side, side, t.sign, t.sign]); k.position.set(0, S.sign[0], S.sign[1]); k.name = 'taxi';
  const pm = t.body.children.find((m) => m.geometry.parameters?.width === .52).material; for (const [y, z, r] of [[S.plate[1], S.plate[0] - .085, Math.PI], [S.plate[3], S.plate[2] + .055, 0]]) { const m = add(new THREE.PlaneGeometry(.52, .115), pm); m.position.set(0, y, z); m.rotation.y = r; }
  const wheels = []; for (const z of S.wheels) for (const s of [-1, 1]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(S.wx * s, S.r, z); st.add(sp); g.add(st); add(wheel(S.r, .23, 0, 0, 0, 22), dark, sp); add(wheel(S.r * .62, .02, .115 * s, 0, 0, 16), id === 'klasyk' ? chrome : rim, sp); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, q = add(new THREE.BoxGeometry(.015, S.r * .42, .05), dark, sp); q.position.set(.125 * s, Math.cos(a) * S.r * .34, Math.sin(a) * S.r * .34); q.rotation.x = a; } wheels.push({ st, sp, front: z > 0, r: S.r }); }
  return { ...t, taxi: body.children.filter((m) => m.name === 'taxi'), group: g, body, wheels };
}

// Laweta pomocy drogowej. Długość 8,4 m, przód = +z.
export function makeTruck() {
  const g = new THREE.Group(), O = '#ef7d1a', Y = '#f4b400', add = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; g.add(x); return x; };
  const stripes = Array.from({ length: 9 }, (_, i) => [-1, 1].map((s) => [box(.03, .16, .3, 1.17 * s, .98, -3.7 + i * .6), i % 2 ? '#ffffff' : '#c81e1e'])).flat();
  add(merge([[box(.9, .26, 7.6, 0, .62, -.2), B], [box(2.3, .14, 5.7, 0, .98, -1.3), '#59636b'], ...[-1, 1].map((s) => [box(.07, .22, 5.7, 1.13 * s, 1.0, -1.3), Y]), ...stripes, [box(2.2, .08, 1.3, 0, .74, -4.5, -.32), '#59636b'], [box(2.2, 1.0, .1, 0, 1.55, 1.6), Y], [box(.5, .5, .5, 0, 1.3, 1.2), B],
    [loft([[1.75, 1.08, .5, 1.6, 2.42, .93], [2.9, 1.1, .5, 1.6, 2.46, .93], [3.5, 1.08, .5, 1.45, 2.0, .92], [3.95, 1.04, .5, 1.2, 1.4, .92], [4.15, .96, .55, 1.0, 1.15, .9]]), O], [loft([[2.95, 1.0, 1.5, 1.72, 2.36, .9], [3.52, .99, 1.42, 1.56, 2.03, .9], [3.98, .95, 1.26, 1.32, 1.44, .9]]), G], ...[-1, 1].map((s) => [box(.03, .56, .95, 1.095 * s, 1.72, 2.45), G]), [box(2.1, .26, .14, 0, .56, 4.16), B],
    ...wheels(.98, [-2.9, -1.9, 2.9], .45), ...[-1, 1].flatMap((s) => [[box(.34, .18, .08, .78 * s, .92, 4.13), H], [box(.3, .14, .06, .9 * s, .72, -4.02), R]])]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const lamps = [-1, 1].map((s) => add(new THREE.CylinderGeometry(.13, .15, .2, 12).translate(.6 * s, 2.56, 2.3), new THREE.MeshStandardMaterial({ color: '#ff9a1f', emissive: '#ff8a00', emissiveIntensity: .3 })));
  return { group: g, lamps, len: 8.4 };
}
