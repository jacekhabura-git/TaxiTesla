// Prosty kierowca przejeżdża wszystkie trasy wyścigów zwykłym sterowaniem gracza. Wymaga serwera na porcie 8123 i Playwrighta.
// node tests/wyscigi.cjs [pojazd] [poziom 0..1, jak blisko granicy jedzie]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), car = process.argv[2] || 'tesla', nerve = +(process.argv[3] || .85); let bad = 0;
  await Promise.all([0, 1, 2].map(async (k) => {
    const p = await b.newPage({ viewport: { width: 640, height: 400 } }), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
    await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 });
    const r = await p.evaluate(([k, car, nerve]) => {
      const t = __taxi, { G, P } = t; t.manual = true; document.getElementById('play').click(); t.save.gang = { id: 'smoki', rep: 0, done: 0 }; t.useCar(car); t.frame(.05, false); t.startRace(t.TRACKS[k]);
      const key = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c })), st = {}, set = (c, on) => { if (!!st[c] !== !!on) { st[c] = on; key(c, on); } }, pos = [], out = { off: 0 }; let T = 0, side = 0, stuck = 0;
      while (G.phase === 'race' && T < 240) {
        const R = G.race; if (R.set && R.t > 0) {
          const { path, v } = R.T, i = G.nav.idx; let j = i, a = 0; const L = 6 + P.speed * .55; while (j < path.length - 1 && a < L) { a += Math.hypot(path[j + 1].x - path[j].x, path[j + 1].z - path[j].z); j++; }
          const near = R.rivals.map((r) => ({ f: (r.x - P.x) * P.tx + (r.z - P.z) * P.tz, l: (r.x - P.x) * -P.tz + (r.z - P.z) * P.tx, v: r.v })).filter((r) => r.f > 0 && r.f < 7 + P.speed * .6 && r.v < P.speed + 2 && Math.abs(r.l) < 2.4).sort((a, b) => a.f - b.f)[0]; if (near && Math.abs(side) < .1) side = near.l > 0 ? -2.6 : 2.6; if (!near) side *= .97;
          const m = path[j], q = { x: m.x - m.tz * side, z: m.z + m.tx * side }, d = Math.atan2(Math.sin(Math.atan2(q.x - P.x, q.z - P.z) - P.h), Math.cos(Math.atan2(q.x - P.x, q.z - P.z) - P.h)), want = Math.max(6, v[Math.min(v.length - 1, i + 2)] * nerve); set('ArrowLeft', d > .035); set('ArrowRight', d < -.035); set('ArrowDown', P.v > want + 2); set('ArrowUp', P.v < want);
          stuck = P.speed < 1 && R.t > 2 ? stuck + .05 : 0; if (stuck > 2.5) { stuck = 0; out.reset = (out.reset || 0) + 1; document.getElementById('oReset').click(); }
          if (!pos.length || pos[pos.length - 1] !== R.pos) pos.push(R.pos); if (!P.road) out.off += .05; out.t = R.t; out.riv = R.rivals.map((q) => q.done ? +q.done.toFixed(1) : Math.round(q.s - R.me.s) + ' m');
        }
        t.frame(.05, false); T += .05;
      }
      return { trasa: t.TRACKS[k].id, koniec: G.phase, czas: +out.t.toFixed(1), miejsce: t.save.races[t.TRACKS[k].id]?.pos, zmiany: pos.join(''), rywale: out.riv, poza: +out.off.toFixed(1), uszkodzenia: Math.round(P.damage), kasa: t.save.money };
    }, [k, car, nerve]);
    if (r.koniec !== 'bill' || errs.length) bad++; console.log(JSON.stringify(r), errs.join('\n')); await p.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
