// Budynki charakterystyczne. Układ działki: x w poprzek (dodatnie = po lewej, patrząc z ulicy), z w głąb od ulicy.
const M = { white: '#f2f1ec', grey: '#9aa0a5', dark: '#33383d', asphalt: '#8b8d90', glassc: '#dfeef5' };

export function buildPlace(p, k) {
  const { b, sign, pylon, solid, park, tree, person } = k, w = p.w, d = p.d;
  b.frame(p.fx, p.fz, p.nx, p.nz);
  const lot = (col = M.asphalt, mat = 'paving') => b.flat(mat, -w / 2, -2.2, w / 2, d, col);
  const box = (mat, x, z, bw, h, bd, col, o) => { b.box(mat, x, z, bw, h, bd, col, o); if (!(o && o.y > 1.5) && !(o && o.ghost)) solid(x, z, bw, bd); };
  const doors = (x, z, bw = 6, h = 3) => b.box('flat', x, z, bw, h, .5, '#23313a', { topCol: '#ccc' });
  const band = (x, z, bw, bd, y, h, col) => b.box('flat', x, z, bw + .5, h, bd + .5, col, { y });
  const rows = (z, n, from = -w / 2 + 6, to = w / 2 - 6) => park(from, to, z, n);

  const K = {
    ikea() {
      lot(); rows(16, .75); rows(32, .6);
      box('hall', 0, 74, 104, 15, 54, '#0058a3', { topCol: '#c9ced2' });
      box('flat', 26, 45, 26, 11, 6, '#ffcc00'); doors(26, 41.8, 12, 4);
      sign(-20, 8.5, 46.8, 34, 9, 'IKEA', { bg: '#ffcc00', fg: '#0058a3', size: 112 });
      sign(26, 8, 41.9, 20, 2.6, 'Wejście', { bg: '#ffcc00', fg: '#0058a3' });
      pylon(-w / 2 + 5, 5, 17, 'IKEA', { bg: '#ffcc00', fg: '#0058a3', size: 112 }, 11, 5);
      b.box('flat', 48, 44, 9, 3, 5, '#0058a3'); solid(48, 44, 9, 5);
    },
    obi() {
      lot(); rows(14, .7); rows(29, .5);
      box('hall', 0, 56, 80, 10, 40, '#f4f1ea', { topCol: '#bdbdb8' }); band(0, 56, 80, 40, 7.4, 2.8, '#f07d00');
      sign(0, 8.8, 35.5, 22, 5.2, 'OBI', { bg: '#f07d00', fg: '#fff', size: 116 }); doors(0, 35.8, 10, 4);
      box('flat', -33, 32, 12, 4, 8, '#9ccf9a'); for (let i = 0; i < 6; i++) tree(-38 + i * 2.4, 26, .35);
      pylon(w / 2 - 5, 4, 13, 'OBI', { bg: '#f07d00', fg: '#fff', size: 116 }, 8, 4);
    },
    mall() {
      lot(); rows(14, .7); rows(29, .55);
      box('hall', -30, 60, 54, 15, 42, '#e9e4dc'); box('hall', 32, 60, 50, 12, 42, '#5d5148');
      box('glass', 2, 52, 24, 18, 34, '#cfe8f2'); doors(2, 34.8, 12, 4);
      band(-30, 60, 54, 42, 12, 1.2, '#8a2a7c');
      sign(-30, 9, 38.6, 40, 6, 'Galeria Bronowice', { bg: '#8a2a7c', fg: '#fff' });
      sign(32, 8, 38.8, 24, 5, 'Moda · Kawa · Dom', { bg: '#f2ece2', fg: '#5d2a55', weight: 700 });
      pylon(w / 2 - 6, 4, 16, 'Bronowice', { bg: '#8a2a7c', fg: '#fff' }, 13, 4);
    },
    m1() {
      lot(); rows(14, .7); rows(30, .6);
      box('hall', 0, 66, 116, 12, 48, '#f3efe6'); band(0, 66, 116, 48, 9, 2.6, '#d22630');
      box('glass', 0, 42, 22, 15, 12, '#d6edf6'); b.dome(0, 42, 9, 15, '#bfe0ec', 'glass', .7); doors(0, 35.8, 10, 4);
      sign(0, 12, 35.6, 12, 6, 'M1', { bg: '#d22630', fg: '#ffd400', size: 118 });
      sign(-34, 6, 41.6, 26, 4.4, 'Hipermarket', { bg: '#f3efe6', fg: '#a11620' }); sign(34, 6, 41.6, 26, 4.4, 'Elektronika', { bg: '#f3efe6', fg: '#a11620' });
      pylon(w / 2 - 6, 4, 18, 'M1', { bg: '#d22630', fg: '#ffd400', size: 118 }, 11, 6);
    },
    leroy() {
      lot(); rows(15, .7); rows(31, .5);
      box('hall', 0, 68, 98, 11, 44, '#f1f2ec', { topCol: '#b9beb6' }); band(0, 68, 98, 44, 8.6, 2.6, '#66a61e');
      b.poly('flat', [[13, 10, 45.4], [-13, 10, 45.4], [0, 23, 45.4]], '#66a61e'); b.poly('flat', [[-13, 10, 45.6], [13, 10, 45.6], [0, 23, 45.6]], '#4d8414');
      sign(0, 11.5, 45.2, 24, 5, 'Leroy Merlin', { bg: '#fff', fg: '#2f5f0b', border: '#66a61e' }); doors(0, 45.8, 12, 4);
      pylon(-w / 2 + 6, 4, 14, 'Leroy Merlin', { bg: '#66a61e', fg: '#fff' }, 13, 4);
    },
    jysk() {
      lot(); rows(14, .6);
      box('hall', 0, 43, 52, 8, 30, '#f2f3f4'); band(0, 43, 52, 30, 5.4, 2.8, '#143c8a');
      sign(0, 6.8, 27.5, 18, 4.2, 'JYSK', { bg: '#143c8a', fg: '#fff', size: 112 }); doors(0, 27.8, 8, 3.4);
      pylon(w / 2 - 4, 4, 11, 'JYSK', { bg: '#143c8a', fg: '#fff', size: 112 }, 8, 3.4);
    },
    lidl() {
      lot(); rows(15, .75); rows(30, .5);
      box('hall', 0, 51, 54, 6, 28, '#eef0f1', { top: null });
      b.poly('roof', [[28, 6, 65.5], [28, 9.5, 35.5], [-28, 9.5, 35.5], [-28, 6, 65.5]], '#7d858b', [[0, 0], [0, 4], [8, 4], [8, 0]]);
      b.poly('glass', [[27, 0, 36.9], [-27, 0, 36.9], [-27, 9.3, 36.9], [27, 9.3, 36.9]], '#e8f4fa', [[0, 0], [4, 0], [4, .8], [0, .8]]);
      b.poly('flat', [[27, 6, 65], [27, 6, 37], [27, 9.4, 37]], '#eef0f1'); b.poly('flat', [[-27, 6, 37], [-27, 6, 65], [-27, 9.4, 37]], '#eef0f1');
      sign(-16, 5.2, 36.5, 13, 5, 'LIDL', { bg: '#0050aa', fg: '#ffe600', border: '#e3000b', size: 108 }); doors(14, 36.7, 7, 3.2);
      pylon(w / 2 - 4, 4, 11, 'LIDL', { bg: '#0050aa', fg: '#ffe600', border: '#e3000b', size: 108 }, 8, 4);
    },
    lewiatan() {
      lot(); rows(12, .6);
      box('house', 0, 31, 30, 5, 18, '#f3e9d2', { top: null }); b.gable(0, 31, 30, 4.5, 18, 5, '#8c3a2b', '#f3e9d2', .8);
      b.box('flat', 0, 21.4, 30.6, 1.7, 1.2, '#d21f26', { y: 3.3 });
      sign(0, 4.2, 20.7, 16, 1.9, 'Lewiatan', { bg: '#d21f26', fg: '#ffe14d' }); doors(0, 21.8, 5, 2.8);
      pylon(-w / 2 + 4, 3, 7, 'Lewiatan', { bg: '#d21f26', fg: '#ffe14d' }, 7, 2.2);
    },
    mcd() {
      lot(); rows(12, .55);
      box('flat', 2, 32, 26, 5, 18, '#4b3a31', { topCol: '#2d2622' }); b.box('glass', 2, 23, 22, 3.6, .8, '#f4e6c6');
      band(2, 32, 26, 18, 4.6, 1, '#ffbc0d'); b.box('flat', 10, 24.6, 7, 7.4, 4, '#c8102e');
      sign(-5, 4.2, 22.4, 10, 1.6, "McDonald's", { bg: '#4b3a31', fg: '#fff' });
      for (const s of [-1, 1]) for (const o of [0, 1]) b.tube([[s * 1.6 - 1.6 + 23, 9, 5 + o * .01], [s * 1.6 - 1 + 23, 13.4, 5], [s * 1.6 + 23, 14.4, 5], [s * 1.6 + 1 + 23, 13.4, 5], [s * 1.6 + 1.6 + 23, 9, 5]], .34, '#ffbc0d', 6, 'lit');
      b.cyl(23, 5, .4, 0, 9, '#7b7f83'); b.box('flat', 23, 5, 7, .5, .8, '#c8102e', { y: 8.6 });
      sign(-19, 2.6, 18, 5, 2, 'McDrive', { bg: '#c8102e', fg: '#ffbc0d' }); b.cyl(-19, 18.2, .15, 0, 2, '#666');
    },
    kfc() {
      lot(); rows(12, .55);
      box('flat', 0, 31, 26, 5.4, 18, '#f3efe8', { topCol: '#8d8983' }); b.box('glass', 0, 22, 22, 3.4, .8, '#f3e2d0');
      for (let i = 0; i < 7; i++) b.box('flat', -4.5 + i * 1.5, 24, .75, 9.4, 4.2, '#c4122f'); b.box('flat', 0, 24.4, 10.4, 9, 3.6, '#fff');
      sign(0, 7, 21.7, 8, 3, 'KFC', { bg: '#c4122f', fg: '#fff', size: 112 });
      pylon(w / 2 - 5, 4, 13, 'KFC', { bg: '#c4122f', fg: '#fff', size: 112 }, 8, 4);
      b.cyl(w / 2 - 5, 4, 2.2, 15.4, 18, '#c4122f', 16); b.cyl(w / 2 - 5, 4, 2.4, 18, 18.6, '#fff', 16);
    },
    orlen() { // każda stacja paliw: ten sam budynek, inny kolor i nazwa
      const C = p.color, N = p.brand;
      lot('#85878a');
      b.box('flat', 6, 15, 30, 1.3, 13, '#f4f4f4', { y: 5.4 }); b.box('flat', 6, 15, 30.4, .55, 13.4, C, { y: 5.7 });
      for (const x of [-4, 6, 16]) { b.cyl(x, 15, .28, 0, 5.4, '#dcdcdc'); box('flat', x, 13, 1, 1.8, 1.6, C); b.box('flat', x, 17, 1, 1.8, 1.6, '#f4f4f4'); b.box('mark', x, 15, 3, .02, 9, '#c9c9c9', { top: 'mark' }); }
      box('flat', 4, 40, 26, 5, 12, '#f1f1ef'); b.box('glass', 4, 33.8, 22, 3.4, .6, '#e4f1f7'); band(4, 40, 26, 12, 4.4, 1, C);
      sign(6, 6, 8.1, 9, 1.2, N, { bg: '#fff', fg: C }); sign(4, 4.9, 33.5, 12, 1.4, `${N} · Stop & Kawa`, { bg: C, fg: '#fff' });
      pylon(-w / 2 + 5, 4, 12, N, { bg: C, fg: '#fff' }, 7, 3); sign(-w / 2 + 5, 6, 3.6, 6, 1.8, 'EV 1,89', { bg: '#1c1f22', fg: '#5fe08a' });
    },
    offices() {
      lot('#b9b7b0'); rows(9, .7);
      const T = (x, z, bw, h, bd, m, c) => { box(m, x, z, bw, h, bd, c); b.box('flat', x, z, bw * .5, 2.4, bd * .5, '#8a9094', { y: h }); };
      T(-32, 36, 24, 24, 30, 'office', '#f2f5f7'); T(0, 48, 24, 36, 24, 'glass', '#d9ecf5'); T(33, 36, 24, 21, 30, 'office', '#e9dfd0');
      b.box('glass', 0, 32, 42, 4, 8, '#eaf5fa'); solid(0, 32, 42, 8);
      sign(0, 5.4, 27.8, 22, 2.8, 'Business Park', { bg: '#1f4c63', fg: '#fff' });
      for (let i = 0; i < 6; i++) tree(-20 + i * 8, 20, .6);
    },
    houses() {
      lot('#8fae6a', 'patch');
      [['#f3e3c3', '#9c3f2a'], ['#fff', '#4a4f55'], ['#e8cfae', '#7c3424'], ['#dfe6df', '#3f4a52']].forEach(([c, r], i) => {
        const x = -31.5 + i * 21, h = i % 2 ? 6 : 3; b.flat('paving', x + 4, -2.2, x + 7.6, 20, '#a9a49b');
        box('house', x, 20, 12, h, 9, c, { top: null }); b.gable(x, 20, 12, 4.6, 9, h, r, c, .7); b.box('flat', x - 3, 21, 1, 3, 1, '#a5563f', { y: h + 1.8 });
        b.box('flat', x - 1, 15.3, 1.6, 2.3, .3, '#6b4a33'); tree(x - 6, 32, .8); tree(x + 5, 38, .7);
        b.box('flat', x - 2.6, 1.2, 12, .9, .25, i % 2 ? '#d8d5cc' : '#8c6b4a');
      });
    },
    blocks() {
      lot('#93ab72', 'patch'); b.flat('paving', -w / 2, 2, w / 2, 14, M.asphalt); rows(8, .75);
      box('blok', -34, 30, 42, 33, 12, '#f1e3c8'); box('blok', 34, 30, 42, 33, 12, '#d5e3ea'); box('blok', 0, 58, 54, 18, 12, '#f0d3bd');
      for (const x of [-46, -34, -22, 22, 34, 46]) { b.box('flat', x, 23.4, 3.6, .3, 1.8, '#77736d', { y: 2.8 }); b.box('flat', x, 23.9, 2, 2.6, .3, '#3d4a50'); }
      box('flat', 0, 34, 7, .4, 7, '#e8d9a8'); b.box('flat', 0, 34, 5.6, .2, 5.6, '#dcc68c', { y: .3 });
      b.tube([[-8, 0, 40], [-7, 2.6, 40], [-5, 2.6, 40], [-4, 0, 40]], .1, '#d64b3a', 5); for (const x of [-12, -6, 7, 13]) tree(x, 46, .9);
      sign(-34, 28, 23.7, 9, 3, 'Osiedle', { bg: '#f1e3c8', fg: '#7a5a34' });
    },
    pool() {
      lot('#c9d2d3'); rows(9, .55);
      box('hall', 12, 34, 34, 6, 26, '#e7f3f6', { top: null });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, c = (i + 1) / 8 * Math.PI, P = (t, z) => [12 + Math.cos(t) * 17.6, 6 + Math.sin(t) * 4.4, z]; b.poly('roof', [P(a, 47.5), P(a, 20.5), P(c, 20.5), P(c, 47.5)].reverse(), '#2aa7c6', [[0, 0], [2, 0], [2, 1], [0, 1]]); }
      b.poly('flat', Array.from({ length: 11 }, (_, i) => [12 + Math.cos(i / 10 * Math.PI) * 17, 6 + Math.sin(i / 10 * Math.PI) * 4.3, 21]).reverse(), '#e7f3f6');
      b.box('glass', 12, 20.8, 30, 5, .4, '#c5ecf6'); box('hall', -18, 34, 22, 5, 22, '#0091b5');
      sign(12, 7.4, 20.6, 13, 3.2, 'BASEN', { bg: '#0091b5', fg: '#fff', size: 100 }); doors(-14, 22.8, 5, 3);
    },
    aquapark() {
      lot('#c4cdcf'); rows(10, .65); rows(24, .35);
      box('glass', 14, 54, 56, 11, 34, '#d2eef6'); b.dome(14, 54, 16, 11, '#a9dcec', 'glass', .75);
      box('hall', -30, 58, 30, 8, 26, '#f4f6f6'); doors(6, 36.8, 9, 4);
      const S = (x, z, r, c, y0) => b.tube(Array.from({ length: 13 }, (_, i) => [x + Math.cos(i * 1.05) * r, y0 - i * (y0 - 1.6) / 12, z + Math.sin(i * 1.05) * r]), 1.05, c, 8);
      S(-32, 38, 6, '#ff8c1a', 17); S(-30, 40, 3.8, '#e4335a', 15); S(-34, 41, 8, '#ffd21f', 13);
      b.cyl(-32, 39, .9, 0, 17.6, '#e8ecee'); b.box('flat', -32, 39, 5, .6, 5, '#0a86c9', { y: 17 }); solid(-32, 39, 14, 14);
      sign(14, 8, 36.7, 26, 4.6, 'PARK WODNY', { bg: '#0a86c9', fg: '#fff' }); pylon(w / 2 - 5, 4, 12, 'Park Wodny', { bg: '#0a86c9', fg: '#fff' }, 10, 3.4);
    },
    kebab() {
      lot('#a29c93', 'paving');
      box('flat', 2, 17, 13, 3.8, 8, '#e8b04a', { topCol: '#5b2d1c' }); b.box('flat', 2, 11.9, 13.4, .25, 2.8, '#d2461e', { y: 3.2 }); b.box('lit', 2, 12.9, 8, 1.6, .2, '#ffe6b0', { y: 1.2 });
      sign(2, 5, 12.8, 13, 2.8, 'KEBAB U PAJDY', { bg: '#b3261e', fg: '#ffe08a', border: '#ffe08a' }); b.box('flat', 2, 13.2, 13.4, 3, .3, '#5b2d1c', { y: 3.6 });
      b.cyl(-9, 12, .12, 0, 7, '#777'); b.lathe('flat', -9, 12, [[.4, 2.6], [1.5, 5.6], [1.35, 6.1], [0, 6.3]], '#a65a2a', 12); b.lathe('flat', -9, 12, [[1.02, 3.9], [1.3, 4.6]], '#c98748', 12); solid(-9, 12, 2, 2);
      for (const x of [9, 12.5]) { b.cyl(x, 9, .8, .75, .85, '#f3efe6', 10); b.cyl(x, 9, .08, 0, .8, '#555', 6); b.lathe('flat', x, 9, [[1.6, 2.2], [0, 2.9]], '#d2461e', 8); b.cyl(x, 9, .05, .8, 2.4, '#ddd', 5); }
      person(6, 10); person(-3, 10.6);
    },
    icecream() {
      lot('#cbbfb4', 'paving');
      box('flat', 1, 17, 11, 4, 8, '#ffd9e6', { topCol: '#fff' }); for (let i = 0; i < 11; i++) b.box('flat', -4 + i, 11.8, 1, .25, 2.6, i % 2 ? '#fff' : '#e55c93', { y: 3.3 }); b.box('lit', 1, 12.9, 7, 1.7, .2, '#fff3d6', { y: 1.2 });
      sign(1, 5.1, 12.8, 11, 2.2, 'LODZIARNIA', { bg: '#e55c93', fg: '#fff' });
      b.lathe('flat', -9.5, 11, [[0, .3], [1.7, 5.4]], '#d99b52', 12); b.dome(-9.5, 11, 1.9, 5.3, '#ffe9c9', 'flat', .9); b.dome(-9.5, 11, 1.5, 6.7, '#ff9dbd', 'flat', 1); b.dome(-9.5, 11, 1, 7.9, '#8a5636', 'flat', 1.2); solid(-9.5, 11, 2, 2);
      person(4, 10.4); person(-1.5, 10.8);
      for (const x of [9, 12]) { b.box('flat', x, 8, 2, .5, .6, '#9c6b3f', { y: .3 }); }
    },
    pharmacy() {
      lot('#bdb8ae');
      box('old', 0, 14, 21, 15, 12, '#efe3c6', { top: null }); b.hip(0, 14, 22, 5, 13, 15, '#8f4632', 6);
      b.box('flat', 0, 7.7, 21.2, 3.6, .5, '#12854a'); b.box('glass', 0, 7.4, 17, 2.8, .4, '#eaf7ef'); b.box('flat', 0, 7.2, 3, 2.7, .5, '#0c5c33');
      sign(0, 4.4, 7.3, 13, 1.7, 'APTEKA', { bg: '#12854a', fg: '#fff', size: 100 });
      b.box('glow', 9, 5.6, 2.4, .8, .4, '#2dff8c', { y: 5.6 }); b.box('glow', 9, 5.6, .8, 2.4, .4, '#2dff8c', { y: 4.8 }); b.box('flat', 9, 6.6, .3, .3, 2, '#555', { y: 6 });
    },
    cinema() {
      lot('#bdb7ab'); rows(7, .4);
      box('hall', 0, 32, 46, 14, 26, '#ece5d6'); box('flat', 0, 17.6, 40, 5, 4, '#2a2527'); b.box('flat', 0, 15.6, 42, 1.1, 6, '#b3202c', { y: 4.4 });
      for (let i = 0; i < 9; i++) b.box('flat', -20 + i * 5, 18.8, .8, 8.6, .8, '#fff', { y: 5.4 });
      for (let i = 0; i < 14; i++) b.box('glow', -19.5 + i * 3, 12.5, .5, .5, .2, '#ffd873', { y: 4.7 });
      sign(0, 10, 18.2, 20, 5, 'KINO', { bg: '#b3202c', fg: '#ffe9b8', size: 118 }); sign(-13, 2.6, 15.3, 7, 2, 'Dziś: Taksówkarz', { bg: '#f7edd2', fg: '#4b1d1d' }); doors(8, 15.4, 8, 3.2);
    },
    planetarium() {
      lot('#7f9a62', 'patch'); b.flat('paving', -w / 2, -2, w / 2, 14, M.asphalt); b.flat('paving', -5, 14, 5, 26, '#cbc6ba'); rows(8, .5);
      b.lathe('flat', 0, 38, [[15, 0], [15, 5], [15.6, 5.4]], '#e8e6df', 28); b.dome(0, 38, 15.4, 5.3, '#3a3f8f', 'flat', .92, 28); solid(0, 38, 26, 26);
      [[4, .5], [9, .9], [13, .4], [17, 1.05], [21, .7], [25, .55], [2, 1.1], [15, .8], [11, 1.2], [23, 1.1]].forEach(([a, e]) => { const A = -a / 28 * Math.PI * 2 + 3, r = 15.7; b.geo('glow', starGeo(Math.cos(e) * Math.cos(A) * r, 5.3 + Math.sin(e) * r * .92, 38 + Math.cos(e) * Math.sin(A) * r, b), '#fff3c4'); });
      box('glass', 0, 23.4, 12, 4.4, 5, '#dfe8ff'); sign(0, 5.6, 20.7, 17, 2.4, 'PLANETARIUM', { bg: '#23265e', fg: '#ffe9a8' });
      b.dome(24, 24, 2.2, 1.4, '#e0a63c'); b.cyl(24, 24, .3, 0, 1.5, '#888'); b.lathe('flat', 24, 24, [[3, 2.1], [4.2, 2.1]], '#c9b68f', 20); b.lathe('flat', 24, 24, [[4.2, 2.05], [3, 2.05]], '#c9b68f', 20); b.dome(-23, 26, 1.3, 1.2, '#4a86c5'); b.cyl(-23, 26, .2, 0, 1.3, '#888');
      for (const x of [-30, -26, 28, 32]) tree(x, 48, 1);
    },
    mechanic() {
      lot('#8f8c86'); rows(6, .3, 4);
      box('hall', 0, 28, 36, 7, 18, '#cfd4d6', { topCol: '#6f7478' }); band(0, 28, 36, 18, 5.8, 1.3, '#f2b61b');
      for (const x of [-11, 0, 11]) { b.box('flat', x, 18.9, 8, 4.6, .4, x === 0 ? '#1e2326' : '#e6e8e8'); if (x) for (let i = 1; i < 4; i++) b.box('flat', x, 18.7, 7.8, .08, .2, '#a7acaf', { y: i * 1.1 }); }
      sign(0, 6.4, 18.5, 18, 1.9, 'AUTO SERWIS', { bg: '#f2b61b', fg: '#20242a' }); for (let i = 0; i < 4; i++) for (const y of [0, .5, 1]) b.lathe('flat', -15.5, 13 + i * 1.6, [[.7, y], [.7, y + .4], [.3, y + .4]], '#1d1f21', 10);
      pylon(w / 2 - 4, 4, 8, 'MECHANIK', { bg: '#f2b61b', fg: '#20242a' }, 8, 2.4);
    },
    garage() {
      lot('#96999c');
      box('hall', 0, 21, 31, 7, 15, '#e3e6e8', { topCol: '#5d666d' }); band(0, 21, 31, 15, 5.9, 1.2, '#f7bd15');
      for (const x of [-10, 0, 10]) { b.box('flat', x, 13.4, 7.6, 4.5, .3, x === 10 ? '#1b2126' : '#39464f'); if (x !== 10) for (let i = 1; i < 5; i++) b.box('flat', x, 13.2, 7.4, .07, .16, '#55646e', { y: i * .88 }); }
      sign(0, 6.5, 13, 13, 1.7, 'GARAŻ TAXI', { bg: '#1b2126', fg: '#f7bd15' }); for (let i = 0; i < 12; i++) b.flat('mark', -12 + i * 2, 1, -11 + i * 2, 1.5, i % 2 ? '#f7bd15' : '#22282d');
    },
    school() {
      lot('#9ab377', 'patch'); b.flat('paving', -w / 2, -2, w / 2, 16, '#a7a39b'); rows(7, .4);
      box('house', 8, 32, 48, 6, 13, '#f3dfa8', { top: null, tile: 12 }); b.hip(8, 32, 49.6, 4.6, 14.6, 6, '#a8412c', 18);
      box('house', 8, 26, 12, 9, 8, '#f8ecc9', { top: null }); b.gable(8, 26, 12, 3.6, 8, 9, '#a8412c', '#f8ecc9', .6, true); doors(8, 21.8, 4, 3);
      sign(8, 7.6, 21.7, 10.6, 1.5, 'Szkoła Podstawowa', { bg: '#fff', fg: '#7b2a1c', weight: 700 }); sign(8, 5.8, 21.7, 9, 1.4, 'w Rudawie', { bg: '#fff', fg: '#7b2a1c', weight: 700 });
      b.cyl(-8, 17, .1, 0, 9, '#ddd', 6); b.box('flat', -9.6, 17, 3, 1, .06, '#fff', { y: 7.9 }); b.box('flat', -9.6, 17, 3, 1, .06, '#dc143c', { y: 6.9 });
      b.flat('road', -36, 44, 6, 63, '#4f9a55'); b.flat('mark', -15.2, 44, -14.8, 63, '#fff'); for (const x of [-35, 5]) b.tube([[x, 0, 50], [x, 2.2, 50.1], [x, 2.2, 56.9], [x, 0, 57]], .1, '#fff', 5);
      b.box('flat', -28, 27, 9, .3, 9, '#e6d39a'); b.tube([[-31, 0, 24], [-30, 3, 24], [-26, 3, 24], [-25, 0, 24]], .12, '#3d7fc4', 5); person(-20, 19); person(-16, 20); person(18, 18);
      for (const x of [20, 27, 34]) tree(x, 52, 1);
    },
    church() {
      lot('#90ab6c', 'patch'); b.flat('paving', -4, -2, 4, 16, '#b8afa0');
      box('stone', 0, 36, 14, 10, 28, '#f3e8cf', { top: null }); b.gable(0, 36, 14, 8, 28, 10, '#7d3b2b', '#f3e8cf', .6, true);
      box('stone', 0, 18, 8.5, 21, 8.5, '#efe2c4', { top: null }); b.hip(0, 18, 9.6, 3, 9.6, 21, '#4d6f60', 0); b.lathe('flat', 0, 18, [[2.6, 23], [3.1, 25], [1.2, 27.4], [.35, 30], [.1, 34]], '#4d6f60', 10);
      b.box('glow', 0, 18, .24, 2.4, .24, '#e8c65a', { y: 34 }); b.box('glow', 0, 18, 1.4, .24, .24, '#e8c65a', { y: 35.3 });
      for (const s of [-1, 1]) for (const z of [28, 35, 42]) b.box('flat', s * 7, z, .3, 4.6, 1.6, '#3f5a70', { y: 3 });
      b.box('flat', 0, 13.7, 2.6, 3.8, .3, '#5b3a24'); b.box('flat', 0, 13.7, 2, 2, .2, '#fff', { y: 15.6 });
      for (const x of [-20, -14, 15, 21]) for (const z of [16, 34, 52]) tree(x, z, 1.15);
      b.box('stone', -15, 3, 22, 1.5, .7, '#cdbf9f'); b.box('stone', 15, 3, 22, 1.5, .7, '#cdbf9f'); solid(-15, 3, 22, .7); solid(15, 3, 22, .7);
    },
    station() {
      lot('#c3bcae'); rows(6, .4, 10);
      box('old', 0, 24, 54, 9, 14, '#eccf94', { top: null }); b.hip(0, 24, 56, 4, 16, 9, '#5f6a68', 20); box('old', 0, 22, 18, 12, 18, '#f2dba8', { top: null }); b.hip(0, 22, 20, 5, 20, 12, '#5f6a68', 3);
      sign(0, 10.9, 12.8, 16, 1.9, 'KRAKÓW GŁÓWNY', { bg: '#1c3f73', fg: '#fff' }); doors(0, 12.9, 5, 3.6); b.box('flat', 0, 11.6, 14, .3, 3, '#6b7270', { y: 4 });
    },
    airport() {
      lot('#a3a5a6'); rows(12, .75); rows(28, .6);
      box('glass', 6, 56, 88, 13, 26, '#d8e9f2', { top: null }); b.poly('flat', [[52, 14, 71], [52, 17, 40], [-40, 17, 40], [-40, 14, 71]], '#eceff0'); b.poly('flat', [[52, 13.8, 71], [-40, 13.8, 71], [-40, 16.8, 40], [52, 16.8, 40]], '#c9ced1');
      b.poly('glass', [[50, 13, 43], [-38, 13, 43], [-38, 16.8, 43], [50, 16.8, 43]], '#d8e9f2', [[0, 0], [7, 0], [7, .3], [0, .3]]);
      sign(6, 10, 42.6, 42, 5, 'KRAKÓW AIRPORT', { bg: '#1d3a5f', fg: '#fff' }); doors(6, 42.8, 14, 4);
      b.cyl(-49, 60, 2.6, 0, 26, '#e9ecee', 14); b.lathe('glass', -49, 60, [[3.6, 26], [5, 30.5]], '#cfe5ef', 14); b.cyl(-49, 60, 5.2, 30.5, 31.4, '#d6403a', 14); solid(-49, 60, 5, 5);
      b.flat('road', -w / 2, 84, w / 2, d, '#8e9194'); for (let i = 0; i < 9; i++) b.flat('mark', -50 + i * 12, 137, -44 + i * 12, 137.8, '#fff');
      plane(b, 8, 106); solid(8, 106, 34, 28);
    },
    cargo() {
      lot('#a3a5a6'); rows(8, .3);
      box('hall', 0, 36, 82, 11, 28, '#e4e7e9', { topCol: '#aab1b6' }); band(0, 36, 82, 28, 8.4, 1.8, '#c26a1a'); sign(-18, 9.3, 21.5, 26, 1.6, 'BALICE CARGO', { bg: '#c26a1a', fg: '#fff' });
      for (let i = 0; i < 7; i++) { b.box('flat', -33 + i * 11, 21.9, 6, 4.6, .3, i % 3 ? '#5a646b' : '#22292e'); b.box('flat', -33 + i * 11, 21.4, 6.4, .9, .5, '#e0b52c'); }
      for (const [x, z, y, c] of [[-38, 14, 0, '#b8442e'], [-38, 14, 2.6, '#2f6da3'], [-31, 14, 0, '#3b8a5a'], [30, 14, 0, '#d08a2a'], [37, 14, 0, '#2f6da3'], [37, 14, 2.6, '#b8442e']]) { b.box('flat', x, z, 6.1, 2.5, 2.4, c, { y, topCol: c }); if (!y) solid(x, z, 6.1, 2.4); }
      b.flat('road', -w / 2, 51, w / 2, d, '#8e9194');
    },
    hangars() {
      lot('#a3a5a6'); rows(6, .4, 12);
      for (const [x, c] of [[-33, '#5f8199'], [0, '#8c979f'], [33, '#5f8199']]) {
        solid(x, 34, 29, 32); const N = 10, P = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI; return [x + Math.cos(a) * 14.5, 4 + Math.sin(a) * 9]; });
        for (let i = 0; i < N; i++) { const [p, q] = [P[i], P[i + 1]]; b.poly('roof', [[p[0], p[1], 50], [p[0], p[1], 18], [q[0], q[1], 18], [q[0], q[1], 50]], c, [[0, 0], [0, 6], [1, 6], [1, 0]]); }
        const front = [[x + 14.5, 0, 18], [x - 14.5, 0, 18], ...[...P].reverse().map(([a, y]) => [a, y, 18])]; b.poly('flat', front, '#dfe4e7'); b.poly('flat', [[x - 14.5, 0, 50], [x + 14.5, 0, 50], ...P.map(([a, y]) => [a, y, 50])], '#dfe4e7');
        for (const s of [-1, 1]) b.box('flat', x + s * 14.4, 34, .3, 4, 32, '#dfe4e7'); b.box('flat', x, 17.8, 22, 7.6, .3, x ? '#39444c' : '#1c2328'); if (x) for (let i = 1; i < 5; i++) b.box('flat', x - 11 + i * 4.4, 17.6, .12, 7.5, .2, '#66737c');
      }
      sign(0, 9.4, 17.6, 12, 1.8, 'HANGAR 2', { bg: '#1d3a5f', fg: '#fff' });
    },
    hotel() {
      lot('#b3aea5'); rows(7, .6);
      box('office', 0, 27, 34, 21, 14, '#ece2f0'); b.box('flat', 0, 27, 35, 1, 15, '#7a3e8c', { y: 21 }); b.box('glass', 0, 18.6, 16, 4, 4, '#dfeef5'); solid(0, 18.6, 16, 4); doors(0, 16.5, 4, 3);
      sign(0, 19, 19.7, 20, 2.6, 'HOTEL BALICE', { bg: '#7a3e8c', fg: '#fff' }); for (const x of [-18, 18]) tree(x, 14, .8); person(5, 13);
    },
    parking() {
      lot('#8f9397'); rows(19, .75); rows(27, .8); rows(40, .85, 0);
      pylon(-w / 2 + 5, 4, 9, 'P1', { bg: '#1c5fb0', fg: '#fff', size: 116 }, 4, 4); b.box('flat', 8, 2, .3, 1.1, .3, '#d8dde0'); solid(8, 2, .3, .3); b.box('flat', 5, 2, 6, .14, .1, '#d22630', { y: 1 });
      b.box('flat', 14, 5, 3, 2.7, 2.4, '#f2b61b'); b.box('glass', 14, 3.8, 2.4, 1, .1, '#dfeef5', { y: 1.2 }); solid(14, 5, 3, 2.4);
    },
    spotters() {
      lot('#86a85c', 'patch'); b.flat('paving', -12, -2, 12, 10, '#a7a39b'); rows(6, .6, -10, 10);
      b.lathe('flat', 0, 28, [[15, 0], [11, 2.6], [6, 4.4], [0, 4.6]], '#6d9a4c', 20); solid(0, 28, 22, 22);
      for (const [x, z] of [[-14, 14], [-11, 15], [9, 14], [13, 16], [15, 13]]) person(x, z); b.box('flat', -4, 28, 3, .5, .5, '#8c6b4a', { y: 4.6 }); b.cyl(4, 28, .1, 4, 8, '#ddd', 6); b.box('flat', 5.4, 28, 2.6, .7, .06, '#e8622c', { y: 7.2 });
      sign(-15, 2.2, 6.6, 8, 1.5, 'Punkt widokowy', { bg: '#2c5530', fg: '#fff' }); b.box('flat', -15, 6.8, .2, 2.4, .2, '#6b4e35');
    },
    beach() {
      lot('#ead9a4', 'patch'); b.flat('paving', -w / 2, -2, w / 2, 11, '#a7a39b'); rows(6, .4);
      box('flat', -32, 19, 12, 3.4, 6, '#f7f3e8', { topCol: '#1a93b8' }); b.box('flat', -32, 15.7, 9, 1.1, .4, '#1a93b8', { y: 2.4 }); sign(-32, 4.3, 15.6, 11, 1.5, 'Bar Plaża', { bg: '#1a93b8', fg: '#fff' });
      for (const [x, z, c] of [[-14, 21, '#d23b3b'], [-4, 25, '#2f7fbf'], [7, 20, '#f2b61b'], [17, 25, '#3b9a5a'], [28, 21, '#d23b3b']]) { b.cyl(x, z, .06, 0, 2.3, '#eee', 6); b.lathe('flat', x, z, [[1.8, 2], [0, 2.8]], c, 10); b.box('flat', x + 1.6, z, .8, .3, 2, '#f4f4ee'); person(x - 1, z - 2); }
      box('flat', 38, 24, 1.6, 2.6, 1.6, '#e8622c'); b.box('flat', 38, 24, 2.2, 2, 2.2, '#f4f4ee', { y: 2.6 }); pylon(w / 2 - 6, 4, 8, 'KRYSPINÓW', { bg: '#1a93b8', fg: '#fff' }, 9, 2.6);
    },
    sausage() {
      lot('#b0a698'); rows(6, .5);
      box('house', 0, 22, 20, 5, 12, '#f5e6c8', { top: null }); b.gable(0, 22, 20, 4.4, 12, 5, '#7c3424', '#f5e6c8', .8); doors(-4, 15.8, 3, 2.6);
      sign(0, 5.4, 15.4, 15, 1.7, 'Kiełbasa Lisiecka', { bg: '#a33a2a', fg: '#ffe9c4' }); b.box('flat', 5, 15.8, 5, 1.6, .2, '#38474f', { y: 1 });
      b.cyl(-13, 10, .18, 0, 4, '#6b4e35', 6); b.tube([[-15, 4.4, 10], [-14.2, 3.4, 10], [-13, 3.1, 10], [-11.8, 3.4, 10], [-11, 4.4, 10]], .42, '#a5432c', 8); solid(-13, 10, .5, .5);
    },
    wholesale() {
      lot(); rows(7, .4, 6); const W = w - 12, dz = d - 15, f = dz - 9.2; box('hall', 0, dz, W, 9, 18, '#e8eaeb', { topCol: '#a9afb3' }); band(0, dz, W, 18, 6.6, 1.9, p.color);
      sign(0, 7.6, f - .5, Math.min(W - 6, 30), 1.7, p.name.toUpperCase(), { bg: p.color, fg: '#fff' }); for (const x of [-W / 2 + 6, -W / 2 + 14]) { b.box('flat', x, f, 6, 4.2, .3, '#56616a'); b.box('flat', x, f - .5, 6.4, .9, .6, '#e0b52c'); }
      doors(W / 2 - 7, f, 5, 3); pylon(-w / 2 + 4, 3, 8, 'HURT', { bg: p.color, fg: '#fff' }, 6, 2.4);
      const z = f - 8, pal = (x, h, c, n = 1) => { b.box('flat', x, z, 2.6, .25, 2.2, '#a67c4a'); for (let i = 0; i < n; i++) b.box('flat', x, z, 2.4 - i * .1, h / n - .06, 2, Array.isArray(c) ? c[i % c.length] : c, { y: .25 + i * h / n }); solid(x, z, 2.6, 2.2); };
      const T = {
        metal() { for (const [x, c] of [[-16, '#8b979f'], [-6, '#a5552f']]) { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) b.tube([[x - 4, .45 + r * .72, z - 1.8 + i * .85 + r * .42], [x + 4, .45 + r * .72, z - 1.8 + i * .85 + r * .42]], .38, c, 8); solid(x, z, 8, 4.4); } pal(4, 1.4, ['#6d7880', '#9aa5ac'], 3); },
        rtv() { for (const [x, h, c] of [[-18, 2.6, '#f5f6f7'], [-14, 1.8, ['#c79a62', '#d8b07a']], [-9, 2.6, '#cfd5d9'], [-5, 2.2, ['#c79a62', '#b98a54']], [1, 1.7, '#1f262b']]) pal(x, h, c, Array.isArray(c) ? 3 : 1); },
        elektro() { for (const [x, c] of [[-14, '#d23b2f'], [-9, '#1f262b'], [-4, '#e0b52c'], [2, '#2f6da3']]) { b.lathe('flat', x, z, [[1.9, 0], [1.9, .25], [1.2, .26], [1.2, 1.7], [1.9, 1.72], [1.9, 1.95], [0, 1.95]], '#b98a54', 16); b.cyl(x, z, 1.45, .3, 1.65, c, 16); solid(x, z, 3, 3); } },
        chemia() { ['#1c5fb0', '#1c5fb0', '#d23b2f', '#3b9a5a', '#1c5fb0', '#e0b52c'].forEach((c, i) => { for (const o of [0, 1.5]) { b.lathe('flat', -17 + i * 1.7, z + o, [[.65, 0], [.65, 1.5], [.5, 1.6], [0, 1.6]], c, 12); } }); solid(-12.7, z + .7, 10.5, 3); pal(-3, 1.5, ['#f4f6f6', '#7fd0cc'], 3); pal(1, 1.5, ['#f3a6c4', '#f4f6f6'], 3); },
        farby() { ['#d23b2f', '#e88a1a', '#f2cf2e', '#3b9a5a', '#2f7fbf', '#7a52a5'].forEach((c, i) => { b.cyl(-15 + i * 1.6, z, .65, 0, 1.1, '#e9ebec', 12); b.cyl(-15 + i * 1.6, z, .58, 1.1, 1.16, c, 12); }); solid(-11, z, 9.6, 1.4); b.lathe('flat', 2, z - 1, [[2, 0], [2.3, 4.4]], '#f2f3f4', 20); b.lathe('flat', 2, z - 1, [[2.36, 3.3], [2.4, 4.5], [0, 4.5]], p.color, 20); for (const [a, h] of [[.4, 1.6], [1.2, 2.4], [2.2, 1.2], [3.6, 2], [5, 1.5]]) b.box('flat', 2 + Math.cos(a) * 2.22, z - 1 + Math.sin(a) * 2.22, .5, h, .5, p.color, { y: 3.4 - h }); solid(2, z - 1, 4.4, 4.4); },
        hydro() { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) b.tube([[-18, .5 + r * .85, z - 1.4 + i + r * .5], [-10, .5 + r * .85, z - 1.4 + i + r * .5]], .46, r % 2 ? '#e8873a' : '#3f93d2', 10); solid(-14, z, 8, 4); b.box('flat', -5, z, 3.4, 1, 1.7, '#fff'); b.box('flat', -5, z, 2.9, .05, 1.2, '#8fc3e0', { y: 1 }); solid(-5, z, 3.4, 1.7); b.tube([[1, 0, z], [1, 3.4, z], [1.4, 4, z], [2.6, 4, z], [3, 3.5, z], [3, 3, z]], .42, '#c7ced3', 10); b.box('flat', 1.6, z, 1.6, .3, .3, '#c7ced3', { y: 4.7 }); solid(1, z, 1, 1); },
        bhp() { for (let i = 0; i < 6; i++) { const x = -17 + i * 1.7; b.lathe('flat', x, z, [[.6, 0], [.6, .1], [.4, .1], [.08, 1.4]], '#f0641e', 10); b.lathe('flat', x, z, [[.29, .62], [.2, .95]], '#fff', 10); } b.tube([[0, 0, z], [0, 5, z]], .35, '#b98a54', 8); b.box('flat', .3, z, 3.4, 1.5, 1.3, '#59646c', { y: 4.6 }); b.dome(-5, z, 1.5, .2, '#f2c81e'); b.cyl(-5, z, 1.8, .1, .3, '#f2c81e', 18); solid(-5, z, 3, 3); solid(0, z, 1, 1); },
        szklo() { b.lathe('flat', 1, z - 1, [[2.4, .1], [2.5, 2.6], [2.65, 2.7]], '#c23b2f', 20); b.lathe('flat', 1, z - 1, [[2.6, 2.7], [1.6, 3.3], [.3, 3.5], [.35, 3.9], [0, 4]], '#e8eaeb', 20); for (const s of [-1, 1]) b.box('flat', 1 + s * 2.9, z - 1, .9, .3, 1.1, '#22292e', { y: 2 }); solid(1, z - 1, 5, 5); pal(-14, 1.7, ['#c79a62', '#d8b07a'], 3); pal(-10, 1.5, ['#bfe3ee', '#dff1f6'], 3); pal(-6, 1.7, ['#c79a62', '#d8b07a'], 3); },
        ogrod() { b.box('glass', -9, z, 16, 2.6, 5, '#d8f0dc', { top: null }); b.gable(-9, z, 16, 1.6, 5, 2.6, '#bfe0c8', '#d8f0dc', .1); solid(-9, z, 16, 5); for (let i = 0; i < 5; i++) { b.cyl(2 + i * 2, z, .5, 0, .7, '#a5552f', 10); b.dome(2 + i * 2, z, .75, .8, ['#4d8a35', '#6da34a', '#3d7a3a'][i % 3], 'flat', 1.5); } solid(6, z, 9.5, 1.2); },
      }; T[p.good]();
    },
    flowers() {
      lot('#b4aea3'); rows(7, .6); b.box('flat', 0, 33, 58, .5, 30, '#e9f2ea', { y: 5.4, topCol: '#d14b8f' }); for (const x of [-28, -14, 0, 14, 28]) for (const z of [19, 47]) { b.cyl(x, z, .25, 0, 5.4, '#e8eaeb', 8); solid(x, z, .5, .5); }
      sign(0, 6.6, 17.8, 30, 2.2, 'GIEŁDA KWIATOWA', { bg: '#d14b8f', fg: '#fff' }); const C = ['#e2334d', '#f7c62f', '#f08ab8', '#ffffff', '#9a5bd0', '#f0802a', '#ff5d8f'];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { const x0 = -24 + k * 26, z = 22 + r * 7; b.box('flat', x0 + 11, z, 22, .7, 2.2, '#8c6b4a'); solid(x0 + 11, z, 22, 2.2); for (let i = 0; i < 11; i++) { const c = C[(i + r * 3 + k) % 7]; b.dome(x0 + 1 + i * 2, z, .8, .7, '#4d8a35', 'flat', .8); for (const [a, q] of [[-.4, -.3], [.35, .3], [.1, -.5], [-.2, .5]]) b.dome(x0 + 1 + i * 2 + a, z + q, .33, 1.15, c, 'flat', 1); } }
      for (const [x, z] of [[-26, 15], [-9, 15.5], [6, 14.6], [21, 15], [1, 26], [1, 38]]) person(x, z); pylon(w / 2 - 5, 3, 9, 'KWIATY', { bg: '#d14b8f', fg: '#fff' }, 8, 2.6);
    },
    shop() {
      lot('#a9a59c'); rows(7, .45, -4); box('house', 0, 27, 32, 5.4, 14, '#f4ead2', { top: null }); b.gable(0, 27, 32, 4.6, 14, 5.4, '#7c3b2b', '#f4ead2', .8);
      b.box('glass', -6, 19.8, 17, 2.8, .3, '#dfeef5', { y: .5 }); doors(9, 19.8, 4, 2.8); b.box('flat', 0, 18.9, 30, .25, 2.2, p.color, { y: 3.5 }); sign(0, 4.6, 19.6, 25, 1.7, 'SKLEP PRZEMYSŁOWY', { bg: p.color, fg: '#fff' });
      pylon(w / 2 - 4, 3, 7, p.area.split(', ')[1], { bg: p.color, fg: '#fff' }, 7.4, 2); person(5, 16.5);
      for (const [i, c] of ['#d23b2f', '#2f7fbf', '#e0b52c', '#3b9a5a'].entries()) b.lathe('flat', -14 + i * 1.2, 17.2, [[.35, 0], [.5, .8]], c, 10); b.box('flat', -8.5, 17.6, 1.6, .5, 1, '#3b9a5a', { y: .5 }); b.cyl(-9.6, 17.6, .35, 0, .5, '#22292e', 10); b.tube([[-2, 0, 18.2], [-1.6, 4, 19.4]], .07, '#c9ced2', 5); b.tube([[-1.2, 0, 18.2], [-.8, 4, 19.4]], .07, '#c9ced2', 5);
    },
    farm() {
      lot('#93ab62', 'patch'); b.flat('paving', -8, -2, 8, 34, '#b3a07c'); box('house', -20, 20, 14, 4, 10, '#f3e3c3', { top: null }); b.gable(-20, 20, 14, 4.4, 10, 4, '#9c3f2a', '#f3e3c3', .7); b.box('flat', -20, 14.8, 1.8, 2.4, .3, '#6b4a33');
      box('flat', 18, 32, 20, 6, 14, '#a5402f', { top: null }); b.gable(18, 32, 20, 5, 14, 6, '#5a4a40', '#a5402f', .8); b.box('flat', 18, 24.8, 7, 4.8, .3, '#f4efe4'); b.box('flat', 18, 24.6, 6.2, 4, .3, '#7c2f22');
      b.lathe('flat', 2, 44, [[3.4, 0], [3.4, 11]], '#cfd5d9', 16); b.dome(2, 44, 3.4, 11, '#9fa9b0', 'flat', .7); solid(2, 44, 6, 6); b.box('flat', -3, 24, 1.5, 1.1, 2.6, '#c8392b', { y: .7 }); b.box('flat', -3, 25.4, 1.6, 2.2, 1.6, '#c8392b', { y: .9 }); for (const s of [-1, 1]) { b.tube([[-3 + s * .8, .9, 25.4], [-3 + s * 1.3, .9, 25.4]], .9, '#1d2124', 14); b.tube([[-3 + s * .7, .5, 23.3], [-3 + s * 1.05, .5, 23.3]], .5, '#1d2124', 12); } solid(-3, 24.6, 2.8, 4);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) b.dome(-28 + i * 1.9, 36 + r * 3.4, .6, .1, '#7fb04a', 'flat', .8); sign(-12, 2.2, 3.6, 9, 1.3, 'Gospodarstwo Nowaków', { bg: '#7a4a1c', fg: '#fff', weight: 700 }); b.box('flat', -12, 3.8, .2, 1.6, .2, '#6b4e35'); person(-10, 18); tree(-28, 10, 1); tree(28, 12, 1);
    },
    site() {
      lot('#b89a6c', 'patch'); rows(6, .3, 8); box('flat', -8, 30, 24, .4, 16, '#b9bcbd'); for (const y of [0, 3.4, 6.8]) { if (y < 6.8) for (const x of [-19, -12, -4, 3]) for (const z of [23, 30, 37]) b.box('flat', x, z, .6, 3.4, .6, '#c6c9ca', { y }); b.box('flat', -8, 30, 24, .4, 16, '#b9bcbd', { y: y + .1 }); } b.box('flat', -14, 37, 11, 3, .5, '#c4694a', { y: 7.2 }); solid(-8, 30, 24, 16);
      b.cyl(17, 34, .6, 0, 26, '#f2b61b', 8); b.box('flat', 7, 34, 38, .9, .9, '#f2b61b', { y: 26 }); b.box('flat', 25, 34, 3, 2.4, 2, '#8b9298', { y: 24 }); b.box('flat', 17, 34, 1.6, 2, 1.6, '#e8eaeb', { y: 24 }); b.cyl(-5, 34, .06, 16, 26, '#333', 5); b.box('flat', -5, 34, 3, .8, 1.4, '#c4694a', { y: 15.2 }); solid(17, 34, 3, 3);
      for (const [x, z] of [[8, 16], [11, 16], [8, 19]]) { b.box('flat', x, z, 2.2, 1.3, 1.6, '#c4694a'); solid(x, z, 2.2, 1.6); } b.lathe('flat', 20, 20, [[4, 0], [0, 2.6]], '#d8c18c', 14); solid(20, 20, 5, 5); sign(-20, 3, 5.6, 9, 2.4, 'PLAC BUDOWY', { bg: '#f2b61b', fg: '#20242a' }); b.box('flat', -20, 5.8, .2, 2, .2, '#6b4e35'); person(2, 16); person(-22, 18);
    },
    padlocks() {
      lot('#a9a18f'); rows(6, .4, -2); box('house', 3, 25, 24, 4.6, 12, '#efe0bd', { top: null }); b.gable(3, 25, 24, 4.4, 12, 4.6, '#6d4a35', '#efe0bd', .7); doors(9, 18.8, 3, 2.6); b.box('glass', -1, 18.8, 9, 1.8, .3, '#dfeef5', { y: 1 }); sign(3, 4.1, 18.5, 17, 1.4, 'WARSZTAT KŁÓDEK', { bg: '#8a6d2f', fg: '#fff' });
      b.box('flat', -14, 12, 4.6, 4, 1.6, '#d9a93a', { y: .6 }); b.box('flat', -14, 12, 5, .6, 2, '#8b8f92'); b.tube([[-15.5, 4.4, 12], [-15.5, 6, 12], [-14.9, 7.2, 12], [-14, 7.6, 12], [-13.1, 7.2, 12], [-12.5, 6, 12], [-12.5, 4.4, 12]], .4, '#c7ced3', 10); b.cyl(-14, 11.1, .01, 0, .01, '#222'); b.box('flat', -14, 11.1, .5, 1.5, .1, '#22292e', { y: 1.6 }); b.box('flat', -14, 11.1, 1, .8, .1, '#22292e', { y: 2.8 }); solid(-14, 12, 5, 2); person(5, 15);
    },
    none() {},
  };
  K[p.kind]();
}

