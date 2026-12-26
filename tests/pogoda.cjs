// Pogoda: przyczepność na torze próbnym, samoczynne zmiany, zapis i autopilot w śniegu, burzy i mgle. Wymaga serwera na porcie 8123 i Playwrighta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 300 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('BŁĄD', e.stack.slice(0, 400)); });
  const ready = async () => { await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 }); await p.evaluate(() => { __taxi.manual = true; document.getElementById('play').click(); for (let i = 0; i < 20; i++) __taxi.frame(.05, false); }); }, ok = (n, v, i = '') => { if (!v) bad++; console.log(v ? 'ok ' : 'ŹLE', n, JSON.stringify(i)); };
  await ready();
  const r = await p.evaluate(() => { const { wx, P } = __taxi, W = { colliders: { hit() {} } }, T = { collide() {} }, o = {};
    for (const k of ['slonce', 'mgla', 'deszcz', 'burza', 'snieg']) {
      wx.set(k, true); wx.gust = 0; const R = new P.constructor(); R.wx = wx; R.paved = true; const go = (v) => { R.place(0, 0, 0); R.vz = v; R.pedal = 0; }, up = (gas, brake, steer) => R.update(1 / 60, { gas, brake, steer }, W, T, () => {});
      go(16.7); let n = 0; do up(0, 1, 0); while (R.speed > .3 && n++ < 1200); const stop = R.z; go(16.7); for (let i = 0; i < 90; i++) up(.4, 0, 1); const turn = Math.abs(R.h) * 57.3; go(0); n = 0; while (R.v < 16.7 && n++ < 1800) up(1, 0, 0); o[k] = { stop: +stop.toFixed(1), turn: Math.round(turn), t60: +(n / 60).toFixed(1) };
    } return o; });
  const L = Object.values(r); ok('im gorsza pogoda, tym dłuższe hamowanie i szerszy zakręt', L.every((q, i) => !i || (q.stop > L[i - 1].stop && q.turn <= L[i - 1].turn)) && r.snieg.stop > r.slonce.stop * 2, r);
  const c = await p.evaluate(() => { const { wx } = __taxi, seen = new Set(); wx.setMode('auto'); wx.set('slonce', true); let n = 0; for (let i = 0; i < 40000; i++) { if (wx.update(.25)) n++; seen.add(wx.kind); if (![wx.wet, wx.cover, wx.far, wx.rain].every(Number.isFinite)) return null; } return { n, seen: [...seen] }; });
  ok('pogoda sama się zmienia', c && c.n > 30 && c.seen.length === 6, c);
  await p.evaluate(() => { const { wx } = __taxi; wx.set('snieg', true); wx.left = 100; __taxi.snapshot(); __taxi.store(); }); await ready(); ok('zapis pamięta pogodę', await p.evaluate(() => __taxi.wx.kind === 'snieg' && __taxi.wx.cover > .9));
  await p.evaluate(() => { document.getElementById('oWx').click(); }); await ready(); ok('ustawienie w pauzie', await p.evaluate(() => __taxi.save.wx === 'slonce' && __taxi.wx.kind === 'slonce'));
  for (const k of ['snieg', 'burza', 'mgla']) { const d = await p.evaluate((k) => { const t = __taxi, { G, P, wx } = t; wx.setMode(k); wx.set(k, true); P.damage = 0; P.battery = 100; P.place(0, -95, 0); P.resetToRoad(); t.setDest(t.lot.obi); t.setAP(true); let n = 0, m = 0; while (n++ < 9000 && G.ap && Math.hypot(t.lot.obi.stop.x - P.x, t.lot.obi.stop.z - P.z) > 14) { t.frame(1 / 20, false); m = Math.max(m, P.speed); } return { s: Math.round(n / 20), left: Math.round(Math.hypot(t.lot.obi.stop.x - P.x, t.lot.obi.stop.z - P.z)), dmg: Math.round(P.damage), top: Math.round(m * 3.6) }; }, k); ok('autopilot: ' + k, d.left < 16 && d.dmg < 12, d); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
