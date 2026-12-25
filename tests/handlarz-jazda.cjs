// Autopilot wykonuje po jednym zleceniu handlowym każdego rodzaju. Wymaga serwera na porcie 8123 i Playwrighta. node tests/handlarz-jazda.cjs [pojazd]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  await Promise.all([0, 1, 2].map(async (k) => {
    const p = await b.newPage({ viewport: { width: 480, height: 300 } }), errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300))); await p.goto('http://localhost:8123/'); await p.waitForFunction(() => window.__taxi, null, { timeout: 90000 });
    const r = await p.evaluate(([k, v]) => { const t = __taxi, { G, P } = t; t.manual = true; document.getElementById('play').click(); t.useCar(v); t.setMode('trade'); t.refreshOffers(); const o = G.offers[k]; o.goods = o.goods.slice(0, 3); let T = 0, stuck = 0, worst = 0, at = ''; t.accept(k); while (G.phase !== 'bill' && T < 1100 && G.job) { P.battery = Math.max(P.battery, 60); if (!G.ap) t.setAP(true); t.frame(.05, false); T += .05; stuck = P.speed < .2 ? stuck + .05 : 0; if (stuck > worst) { worst = stuck; at = `${P.x | 0},${P.z | 0}`; } } return { rodzaj: o.kind, trasa: [o.from, ...(o.via || []), o.to].join('>'), koniec: G.phase, km: +(o.dist / 1000).toFixed(1), czas: G.t | 0, limit: o.limit, towar: G.comfort | 0, uszkodzenia: P.damage | 0, postoj: worst | 0, gdzie: at }; }, [k, process.argv[2] || 'skoda']);
    if (r.koniec !== 'bill' || errs.length) bad++; console.log(JSON.stringify(r), errs.join(' ')); await p.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(e.message); process.exit(1); });
