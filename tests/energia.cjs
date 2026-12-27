// Prąd i paliwo: ostrzeżenie, mapa stacji, objazd w trakcie kursu na autopilocie, osobny bak każdego auta. Wymaga serwera na porcie 8123 i Playwrighta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 400 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('BŁĄD', e.stack.slice(0, 400)); });
  const ok = (n, v, i = '') => { if (!v) bad++; console.log(v ? 'ok ' : 'ŹLE', n, JSON.stringify(i)); };
  await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 });
  await p.evaluate(() => { const t = __taxi; t.manual = true; t.save.visited = t.lots.map((l) => l.id); t.wx.setMode('slonce'); document.getElementById('play').click(); t.step = (n) => { for (let i = 0; i < n; i++) t.frame(.05, false); }; t.step(60); });
  for (const car of ['tesla', 'skoda']) {
    const r = await p.evaluate((car) => {
      const t = __taxi, { G, P, save } = t, $ = (id) => document.getElementById(id), o = {}; if (G.job) $('cancel').click(); t.useCar(car); save.money = 500; P.damage = 0; P.place(0, -95, 0); P.resetToRoad(); P.battery = 60; t.step(40); o.quiet = $('low').hidden;
      t.refreshOffers(); t.accept(0); P.place(G.dest.stop.x, G.dest.stop.z, 0); t.step(50); o.phase = G.phase; const to = G.dest.id; P.place(0, -95, 0); P.resetToRoad(); t.navigate(); t.setAP(true); P.battery = 20; t.step(5); o.warn = !$('low').hidden && $('lowa').textContent + ' | ' + $('lowb').textContent;
      $('low').click(); o.map = !$('bigmap').hidden; const B = [...$('estat').querySelectorAll('button')]; o.list = B.map((q) => q.textContent); B[0].click(); o.closed = $('bigmap').hidden; const st = G.detour?.id, t0 = G.t, m0 = save.money; o.st = st; o.fuel = t.world.pumps.some((q) => q.poi === st); o.gone = (t.step(2), $('low').hidden);
      let n = 0; while (G.detour && n++ < 8000) t.step(1); o.sec = n / 20 | 0; o.full = Math.round(P.battery); o.clock = +(G.t - t0).toFixed(1); o.paid = Math.round(m0 - save.money); o.back = G.dest?.id === to && G.phase === 'ride'; return o;
    }, car);
    ok(`${car}: ostrzeżenie, mapa i powrót do kursu`, r.quiet && r.phase === 'ride' && r.warn && r.map && r.closed && r.gone && r.list.length === 3 && r.full > 97 && r.back && r.clock < 1 && r.paid > 10 && (car === 'tesla' || r.fuel), r);
  }
  ok('każde auto ma własny zapas', await p.evaluate(() => { const t = __taxi, { P } = t; t.useCar('tesla'); P.battery = 33; t.useCar('skoda'); const a = P.battery; t.useCar('tesla'); return a > 90 && P.battery === 33; }));
  ok('złe stanowisko nie ładuje', await p.evaluate(() => { const t = __taxi, { G, P } = t; if (G.job) document.getElementById('cancel').click(); t.useCar('skoda'); P.battery = 40; const c = t.world.chargers.find((q) => q.poi === 'ikea'); P.place(c.x, c.z, 0); t.step(40); window.zle = [P.battery, P.speed]; return P.speed < 1 && P.battery > 39 && P.battery <= 40; }), await p.evaluate(() => window.zle));
  ok('do stacji jest blisko z każdego miejsca', await p.evaluate(() => { const t = __taxi, { P } = t; let m = 0, w = ''; for (const c of ['tesla', 'skoda']) { t.useCar(c); for (const l of t.lots) { P.place(l.stop.x, l.stop.z, 0); const d = t.stations()[0].d; if (d > m) { m = d; w = c + ' ' + l.id; } } } window.far = [w, Math.round(m)]; return m < 2200; }), await p.evaluate(() => window.far));
  await b.close(); process.exit(bad ? 1 : 0);
})();