import * as THREE from '../vendor/three.module.min.js';
function starGeo(x, y, z, b) { const [X, Y, Z] = b.P(x, y, z); return new THREE.OctahedronGeometry(.34, 0).translate(X, Y, Z); }
function plane(b, x, z) {
  b.tube([[x - 17, 3.4, z], [x - 15, 3.3, z], [x, 3.2, z], [x + 13, 3.4, z], [x + 18, 4.4, z]], 1.75, '#f5f6f7', 12);
  b.dome(x - 17, z, 1.6, 2.6, '#f5f6f7'); const f = (p, c = '#dfe3e6') => { b.poly('flat', p, c); b.poly('flat', [...p].reverse(), c); };
  f([[x - 3, 2.8, z], [x + 3, 2.8, z], [x + 8, 3.6, z - 16], [x + 5.5, 3.6, z - 16]]); f([[x - 3, 2.8, z], [x + 3, 2.8, z], [x + 8, 3.6, z + 16], [x + 5.5, 3.6, z + 16]]);
  f([[x + 11, 4.4, z], [x + 17, 4.6, z], [x + 20, 10.4, z], [x + 17, 10.4, z]], '#1d4f91'); f([[x + 13, 4.4, z - 6], [x + 16, 4.4, z], [x + 13, 4.4, z + 6]]);
  for (const s of [-1, 1]) { b.geo('flat', new THREE.CylinderGeometry(1, .85, 3.4, 12).rotateZ(Math.PI / 2).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(...b.P(x - 1, 1.8, z + s * 6))), '#1d4f91'); b.cyl(x + 2, z + s * 2, .3, 0, 2, '#444', 6); }
}
