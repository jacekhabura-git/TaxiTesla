// Handel: trzy rodzaje zleceń, zapasy, brak miejsca w aucie, zapis w trakcie kursu i wyjście. Wymaga serwera na porcie 8123 i Playwrighta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 400 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('BŁĄD', e.stack.slice(0, 400)); });
  const ready = async () => { await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 }); await p.evaluate(() => { __taxi.manual = true; document.getElementById('play').click(); for (let i = 0; i < 40; i++) __taxi.frame(.05, false); }); }, ok = (n, v, i = '') => { if (!v) bad++; console.log(v ? 'ok ' : 'ŹLE', n, JSON.stringify(i)); };
  await ready();
  const r = await p.evaluate(() => {
    const t = __taxi, { G, P, save } = t, step = (k) => { for (let i = 0; i < k; i++) t.frame(.05, false); }, out = {}; t.setMode('trade'); t.useCar('van'); t.refreshOffers(); const gain = [];
    for (let n = 0; n < 18; n++) { for (let i = 0; i < 80 && !G.offers.length; i++) step(1); const o = G.offers[n % 3]; t.accept(n % 3); if (!G.job) break; const m = save.money; let q = 0; while (G.phase !== 'bill' && q++ < 60) { if (G.dest) P.place(G.dest.stop.x, G.dest.stop.z, 0); step(10); } if (G.phase !== 'bill') break; out[o.kind] = (out[o.kind] || 0) + 1; gain.push(Math.round(save.money - m)); document.getElementById('bok').click(); step(4); }
    return { out, gain, done: save.trade.done, sold: save.trade.sold };
  });
  ok('wszystkie rodzaje zleceń', r.done === 18 && Object.keys(r.out).length === 3 && r.gain.every((g) => g > 0), r);
  ok('za małe auto prowadzi do garażu', await p.evaluate(() => { const t = __taxi; t.useCar('klasyk'); for (let i = 0; i < 60 && !t.G.offers.length; i++) t.frame(.05, false); t.G.offers[0].goods = ['metal', 'rtv', 'farby']; t.accept(0); const v = !t.G.job && ['garaz', 'mechanik'].includes(t.G.free?.id); t.G.free = null; t.setDest(null); return v; }));
  const a = await p.evaluate(() => { const t = __taxi, { G, P } = t; t.useCar('skoda'); t.refreshOffers(); const o = G.offers[0]; o.goods = o.goods.slice(0, 3); t.accept(0); P.place(G.dest.stop.x, G.dest.stop.z, 0); for (let i = 0; i < 60; i++) t.frame(.05, false); const s = { phase: G.phase, k: G.job?.k, to: G.job?.to, x: P.x | 0, hour: +G.hour.toFixed(2) }; t.open('pause'); document.getElementById('oExit').click(); return { ...s, title: !document.getElementById('title').hidden, saved: !document.getElementById('saved').hidden, zero: P.x === 0 }; });
  await ready(); const c = await p.evaluate(() => ({ phase: __taxi.G.phase, k: __taxi.G.job?.k, to: __taxi.G.job?.to, x: __taxi.P.x | 0, hour: +__taxi.G.hour.toFixed(2), car: __taxi.save.car, mode: __taxi.save.mode }));
  ok('zapis i powrót w środku kursu', a.phase === 'ride' && a.title && a.saved && c.phase === 'ride' && c.to === a.to && c.k === a.k && Math.abs(c.x - a.x) < 9 && Math.abs(c.hour - a.hour) < .2 && c.car === 'skoda' && c.mode === 'trade', [a, c]);
  // aplikacja na Androida: most dostaje zapis, a po utracie pamięci przeglądarki gra wraca z kopii
  await p.addInitScript(() => { window.TaxiApp = { wczytaj: () => sessionStorage.kopia || '', zamknij: (s) => { sessionStorage.kopia = s; } }; });
  await ready(); await p.evaluate(() => { __taxi.save.money = 777; __taxi.saveExit(); localStorage.clear(); }); const d = await p.evaluate(() => JSON.parse(sessionStorage.kopia).money);
  await p.goto('about:blank'); await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 }); const e = await p.evaluate(() => ({ m: __taxi.save.money, exit: !document.getElementById('exitT').hidden })); ok('zapis w aplikacji', d === 777 && e.exit && e.m === 777, [d, e]);
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
