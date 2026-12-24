// Autopilot przejeżdża wszystkie zlecenia specjalne w prawdziwej grze (Chromium bez okna).
// Użycie: python3 -m http.server 8123 & node tests/autopilot.cjs [ile]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }), errors = []; p.on('pageerror', (e) => errors.push(e.stack));
  await p.goto(process.env.URL || 'http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 90000 }); await p.click('#play');
  let bad = 0; const n = +(process.argv[2] || 24), skip = +(process.argv[3] || 0); await p.evaluate((k) => { for (let i = 0; i < k; i++) __taxi.save.done.push(i); }, skip); if (process.argv[4]) await p.evaluate((c) => __taxi.useCar(c), process.argv[4]);
  for (let i = 0; i < n; i++) {
    const r = await p.evaluate(() => {
      const t = __taxi, { G, P, save } = t; t.manual = true; let T = 0; const step = () => { t.frame(.05, false); T += .05; };
      while (!G.offers.length && T < 20) step(); const o = G.offers[0], rates = save.rates.length, dmg = P.damage; P.battery = 100; t.accept(0); T = 0; let stuck = 0, maxStuck = 0, where = '';
      while (G.phase !== 'bill' && T < 900) { if (!G.ap) t.setAP(true); step(); if (P.speed < .2) { stuck += .05; if (stuck > maxStuck) { maxStuck = stuck; where = `${P.x | 0},${P.z | 0}`; } } else stuck = 0; }
      const ok = G.phase === 'bill', res = { name: o.name, story: o.story, ok, T: T | 0, ride: G.t | 0, limit: o.limit, comfort: G.comfort | 0, dmg: +(P.damage - dmg).toFixed(1), fines: save.rates.length - rates - (ok ? 1 : 0), stuck: maxStuck | 0, where, at: `${P.x | 0},${P.z | 0}`, stars: save.rates[save.rates.length - 1] };
      if (ok) document.getElementById('bok').click(); return res;
    });
    if (!r.ok || r.dmg > 8 || r.fines) bad++; console.log(JSON.stringify(r)); if (!r.ok) break;
  }
  console.log(JSON.stringify(await p.evaluate(() => ({ money: __taxi.save.money, visited: __taxi.save.visited.length })))); console.log('błędy strony:', errors.length, errors[0] || ''); await b.close(); process.exit(bad > 2 || errors.length ? 1 : 0);
})();
