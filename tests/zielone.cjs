// Auta mają ruszać na zielonym niezależnie od liczby klatek na sekundę. Wymaga serwera na porcie 8123 i Playwrighta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const res = await Promise.all([20, 60, 120].map(async (fps) => {
    const p = await b.newPage({ viewport: { width: 320, height: 200 } });
    await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 40000 });
    return p.evaluate(async (fps) => {
      const R = await import('/js/roads.js'), t = __taxi, T = t.traffic, dt = 1 / fps; t.manual = true;
      let starts = 0, stuck = 0, worst = 0;
      for (const id of ['kino', 'dworzec']) {
        const l = t.lot[id], s = R.off(l.edge, l.s, l.side * (l.edge.half + 6)); t.P.place(s.x, s.z, 0); T.cars.forEach((c) => (c.dead = true));
        const seen = new Map(); // pierwsze auto przy linii na czerwonym: ile czeka po zmianie na zielone
        for (let k = 0; k < 100 * fps; k++) {
          T.update(dt, t.P);
          for (const c of T.cars) {
            if (c.dead || c.mode !== 'road') { seen.delete(c); continue; }
            const n = R.nodes[c.dir > 0 ? c.e.b : c.e.a]; if (!n.lights) { seen.delete(c); continue; }
            const st = T.phase(n, R.armOf(n, c.e)), left = c.e.len - (c.dir > 0 ? c.e.trimB : c.e.trimA) - c.s - 6.6 - c.len / 2;
            if (st === 'red' && c.v < .1 && left < 3) seen.set(c, 0);
            else if (st === 'green' && seen.has(c)) { const w = seen.get(c) + dt; if (c.v > 1) { starts++; worst = Math.max(worst, w); seen.delete(c); } else if (w > 6) { stuck++; seen.delete(c); } else seen.set(c, w); }
          }
        }
      }
      return { fps, starts, stuck, worst: +worst.toFixed(1) };
    }, fps);
  }));
  await b.close(); for (const r of res) console.log(JSON.stringify(r));
  if (res.some((r) => !r.starts || r.stuck > r.starts * .1)) { console.log('BŁĄD: auta stoją na zielonym'); process.exit(1); }
})().catch((e) => { console.log(e.message); process.exit(1); });
