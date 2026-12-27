// Gangi: dołączanie, zadania z przystankami, zapis, odejście, nocne światła, przerwany wyścig. Wymaga serwera na porcie 8123 i Playwrighta.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 400 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('BŁĄD', e.stack.slice(0, 400)); });
  const ready = async () => { await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 60000 }); await p.evaluate(() => { __taxi.manual = true; document.getElementById('play').click(); for (let i = 0; i < 60; i++) __taxi.frame(.05, false); }); }, ok = (name, v, info = '') => { if (!v) bad++; console.log(v ? 'ok ' : 'ŹLE', name, info); };
  await ready();
  for (const id of ['obwarzanki', 'smoki', 'chmury']) {
    const r = await p.evaluate((id) => {
      const t = __taxi, { G, P } = t, step = (k) => { for (let i = 0; i < k; i++) t.frame(.05, false); }, out = []; t.save.gang = { id, rep: 0, done: 0 }; G.gangJob = null; t.applyUp(); step(40);
      for (let m = 0; m < 7; m++) {
        for (let i = 0; i < 80 && G.phase !== 'free'; i++) step(1); t.acceptGang(); const J = G.job; if (!J) { out.push('brak zlecenia'); break; }
        const go = (l) => { const q = G.dest; P.place(q.stop.x, q.stop.z, 0); step(12); }; let guard = 0; while (G.phase !== 'bill' && guard++ < 40) { if (G.dest) go(); else step(10); }
        out.push(`${J.name}:${J.stops.length}:${G.phase}`); document.getElementById('bok').click(); step(5);
      }
      t.store(); return { out, gang: { ...t.save.gang }, kasa: t.save.money, neon: t.save.gang.id };
    }, id);
    ok(id, r.out.length === 7 && r.out.every((x) => x.endsWith('bill')) && r.gang.done === 5 && r.gang.rep > 0, JSON.stringify(r));
  }
  await ready(); ok('zapis po odświeżeniu', await p.evaluate(() => __taxi.save.gang?.id === 'chmury' && __taxi.save.gang.done === 5));
  const n = await p.evaluate(() => { const t = __taxi, step = (k) => { for (let i = 0; i < k; i++) t.frame(.05, false); }, live = () => t.traffic.cars.filter((c) => !c.dead).length, ph = () => [...new Set(t.traffic.lights ? t.traffic.lights.map((l) => l.phase) : [])]; const o = {}; t.G.hour = 12; step(400); o.day = live(); t.G.hour = 23.5; step(900); o.night = live(); o.n = t.traffic.night; t.G.hour = 5.1; step(400); o.after = live(); o.d = t.traffic.night; return o; });
  ok('nocą prawie pusto, rano wraca ruch', n.n && !n.d && n.night < n.day * .65 && n.after > n.night, JSON.stringify(n));
  const f = await p.evaluate(() => { const t = __taxi, { G, P } = t, step = (k) => { for (let i = 0; i < k; i++) t.frame(.05, false); }, o = {}; t.startRace(t.TRACKS[1]); step(200); o.a = G.phase; document.getElementById('cancel').click(); step(40); o.b = G.phase; o.r = t.traffic.rivals; t.startRace(t.TRACKS[1]); step(200); t.hurt(400, { x: P.x, z: P.z, nx: 1, nz: 0 }, 10); step(10); o.c = !!G.race; step(1500); o.d = G.phase; o.tow = !!G.tow; o.dmg = P.damage; return o; });
  ok('poddanie i laweta w wyścigu', f.a === 'race' && f.b === 'free' && !f.r && !f.c && !f.tow && f.dmg < 100, JSON.stringify(f));
  await p.evaluate(() => { __taxi.close('bill'); __taxi.open('gang'); }); await p.click('.quit'); await p.click('.quit'); ok('odejście z gangu', await p.evaluate(() => __taxi.save.gang === null));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
