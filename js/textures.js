// Wszystkie tekstury powstają w kodzie, na elementach canvas.
import * as THREE from '../vendor/three.module.min.js';
import { mulberry } from './roads.js';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, repeat = true) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
function noise(g, w, h, n, a, rnd, dark = '0,0,0', light = '255,255,255') {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? dark : light},${rnd() * a})`; const s = 1 + rnd() * 2.5; g.fillRect(rnd() * w, rnd() * h, s, s); }
}

// Elewacje: kafel 12 x 12 m = 4 osie okien x 4 kondygnacje. Druga warstwa to światło w oknach nocą.
function facade(kind) {
  const S = 512, [c, g] = canvas(S), [l, k] = canvas(S), r = mulberry(kind.length * 77 + kind.charCodeAt(0)), u = S / 4;
  const warm = ['#ffd89a', '#ffe9bf', '#ffc676', '#cfe2ff'];
  k.fillStyle = '#000'; k.fillRect(0, 0, S, S);
  g.fillStyle = { old: '#fff', blok: '#f4f3ef', house: '#fff', office: '#8fa6b5', hall: '#fff', stone: '#e9e2d4', glass: '#a9c3d0' }[kind]; g.fillRect(0, 0, S, S);
  if (kind !== 'office' && kind !== 'glass') noise(g, S, S, 2600, .07, r);
  const pane = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w * .6, y + h); gr.addColorStop(0, '#5d7688'); gr.addColorStop(.5, '#34454f'); gr.addColorStop(1, '#4d6473');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (r() < .45) { k.fillStyle = warm[r() * 4 | 0]; k.globalAlpha = .55 + r() * .45; k.fillRect(x, y, w, h); k.globalAlpha = 1; }
    else if (r() < .4) { g.fillStyle = 'rgba(235,230,215,.55)'; g.fillRect(x, y, w, h * (.3 + r() * .5)); }
  };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * u, y = j * u;
    if (kind === 'old') {
      g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, y + u - 7, u, 7); g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(x, y + u - 12, u, 5);
      g.fillStyle = '#fbf7ee'; g.fillRect(x + 33, y + 22, 62, 88); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 30, y + 110, 68, 5);
      g.fillStyle = '#fbf7ee'; g.fillRect(x + 28, y + 15, 72, 8); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 30, y + 23, 68, 3);
      pane(x + 40, y + 29, 48, 78); g.fillStyle = '#f4eee0'; g.fillRect(x + 62, y + 29, 4, 78); g.fillRect(x + 40, y + 54, 48, 4);
    } else if (kind === 'blok') {
      g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y + u - 2, u, 2); if (i % 2 === 0) g.fillRect(x, y, 2, u);
      if (i % 2) { // loggia
        g.fillStyle = '#59636b'; g.fillRect(x + 10, y + 14, 108, 98); pane(x + 18, y + 24, 44, 82); pane(x + 68, y + 24, 40, 50);
        g.fillStyle = ['#d8dde0', '#c9d6dc', '#e2d7c4'][r() * 3 | 0]; g.fillRect(x + 6, y + 72, 116, 44); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 6, y + 116, 116, 4);
      } else { g.fillStyle = '#fff'; g.fillRect(x + 22, y + 26, 84, 66); pane(x + 27, y + 31, 48, 56); pane(x + 79, y + 31, 22, 56); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 20, y + 92, 88, 4); }
    } else if (kind === 'house') {
      if ((i + j) % 2 === 0) { g.fillStyle = '#fff'; g.fillRect(x + 28, y + 26, 72, 66); pane(x + 34, y + 32, 27, 54); pane(x + 67, y + 32, 27, 54); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 24, y + 92, 80, 5); }
    } else if (kind === 'office' || kind === 'glass') {
      for (let q = 0; q < 2; q++) {
        const b = kind === 'glass' ? 175 + r() * 55 : 115 + r() * 60; g.fillStyle = kind === 'glass' ? `rgb(${b * .75},${b * 1.02},${b * 1.12})` : `rgb(${b * .55},${b * .75},${b * .9})`;
        g.fillRect(x + q * u / 2 + 3, y + 4, u / 2 - 6, u - (kind === 'office' ? 30 : 8));
        if (r() < .5) { k.fillStyle = r() < .7 ? '#f4f1e2' : '#ffdca0'; k.globalAlpha = .35 + r() * .5; k.fillRect(x + q * u / 2 + 3, y + 4, u / 2 - 6, u - 30); k.globalAlpha = 1; }
      }
      if (kind === 'office') { g.fillStyle = '#d5dade'; g.fillRect(x, y + u - 24, u, 22); }
    } else if (kind === 'hall') { g.fillStyle = 'rgba(0,0,0,.09)'; for (let q = 0; q < 8; q++) g.fillRect(x + q * 16, y, 3, u); }
    else if (kind === 'stone') {
      g.strokeStyle = 'rgba(90,75,55,.28)'; g.lineWidth = 2;
      for (let q = 0; q < 4; q++) { g.strokeRect(x + (q % 2) * 32, y + q * 32, 64, 32); g.strokeRect(x + 64 + (q % 2) * 32, y + q * 32, 64, 32); }
    }
  }
  return { map: tex(c), emissiveMap: tex(l) };
}

export function makeMaterials() {
  const r = mulberry(5), L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const [ac, ag] = canvas(256); ag.fillStyle = '#fff'; ag.fillRect(0, 0, 256, 256); noise(ag, 256, 256, 9000, .07, r);
  ag.strokeStyle = 'rgba(0,0,0,.07)'; ag.lineWidth = 1.5; ag.beginPath(); ag.moveTo(20, 0); ag.bezierCurveTo(60, 90, 10, 160, 70, 256); ag.stroke();
  const [pc, pg] = canvas(256); pg.fillStyle = '#fff'; pg.fillRect(0, 0, 256, 256); noise(pg, 256, 256, 4000, .1, r);
  pg.strokeStyle = 'rgba(0,0,0,.1)'; pg.lineWidth = 2; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) pg.strokeRect(i * 16, j * 16, 16, 16);
  const [rc, rg] = canvas(128); rg.fillStyle = '#fff'; rg.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { rg.fillStyle = `rgba(0,0,0,${.04 + r() * .16})`; rg.fillRect(i * 16, j * 16, 15, 13); rg.fillStyle = 'rgba(0,0,0,.28)'; rg.fillRect(i * 16, j * 16 + 13, 16, 3); }
  const [gc, gg] = canvas(512); gg.fillStyle = '#fff'; gg.fillRect(0, 0, 512, 512); noise(gg, 512, 512, 26000, .08, r);
  for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, q = 30 + r() * 60, a = gg.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, `rgba(${r() < .5 ? '90,80,20' : '255,255,220'},.13)`); a.addColorStop(1, 'rgba(0,0,0,0)'); gg.fillStyle = a; gg.fillRect(0, 0, 512, 512); }
  const ground = (order, map, o = {}) => { const m = L({ map, depthWrite: false, ...o }); m.userData = { ground: 1, order }; return m; };
  const mats = {
    grass: ground(-10, tex(gc)), patch: ground(-8, tex(gc)), paving: ground(-7, tex(pc)), walk: ground(-6, tex(pc)), road: ground(-5, tex(ac)),
    mark: ground(-4, null), water: ground(-9, null),
    flat: L({}), roof: L({ map: tex(rc) }),
  };
  for (const k of ['old', 'blok', 'house', 'office', 'hall', 'stone', 'glass']) mats[k] = L({ ...facade(k), emissive: 0xffffff, emissiveIntensity: 0 });
  mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true }); mats.glow.userData = { noShadow: 1 };
  mats.lit = L({ emissive: 0xffffff, emissiveIntensity: 0 });
  return mats;
}

// Wspólny atlas szyldów: 512 x 128 na szyld
export class Signs {
  constructor(font) { [this.c, this.g] = canvas(2048, 4096); this.i = 0; this.font = font; this.seen = {}; }
  add(text, { bg = '#fff', fg = '#111', border, accent, lines, size = 78, weight = 800, icon } = {}) {
    const id = JSON.stringify([text, bg, fg, lines]); if (this.seen[id]) return this.seen[id];
    const i = this.i++, x = (i % 4) * 512, y = Math.floor(i / 4) * 128, g = this.g;
    g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip();
    g.fillStyle = bg; g.fillRect(x, y, 512, 128);
    if (accent) { g.fillStyle = accent; g.fillRect(x, y + 108, 512, 20); }
    if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(x + 9, y + 9, 494, 110); }
    g.fillStyle = fg; g.textBaseline = 'middle';
    if (icon) icon(g, x, y);
    const L = lines || [text]; g.textAlign = lines ? 'left' : 'center';
    L.forEach((t, k) => { let s = lines ? 48 : size; do { g.font = `${weight} ${s}px ${this.font}`; s -= 3; } while (g.measureText(t).width > (icon ? 370 : 460)); g.fillText(t, lines ? x + 26 : x + 256 + (icon ? 50 : 0), y + (lines ? 36 + k * 56 : accent ? 57 : 67)); });
    g.restore();
    const u0 = (x + 2) / 2048, u1 = (x + 510) / 2048, v1 = 1 - (y + 2) / 4096, v0 = 1 - (y + 126) / 4096;
    return (this.seen[id] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  material() { const m = new THREE.MeshBasicMaterial({ map: tex(this.c, false), vertexColors: true }); m.userData = { noShadow: 1 }; return m; }
}
