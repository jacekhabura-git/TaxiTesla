import * as THREE from '../vendor/three.module.min.js';
import { nodes, edges, nearest, route, routePath, off, armOf, riverDist, river, at } from './roads.js';
import { BOUNDS, RUNWAY, LAKES } from './map.js';
import { buildWorld } from './world.js';
import { Sky } from './sky.js';
import { Traffic } from './traffic.js';
import { Player } from './player.js';
import { makeVehicle, makeTruck, carLight, carMaterial, painted, VEHICLES, PAINTS, TYPES, merge } from './cars.js';
import { Wreck, Smoke } from './damage.js';
import { STATIONS } from './radio.js';
import { autopilot, nearestIdx } from './autopilot.js';
import { STORIES, makeOffers, settle } from './missions.js';
import { GANGS, rankOf, gangOffer, repFor, MISSIONS, TRACKS, trackPath, gridPos, GRID, Rival, RIVALS } from './gangs.js';
import { GOODS, SHOPS, MAX, GOOD_KEYS, SHOP_KEYS, CAPACITY, kindName, freshTrade, fixTrade, missing, rankOf as tradeRank, tradeOffers, settleTrade } from './trade.js';
import { Audio } from './audio.js';
import { Weather, MODES, Fall, coat } from './weather.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const zl = (n) => Math.round(n).toLocaleString('pl-PL') + ' zł', num = (n, d = 1) => n.toFixed(d).replace('.', ',');
const touch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
document.documentElement.classList.toggle('is-touch', touch);

// --- zapis -------------------------------------------------------------------
const KEY = 'taxi-krakow-1', fresh = () => ({ money: 0, rates: [], done: [], visited: [], rides: 0, paint: 'Biała perła', up: {}, radio: 0, sound: true, car: 'tesla', cars: ['tesla', 'van'], low: false, best: 0, all: false, costs: true, dmg: {}, energy: {}, gang: null, races: {}, mode: 'taxi', trade: freshTrade(), paints: {}, state: null, wx: 'auto', at: 0 });
const parse = (s) => { try { return JSON.parse(s || '{}') || {}; } catch { return {}; } }, app = window.TaxiApp?.wczytaj && window.TaxiApp?.zamknij ? window.TaxiApp : null; // most do aplikacji na Androida, w przeglądarce go nie ma
let save = fresh(); { let a = {}; try { a = parse(localStorage.getItem(KEY)); } catch { /* brak dostępu do pamięci przeglądarki */ } const b = app ? parse(app.wczytaj()) : {}; save = { ...save, ...((b.at || 0) > (a.at || 0) ? b : a) }; }
save.radio = STATIONS[save.radio] ? +save.radio : 0; if (!VEHICLES[save.car]) save.car = 'tesla'; if (!save.dmg || typeof save.dmg !== 'object') save.dmg = {}; if (!GANGS[save.gang?.id]) save.gang = null; if (!save.races || typeof save.races !== 'object') save.races = {}; save.trade = fixTrade(save.trade); if (save.mode !== 'trade') save.mode = 'taxi'; if (!save.energy || typeof save.energy !== 'object') save.energy = {}; if (!save.paints || typeof save.paints !== 'object') save.paints = {};
const trading = () => save.mode === 'trade', paintName = (id = save.car) => save.paints[id] || VEHICLES[id].paint || save.paint, paintOf = (id) => PAINTS[paintName(id)] || '#fff', setPaint = (n) => { if (VEHICLES[save.car].paint) save.paints[save.car] = n; else save.paint = n; }; // Škoda ma własny lakier
const store = () => { save.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* gramy bez zapisu */ } };
const rating = () => (save.rates.length ? save.rates.slice(-30).reduce((a, b) => a + b, 0) / Math.min(30, save.rates.length) : 5);

// --- scena -------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .82; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .3, 3200);
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.6 : 2);
const quality = () => { renderer.shadowMap.enabled = !save.low; sky.sun.castShadow = !save.low; renderer.setPixelRatio(save.low ? Math.min(1, ratio) : ratio); sky.reach = save.low ? .67 : 1; cullX = 1e9; scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); resize(); };
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 70 : 58; camera.updateProjectionMatrix(); }

await Promise.race([Promise.all(['800 80px "Barlow Semi Condensed"', '700 40px Barlow', '500 20px Barlow'].map((f) => document.fonts.load(f, 'AZąęśżźłó'))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
await new Promise((r) => setTimeout(r, 30));
const sky = new Sky(scene, renderer, true), before = scene.children.length, world = buildWorld(scene, '"Barlow Semi Condensed", Barlow, sans-serif'), built = scene.children.slice(before);
const traffic = new Traffic(scene, world, touch ? { cars: 24, peds: 30 } : { cars: 36, peds: 46 });
// kafelki miasta schowane w całości za mgłą nie są rysowane, dzięki temu duża mapa nie spowalnia telefonu
const tiles = built.filter((o) => o.isMesh && !o.material.userData?.noShadow).map((o) => { if (!o.isInstancedMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return { o, b: o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere }; }).filter((t) => t.b && t.b.radius < 500);
let cullX = 1e9, cullZ = 0, cullF = 0; const cullTiles = () => { const c = camera.position, m = scene.fog.far * 1.25; if (Math.hypot(c.x - cullX, c.z - cullZ) < 15 && Math.abs(m - cullF) < cullF * .06) return; cullF = m; cullX = c.x; cullZ = c.z; for (const { o, b } of tiles) o.visible = Math.hypot(b.center.x - c.x, b.center.z - c.z) - b.radius < m; };
const lots = world.lots, lot = Object.fromEntries(lots.map((l) => [l.id, l])), P = new Player(), audio = new Audio();
// --- pogoda ------------------------------------------------------------------
const wx = new Weather(), wxU = { wxWet: { value: 0 }, wxCover: { value: 0 }, wxSky: { value: new THREE.Color() } }, falls = [false, true].map((s) => new Fall(THREE, scene, touch ? 1100 : 2400, s)); P.wx = wx; sky.wx = wx; coat(built, wxU); wx.setMode(save.wx);
function weather(dt, run) {
  if (wx.update(dt, run)) toast(wx.k.msg, '', 5); if (wx.thunder && run) audio.thunder(); traffic.mu = wx.grip(0); traffic.rain = wx.rain; traffic.mist = wx.far < 200; carLight.value = Math.max(sky.night, traffic.mist ? .8 : 0); wx.lift = G.mode === 'play' && !G.tow ? (G.cam === 3 ? 42 : G.cam === 1 ? 8 : 0) : 0;
  wxU.wxWet.value = wx.wet; wxU.wxCover.value = wx.cover; wxU.wxSky.value.copy(sky.u.bot.value); for (const f of falls) f.update(dt, wx, P, scene.fog.color);
}
let car = null; const garage = {}; audio.on = save.sound; audio.tune(save.radio); traffic.onBeep = () => audio.beep();
const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4).rotateX(-Math.PI / 2), (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(14, 14, 36, 100); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })()); shade.position.y = .015; shade.renderOrder = 1;
const beam = new THREE.SpotLight('#eaf1ff', 0, 75, .5, .65, 1.1); beam.position.set(0, 1.1, 1.8); beam.target.position.set(0, -.6, 16);
const gang = () => GANGS[save.gang?.id] || {};
// neon pod autem w kolorze gangu
const neon = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.6).rotateX(-Math.PI / 2), (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 8, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.6, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }); })()); neon.position.y = .03; neon.renderOrder = 2;
const vehicle = (id) => garage[id] || (garage[id] = makeVehicle(id, scene.environment));
// w handlu auta są zwykłe: bez koguta TAXI, szachownicy i neonu gangu
const dress = (v) => v.taxi.forEach((m) => { m.visible = !trading(); });
function applyUp() { const { base, comfort, use, h: h2, ...body } = VEHICLES[save.car].phys; car.paint.color.set(paintOf()); for (const b of $('paints').children) b.setAttribute('aria-pressed', b.getAttribute('aria-label') === paintName()); Object.assign(P, body, { h2 }); P.power = base * (save.up.motor ? 1.35 : 1) * (gang().power || 1); neon.material.color.set(gang().color || '#000'); neon.visible = !!save.gang && !trading(); dress(car); P.ev = !VEHICLES[save.car].fuel; P.cap = (save.up.battery ? 1.7 : 1) / use; P.comfortK = comfort * (save.up.susp ? .6 : 1); }
// każdy pojazd pamięta swoje uszkodzenia: d = procent, hits = wgniecenia
const dmg = (id = save.car) => save.dmg[id] || (save.dmg[id] = { d: 0, hits: [] }), wrecks = {}, smoke = new Smoke(scene);
const wreck = (id = save.car) => { if (wrecks[id]) return wrecks[id]; const w = wrecks[id] = new Wreck(vehicle(id)); for (const h of dmg(id).hits) w.dent(h); w.level(dmg(id).d); return w; };
function hurt(d, c, v) { // d = ile procent, c = miejsce uderzenia w świecie
  P.damage = clamp(P.damage + d * (gang().armor || 1), 0, 100); if (G.job?.frag && G.phase === 'ride' && d > 2) { G.comfort = Math.max(0, G.comfort - 30); say(G.job.trade ? 'Bagażnik' : G.job.name, G.job.trade ? 'Brzdęk! Ten towar jest kruchy.' : 'Ostrożnie! To jest kruche!', 3); } const D = dmg(); D.d = P.damage; const cs = Math.cos(P.h), sn = Math.sin(P.h), dx = c.x - P.x, dz = c.z - P.z, r = (n) => Math.round(n * 1000) / 1000;
  const h = [r(clamp(dx * cs - dz * sn, -P.hw, P.hw)), r(.5 + Math.random() * .3), r(clamp(dx * sn + dz * cs, -P.len / 2, P.len / 2)), r(c.nx * cs - c.nz * sn), r(c.nx * sn + c.nz * cs), r(clamp(.03 + v * .017, .05, .3))], w = wreck();
  D.hits.push(h); if (D.hits.length > 30) D.hits.shift(); w.dent(h); w.level(P.damage); P.pull = clamp(P.pull - Math.sign(h[0]) * .4, -1, 1); smoke.burst(c.x, .7, c.z, P.vx, P.vz, Math.min(12, 2 + v | 0), paintOf()); store();
}
function repair() { P.damage = 0; P.pull = 0; save.dmg[save.car] = { d: 0, hits: [] }; wrecks[save.car]?.reset(); store(); }
function useCar(id) { if (car) { scene.remove(car.group); save.energy[save.car] = P.battery; } save.car = id; P.battery = Number.isFinite(save.energy[id]) ? clamp(save.energy[id], 0, 100) : 100; /* każde auto ma własny bak albo baterię */ car = vehicle(id); P.damage = +dmg().d || 0; P.pull = clamp(dmg().hits.reduce((a, h) => a - Math.sign(h[0]) * .4, 0), -1, 1); if (P.damage) wreck(); const p = VEHICLES[id].phys; shade.scale.set(p.hw / .95, 1, p.len / 4.7); beam.position.z = p.len / 2 - .5; neon.scale.set(p.hw / .95, 1, p.len / 4.7); car.group.add(shade, neon, beam, beam.target); scene.add(car.group); applyUp(); }
useCar(save.car);

// znacznik celu i pasażer
const ring = new THREE.Group(); { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), a = g.createLinearGradient(0, 64, 0, 0); a.addColorStop(0, 'rgba(255,255,255,.85)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 4, 64); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#2f7bff', transparent: true, side: THREE.DoubleSide, depthWrite: false }); ring.add(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 3.4, 40, 1, true).translate(0, 1.7, 0), m)); const ar = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2, 4).rotateX(Math.PI).translate(0, 7, 0), new THREE.MeshBasicMaterial({ color: '#f7bd15' })); ring.add(ar); ring.userData = { m, ar }; ring.visible = false; scene.add(ring); }
const rider = new THREE.Group(); { const M = new THREE.MeshLambertMaterial({ vertexColors: true }); const g = merge([[new THREE.CapsuleGeometry(.21, .42, 3, 8).scale(1.1, 1, .75).translate(0, 1.14, 0), '#e2562f'], [new THREE.SphereGeometry(.14, 10, 8).translate(0, 1.66, 0), '#f0c9a8'], [new THREE.SphereGeometry(.15, 10, 6, 0, 6.3, 0, 1.5).rotateX(-.35).translate(0, 1.69, -.015), '#4a3226'], ...[-1, 1].map((s) => [new THREE.CapsuleGeometry(.085, .62, 2, 6).translate(.1 * s, .44, 0), '#2c3442']), [new THREE.CapsuleGeometry(.065, .5, 2, 6).translate(-.3, 1.1, 0), '#e2562f'], [new THREE.BoxGeometry(.34, .5, .2).translate(-.5, .26, 0), '#7a4b2a']]); const m = new THREE.Mesh(g, M); m.castShadow = true; const arm = new THREE.Mesh(merge([[new THREE.CapsuleGeometry(.065, .5, 2, 6).translate(0, .28, 0), '#e2562f'], [new THREE.SphereGeometry(.08, 6, 6).translate(0, .62, 0), '#f0c9a8']]), M); arm.position.set(.26, 1.34, 0); rider.add(m, arm); const load = new THREE.Mesh(merge([[new THREE.BoxGeometry(1.1, 1.7, .5).translate(1.4, .85, 0), '#c79a62'], [new THREE.BoxGeometry(1.12, .1, .52).translate(1.4, 1.2, 0), '#e9dcc0'], [new THREE.BoxGeometry(1.5, .45, .9).translate(1.5, .225, -.9), '#b98a54']]), M); load.castShadow = true; rider.add(load); rider.userData.load = load; rider.userData.arm = arm; rider.visible = false; scene.add(rider); }
// ogień smoka
const fire = new THREE.Mesh(new THREE.ConeGeometry(.9, 4, 10).rotateZ(-Math.PI / 2).translate(0, 0, 0), new THREE.MeshBasicMaterial({ color: '#ff9a2b', transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending })); fire.position.set(...world.dragon); fire.visible = false; scene.add(fire);
// linia trasy na jezdni
const line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#2f7bff', transparent: true, opacity: .78, depthWrite: false, side: THREE.DoubleSide, fog: true })); line.frustumCulled = false; line.renderOrder = 1; scene.add(line);

// --- stan gry -------------------------------------------------------------------
const G = { mode: 'title', phase: 'free', offers: [], job: null, t: 0, comfort: 100, nav: { path: null, idx: 0 }, dest: null, free: null, ap: false, cam: 0, yaw: 0, orbit: 0, hour: 9.5, hold: 0, chargeSum: 0, waitOffers: 1.5, blink: 0, last: {} };
const keys = {}, tkeys = {};
let toastT = 0, sayT = 0;
function toast(t, kind = '', d = 2.8) { const e = $('toast'); e.textContent = t; e.className = 'on ' + kind; toastT = d; }
function say(who, t, d = 5.5) { const e = $('say'); e.replaceChildren(Object.assign(document.createElement('b'), { textContent: who }), t); e.classList.add('on'); sayT = d; }
const pay = (n) => { save.money = Math.max(0, save.money + n); store(); };

const roadDir = (n) => { const p = at(n.e, n.s); return p.tx * P.tx + p.tz * P.tz >= 0 ? 1 : -1; };
function navigate() {
  const g = G.dest; if (!g) { G.nav = { path: null, idx: 0 }; line.visible = false; return; }
  const n = nearest(P.x, P.z, true), r = route({ e: n.e, s: n.s }, { e: g.edge, s: g.s }, roadDir(n), G.ap ? 420 : 90), path = routePath(r); G.nav = { route: r, path, idx: nearestIdx(path, P, 0, 12)[0], len: r.len }; drawLine();
}
function drawLine() {
  const { path, idx } = G.nav; if (!path) return; const pos = [], ix = [], from = Math.max(0, idx), to = Math.min(path.length, from + 70);
  for (let i = from; i < to; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * .55, nz = (b.x - a.x) / l * .55; pos.push(path[i].x - nx, .03, path[i].z - nz, path[i].x + nx, .03, path[i].z + nz); const k = (i - from) * 2; if (i < to - 1) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  line.geometry.dispose(); line.geometry = new THREE.BufferGeometry(); line.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); line.geometry.setIndex(ix); line.visible = true;
}
function setDest(l, color, detour = false) { G.dest = l; G.detour = detour ? l : null; if (!l && G.ap) setAP(false); if (l) { ring.position.set(l.stop.x, 0, l.stop.z); ring.userData.m.color.set(color || '#2f7bff'); } ring.visible = !!l; navigate(); }
// --- prąd i paliwo --------------------------------------------------------------
const LOW = 25, spots = () => (P.ev ? world.chargers : world.pumps), range = () => P.battery * P.cap / .00904; // zasięg w metrach przy 50 km/h
const km = (m) => num(m / 1000) + ' km', words = () => (P.ev ? { low: 'Mało prądu', empty: 'Bateria pusta', to: 'ładowarki', act: 'Ładowanie', done: 'Naładowano', full: 'Bateria pełna' } : { low: 'Mało paliwa', empty: 'Bak pusty', to: 'stacji paliw', act: 'Tankowanie', done: 'Zatankowano', full: 'Bak pełny' });
function stations() { const n = nearest(P.x, P.z, true), d = roadDir(n); return spots().map((c) => { const l = lot[c.poi]; return { l, d: route({ e: n.e, s: n.s }, { e: l.edge, s: l.s }, d, 90).len }; }).sort((a, b) => a.d - b.d); }
// trwający kurs czeka, aż auto będzie pełne, a czas kursu wtedy stoi
function goEnergy(l) { if (G.tow || G.race || !['free', 'pickup', 'ride'].includes(G.phase)) return; G.hold = 0; if (!G.job) G.free = l; setDest(l, '#1b8a4c', true); G.filled = false; close('bigmap'); audio.ok(); toast(`Prowadzę do: ${l.name}. ${G.job ? 'Kurs poczeka, czas stoi.' : 'Zatrzymaj się w kółku albo na stanowisku.'}`, 'good', 4); }
function endDetour(t) { const o = G.job; if (o) setDest(lot[G.phase === 'pickup' ? o.from : o.stops[o.k]], G.phase === 'pickup' ? '#f7bd15' : undefined); else { G.free = null; setDest(null); setAP(false); } if (t) toast(t, 'good', 3); }
function energyStep(dt) {
  const w = words(), slow = P.speed < 1, D = G.detour, atD = D && Math.hypot(D.stop.x - P.x, D.stop.z - P.z) < D.edge.half + 7.6, at = spots().find((c) => Math.hypot(c.x - P.x, c.z - P.z) < c.r) || (atD ? { name: D.name } : null);
  if (at && slow && P.battery < 99.5) { const a = Math.min(100 - P.battery, dt * (P.ev ? 9 : 20)), c = a * (P.ev ? .45 : .6); P.battery += a; G.chargeSum += c; if (save.money > 0) save.money = Math.max(0, save.money - c); if (!G.last.ch) { G.last.ch = 1; toast(`${w.act}: ${at.name}`, 'good'); } if (D) G.filled = true; }
  else if (G.last.ch) { G.last.ch = 0; const s = `${w.done} za ${zl(G.chargeSum)}`; if (G.chargeSum > .5) toast(s); G.chargeSum = 0; store(); }
  if (D && slow && at && P.battery >= 99.5) endDetour(`${w.full}. ${G.job ? 'Wracamy do kursu.' : 'Można jechać.'}`); else if (D && G.filled && !at && Math.hypot(D.stop.x - P.x, D.stop.z - P.z) > 70) endDetour(G.job ? 'Wracamy do kursu.' : '');
  const other = P.ev ? world.pumps : world.chargers; if (slow && !at && P.battery < 90 && other.some((c) => Math.hypot(c.x - P.x, c.z - P.z) < 8)) { if (!G.last.wrong) { G.last.wrong = 1; toast(P.ev ? 'To auto jest elektryczne. Ładowarka stoi obok.' : 'To auto jest na benzynę. Podjedź pod dystrybutor na stacji paliw.', '', 4); } } else if (P.speed > 3) G.last.wrong = 0;
  if (P.battery <= 0 && !G.last.empty) { G.last.empty = 1; toast(`${w.empty}. Dojedź powoli do ${w.to} albo wezwij lawetę w pauzie.`, 'bad', 5); } if (P.battery > 5) G.last.empty = 0;
  if (P.battery < LOW && !G.last.low) { G.last.low = 1; audio.beep(); } if (P.battery > LOW + 5) G.last.low = 0;
}
// czerwony przycisk pod pulpitem: zasięg i najbliższa stacja
function lowHud(dt) {
  const show = P.battery < LOW && !G.detour && !G.race && !G.tow && G.phase !== 'bill'; if (hud.low !== show) { hud.low = show; $('low').hidden = !show; $('hud').classList.toggle('lowe', show); G.lowT = 0; } if (!show) return;
  if ((G.lowT -= dt) <= 0) { G.lowT = 1.5; const s = stations()[0]; put('lowa', P.battery <= 0 ? words().empty : `${words().low}, zasięg ${km(range())}`); put('lowb', s ? `${s.l.name}, ${km(s.d)} · mapa` : ''); $('low').classList.toggle('far', !!s && s.d > range()); }
}
function energyList() {
  const L = stations().slice(0, 3), far = range(); $('estat').replaceChildren(el('b', { textContent: `${P.ev ? 'Najbliższe ładowarki' : 'Najbliższe stacje paliw'} (zasięg ${km(far)})` }), ...L.map(({ l, d }) => el('button', { className: d > far ? 'far' : '', onclick: () => goEnergy(l) }, el('span', { textContent: l.name }), el('em', { textContent: km(d) })))); $('estat').classList.toggle('hot', P.battery < LOW); return L;
}
$('low').onclick = () => { if (!anyOpen()) open('bigmap'); };
const routeLen = (a, b) => route({ e: a.edge, s: a.s }, { e: b.edge, s: b.s }).len;

function refreshOffers() { G.offers = trading() ? tradeOffers(save.trade, lots, P, routeLen, CAPACITY[save.car]) : makeOffers(lots, save.done, P, routeLen, VEHICLES[save.car]); renderOffers(); }
// handlarz zaczyna na placu najbliższego sklepu, przodem do ulicy
function toShop() { const l = SHOP_KEYS.map((s) => lot[s]).sort((a, b) => Math.hypot(a.stop.x - P.x, a.stop.z - P.z) - Math.hypot(b.stop.x - P.x, b.stop.z - P.z))[0], x = 0, z = 10; P.place(l.fx + x * l.nz + z * l.nx, l.fz - x * l.nx + z * l.nz, Math.atan2(-l.nx, -l.nz)); camInit = false; prevSig = null; if (G.mode === 'play') toast(`Zaczynasz pod sklepem: ${SHOPS[l.id].town}`, 'good', 3); }
const startLabel = () => { $('play').textContent = trading() ? 'Ruszam z towarem' : save.rides || save.state ? 'Wracam na postój' : 'Zaczynam zmianę'; };
function setMode(m) { if (m === save.mode) return; save.mode = m; applyUp(); if (m === 'trade') { G.free = null; setAP(false); setDest(null); toShop(); } else if (G.mode === 'title') P.place(...START0); G.offers = []; G.waitOffers = .05; store(); renderMode(); if (G.phase === 'free' && G.mode === 'play') { refreshOffers(); if (m === 'trade' && !save.trade.done) say('Hurt i detal', 'Masz trzy sklepy: w Posądzy, Michałowicach i Świątnikach. Zbieraj towar z hurtowni, a sklepy będą sprzedawać.', 8); } }
const LEAD = $('lead').textContent;
function renderMode() { for (const b of document.querySelectorAll('[data-mode]')) { const on = b.dataset.mode === save.mode; b.setAttribute('aria-pressed', on); } $('lead').textContent = trading() ? 'Wozisz towar z krakowskich hurtowni do swoich sklepów w Posądzy, Michałowicach i Świątnikach.' : LEAD; if (!$('play').disabled) startLabel(); }
function renderOffers() {
  const show = G.phase === 'free' && G.offers.length > 0; $('offers').hidden = !show; if (!show) return; $('ocount').textContent = touch ? `${G.offers.length} w pobliżu` : 'klawisze 1 do 3';
  renderGangRow(); $('olist').replaceChildren(...G.offers.map((o, i) => { const b = document.createElement('button'), n = document.createElement('b'), f = document.createElement('span'), s = document.createElement('small'); b.className = 'offer'; n.textContent = o.name; f.className = 'f'; f.textContent = zl(o.fare); s.textContent = o.trade ? `${kindName[o.kind]}: ${[o.from, ...(o.via || []), o.to].map(shortName).join(' → ')}, ${num(o.dist / 1000)} km${o.rush ? ', pilne' : ''}` : `${lot[o.from].name} → ${lot[o.to].name}, ${num(o.dist / 1000)} km${o.rush ? ', pilne' : ''}`; const tag = o.trade ? (o.goods.length > CAPACITY[save.car] ? `nie zmieści się, weź ${bigEnough(o)}` : o.frag ? 'kruchy towar' : '') : o.need ? (VEHICLES[save.car].cargo ? 'meble' : 'meble, tylko dostawczy') : o.group ? 'grupa, mikrobus płaci więcej' : ''; if (tag) s.append(Object.assign(document.createElement('em'), { textContent: tag })); b.append(n, f, s); b.onclick = () => accept(i); return b; }));
}
const shortName = (id) => (lot[id].good ? GOODS[lot[id].good].short : SHOPS[id] ? SHOPS[id].town : lot[id].name), bigEnough = (o) => (o.goods.length > 3 ? 'dostawczy' : 'kombi albo dostawczy');
function renderGangRow() {
  if (trading()) return renderShopRow(); const r = $('ogang'), n = document.createElement('b'), f = document.createElement('span'), t = document.createElement('small'), g = save.gang; r.className = 'offer' + (g ? ' on' : ''); r.style.setProperty('--gang', gang().color || '#8a949c'); f.className = 'f';
  if (g) { const o = nextJob(); n.textContent = o.name; f.textContent = zl(o.fare); t.textContent = `Zadanie gangu: ${[o.from, ...(o.via || []), o.to].map((q) => lot[q].name).join(' → ')}`; const e = o.frag ? 'kruchy ładunek' : o.rush ? 'pilne' : ''; if (e) t.append(Object.assign(document.createElement('em'), { textContent: e })); }
  else { n.textContent = 'Gangi taksówkarskie'; f.textContent = 'Dołącz'; t.textContent = 'Własne misje i nocne wyścigi'; }
  r.replaceChildren(n, f, t); r.onclick = () => (g ? acceptGang() : open('gang'));
}
function renderShopRow() {
  const r = $('ogang'), n = SHOP_KEYS.reduce((a, s) => a + missing(save.trade, s), 0), el2 = (t, x, c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }); r.className = 'offer'; r.style.setProperty('--gang', '#2f7d4f');
  r.replaceChildren(el2('b', 'Twoje sklepy'), el2('span', 'Zapasy', 'f'), el2('small', n ? `Puste półki: ${n}` : 'Wszystko jest na półkach')); r.onclick = () => open('trade');
}
const nextJob = () => (G.gangJob = G.gangJob?.gang === save.gang.id ? G.gangJob : gangOffer(save.gang, lots, routeLen));
const acceptGang = () => { if (G.phase === 'free' && save.gang) { const o = nextJob(); G.gangJob = null; take({ ...o }); } };
const garageNear = () => [lot.garaz, lot.mechanik].sort((a, b) => Math.hypot(a.stop.x - P.x, a.stop.z - P.z) - Math.hypot(b.stop.x - P.x, b.stop.z - P.z))[0];
function accept(i) { const o = G.offers[i]; if (o && G.phase === 'free') take(o); }
function take(o) {
  if (o.trade && o.goods.length > CAPACITY[save.car]) { const g = garageNear(); G.free = g; setDest(g); toast(`Za dużo towaru na to auto. Weź ${bigEnough(o)}, prowadzę: ${g.name}`, '', 4.5); return; }
  if (o.need && !VEHICLES[save.car].cargo) { const g = garageNear(); G.free = g; setDest(g); toast(`Meble nie wejdą do tego auta. Prowadzę po dostawczy: ${g.name}`, '', 4.5); return; }
  G.job = o; o.k = 0; o.stops = [...(o.via || []), o.to]; G.phase = 'pickup'; G.free = null; G.comfort = 100; G.t = 0; setDest(lot[o.from], '#f7bd15'); audio.ok(); $('offers').hidden = true; sayT = Math.min(sayT, .01); toast(`${o.trade ? 'Jedź po towar' : 'Jedź po pasażera'}: ${lot[o.from].name}`); foldOffers(true); showRider(o);
}
function showRider(o) { const s = lot[o.from], w = off(s.edge, s.s, s.side * (s.edge.half + 1.3)); rider.position.set(w.x, 0, w.z); rider.rotation.y = Math.atan2(-s.nx, -s.nz); rider.visible = true; rider.userData.load.visible = !!(o.need || o.trade); G.wx = w; }
function cancel() { if (!G.job) return; if (G.phase === 'ride') save.rates.push(2); store(); toast(G.phase === 'ride' ? 'Kurs przerwany, ocena spadła' : 'Kurs anulowany'); endJob(); }
function endJob() { G.job = null; G.phase = 'free'; rider.visible = false; setDest(null); G.waitOffers = 1.2; G.offers = []; }
function finish() {
  const o = G.job, r = settle(o, G.comfort, G.t, (VEHICLES[save.car].tip || 1) * (gang().tip || 1)); let rep = null; if (o.gang && save.gang) { if (o.no) save.gang.done = (save.gang.done || 0) + 1; rep = addRep(repFor(r.stars)); } const sale = o.trade ? settleTrade(save.trade, o) : null, before = o.trade ? tradeRank(save.trade.done - 1).i : 0; if (sale) { pay(sale.sum); if (tradeRank(save.trade.done).i > before) toast(`Awans: ${tradeRank(save.trade.done).name}! Zlecenia lepiej płatne`, 'good', 5); } save.rides++; save.rates.push(r.stars); if (o.story !== undefined && !save.done.includes(o.story)) save.done.push(o.story); save.best = Math.max(save.best, o.fare + r.tip); pay(o.fare + r.tip); audio.cash();
  $('bstars').textContent = '★'.repeat(Math.floor(r.stars)) + (r.stars % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(r.stars)); $('btext').textContent = `${o.name}: „${o.end}”`;
  const rows = [[o.trade ? kindName[o.kind] : 'Kurs', zl(o.fare)], [o.trade ? 'Premia' : 'Napiwek', zl(r.tip)], [o.trade ? 'Stan towaru' : 'Komfort', Math.round(G.comfort) + '%'], [r.late ? 'Spóźnienie' : 'Czas', r.late ? r.late + ' s' : 'w terminie'], ...(rep ? [['Szacunek w gangu', rep]] : []), ...(sale ? [[`Utarg sklepów (${sale.sold} szt.)`, zl(sale.sum)]] : []), ['Razem', zl(o.fare + r.tip + (sale?.sum || 0)), 'sum']];
  billRows(rows);
  G.phase = 'bill'; open('bill'); if (save.done.length === STORIES.length && !save.all) { save.all = true; toast('Wszystkie zlecenia specjalne wykonane!', 'good', 5); } store();
}
const billRows = (rows) => $('brows').replaceChildren(...rows.flatMap(([a, b, c]) => [Object.assign(document.createElement('dt'), { textContent: a, className: c || '' }), Object.assign(document.createElement('dd'), { textContent: b, className: c || '' })]));
$('bok').onclick = () => { close('bill'); endJob(); };
function addRep(n) { const g = save.gang, a = rankOf(g.rep), b = rankOf(g.rep = (g.rep || 0) + n); if (b.i > a.i) toast(`Awans w gangu: ${b.name}!`, 'good', 5); return `+${n}, ${b.name}`; }

const jolt = (n, why) => { if (G.phase !== 'ride') return; G.comfort = clamp(G.comfort - n * P.comfortK, 0, 100); if (why) say(G.job.trade ? 'Bagażnik' : G.job.name, G.job.trade ? pickOf(['Coś się przewróciło z tyłu.', 'Brzęknęło. Oby to nie było to drogie.', 'Kartony zmieniły ułożenie.']) : why, 3); };
let hitCool = 0, pedCool = 0;
const fine = (n) => { if (!save.costs) return ''; pay(-n); return ` Mandat ${n} zł`; }; // koszty można wyłączyć w pauzie
function onHit(kind, v, other, c) {
  if (G.tow) return;
  if (kind === 'ped') { if (pedCool > 0) return; pedCool = 3; P.vx *= .3; P.vz *= .3; save.rates.push(1); store(); audio.bad(); toast('Pieszy musiał uskoczyć!' + fine(150), 'bad'); jolt(25, 'Proszę pana! Ostrożnie, ludzie chodzą!'); setAP(false); return; }
  if (v < 1.4 || hitCool > 0) return; hitCool = .7; audio.thud(v); hurt(v * 1.1, c || { x: P.x + P.tx * P.len / 2, z: P.z + P.tz * P.len / 2, nx: -P.tx, nz: -P.tz }, v); jolt(v * 2.4, v > 6 ? pickOf(['Ojej! Wszystko w porządku?', 'To było blisko mojego kolana.', 'Czy to auto ma jeszcze zderzak?']) : null); if (kind === 'car' && v > 3) toast('Stłuczka! Uważaj na inne auta', 'bad'); else if (kind === 'river') toast('Dalej tylko woda', 'bad'); if (v > 4) setAP(false);
}
const pickOf = (a) => a[Math.random() * a.length | 0];

// przewrócony znak albo latarnia: auto traci prędkość i się uszkadza
function onProp(p, v) {
  if (G.tow) return; const lamp = p.kind === 'lamp', d = (lamp ? 7 : 3) + v * (lamp ? .9 : .45), k = lamp ? .5 : .82; P.vx *= k; P.vz *= k; hurt(d, { x: p.x, z: p.z, nx: -p.dx, nz: -p.dz }, v * (lamp ? .9 : .4)); audio.clang(v); jolt(d * 1.6, pickOf(['Ten znak tam stał nie bez powodu!', 'Czy my coś właśnie przewróciliśmy?', 'To chyba nie był skrót.'])); toast(`${lamp ? 'Latarnia przewrócona' : 'Znak przewrócony'}! Stan auta: ${Math.round(100 - P.damage)}%`, 'bad'); if (lamp) setAP(false);
}

function setAP(on) { if (on && G.race) { toast('W wyścigu autopilot odpoczywa.'); return; } if (on && !G.dest) { toast('Autopilot potrzebuje celu. Przyjmij kurs albo wybierz miejsce na mapie.'); on = false; } if (on === G.ap) return; G.ap = on; $('bAP').classList.toggle('on', on); $('bAP').setAttribute('aria-pressed', on); if (on) { audio.ok(); navigate(); } else if (G.mode === 'play') audio.tone(440, .25, .12, 'sine', 0, 300); }

// --- okna -------------------------------------------------------------------
const screens = ['bigmap', 'pause', 'shop', 'cars', 'gang', 'trade', 'bill'], anyOpen = () => screens.some((s) => !$(s).hidden);
function open(id) { $(id).hidden = false; for (const k in keys) keys[k] = 0; for (const k in tkeys) tkeys[k] = 0; if (id === 'bigmap') drawFull(); if (id === 'pause') renderPause(); if (id === 'shop') renderShop(); if (id === 'cars') renderCars(); if (id === 'gang') renderGang(); if (id === 'trade') renderTrade(); }
function close(id) { $(id).hidden = true; }
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => close(b.dataset.close)));
function renderPause() {
  $('oSound').textContent = `Dźwięk: ${save.sound ? 'włączony' : 'wyłączony'}`; $('oRadio').textContent = `Radio: ${STATIONS[save.radio]}`; $('oQual').textContent = `Grafika: ${save.low ? 'oszczędna' : 'pełna'}`; $('oTime').textContent = `Pora dnia: ${String(Math.floor(G.hour)).padStart(2, '0')}:${String(Math.floor(G.hour % 1 * 60)).padStart(2, '0')}, przesuń o 3 godziny`; $('oWx').textContent = `Pogoda: ${save.wx === 'auto' ? `zmienna, teraz ${wx.k.name}` : `zawsze ${wx.k.name}`}`; $('oTow').textContent = `Laweta do ${words().to} (80 zł)`; $('oWipe').textContent = 'Zacznij grę od nowa'; $('oCost').textContent = `Koszty mandatów i napraw: ${save.costs ? 'włączone' : 'wyłączone'}`; $('oTow').disabled = !!G.tow || !!G.race; $('oReset').disabled = !!G.tow; $('oGang').textContent = save.gang ? `Gang i nocne wyścigi: ${gang().name}` : 'Gangi i nocne wyścigi'; $('oGang').disabled = !!G.tow || !!G.race; $('oTime').disabled = !!G.race; $('oTrade').textContent = 'Handel: sklepy i zapasy'; $('oTrade').disabled = !!G.tow || !!G.race;
  $('stats').textContent = `Kursy: ${save.rides}. Zlecenia specjalne: ${save.done.length} z ${STORIES.length}. Miejsca: ${save.visited.length} z ${lots.length}. Najlepszy kurs: ${zl(save.best)}.`;
}
$('oSound').onclick = () => { save.sound = !save.sound; audio.mute(save.sound); store(); renderPause(); };
const nextRadio = () => { save.radio = (save.radio + 1) % STATIONS.length; audio.tune(save.radio); store(); $('bRadio').classList.toggle('on', !!save.radio); }; $('bRadio').classList.toggle('on', !!save.radio);
$('oRadio').onclick = () => { nextRadio(); renderPause(); }; const radioKey = () => { nextRadio(); toast(`Radio: ${STATIONS[save.radio]}`, '', 1.8); }; $('bRadio').onclick = radioKey;
$('oQual').onclick = () => { save.low = !save.low; store(); quality(); renderPause(); };
$('oExit').onclick = $('exitT').onclick = saveExit;
$('oTrade').onclick = () => { close('pause'); open('trade'); }; for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { if (G.job) { toast('Najpierw dokończ albo anuluj obecny kurs'); return; } audio.ok(); setMode(b.dataset.mode); if (!$('trade').hidden) renderTrade(); }; renderMode();
$('oGang').onclick = () => { close('pause'); open('gang'); };
$('oCost').onclick = () => { save.costs = !save.costs; store(); renderPause(); };
$('oWx').onclick = () => { save.wx = MODES[(MODES.indexOf(save.wx) + 1) % MODES.length]; wx.setMode(save.wx); store(); renderPause(); };
$('oTime').onclick = () => { G.hour = (G.hour + 3) % 24; renderPause(); };
$('oReset').onclick = () => { if (G.race?.set) { const p = G.race.T.path[G.nav.idx]; P.place(p.x, p.z, Math.atan2(p.tx, p.tz)); } else if (!G.race) { P.resetToRoad(); navigate(); } camInit = false; close('pause'); };
$('oTow').onclick = () => { const c = [...spots()].sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; pay(-80); const l = lot[c.poi]; P.place(c.x, c.z, Math.atan2(-l.nx, -l.nz)); navigate(); close('pause'); toast(`Laweta dowiozła auto: ${c.name}`); };
$('oWipe').onclick = (e) => { if (e.target.dataset.sure) { save = fresh(); store(); location.reload(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Na pewno? Dotknij jeszcze raz, postęp zniknie'; } };
const SHOP = [['battery', 'Większa bateria albo bak', 'Zasięg każdego auta dłuższy o 70%', 600], ['motor', 'Mocniejszy silnik', 'Szybszy start spod świateł', 800], ['susp', 'Miękkie zawieszenie', 'Pasażerowie mniej czują wstrząsy', 500]];
function renderShop() {
  $('shopm').textContent = zl(save.money); const fix = save.costs ? Math.ceil(P.damage * 2.5) : 0, row = (t, s, price, off, fn) => { const b = document.createElement('button'), l = document.createElement('span'), r = document.createElement('span'); l.textContent = t; if (s) l.append(Object.assign(document.createElement('small'), { textContent: s })); r.textContent = price; b.append(l, r); b.disabled = off; b.onclick = () => { fn(); applyUp(); store(); audio.cash(); renderShop(); }; return b; };
  const swap = row('Zmień pojazd', 'Tesla, Škoda kombi, dostawczy i inne', 'Garaż', false, () => {}); swap.onclick = () => { close('shop'); open('cars'); }; $('shopl').replaceChildren(swap, row('Naprawa', P.damage < 1 ? 'Auto jest całe' : `Uszkodzenia ${Math.round(P.damage)}%`, fix || P.damage < 1 ? zl(fix) : 'Za darmo', P.damage < 1 || save.money < fix, () => { pay(-fix); repair(); }), ...SHOP.map(([k, t, s, c]) => row(t, s, save.up[k] ? 'Zamontowane' : zl(c), !!save.up[k] || save.money < c, () => { pay(-c); save.up[k] = 1; })), ...Object.keys(PAINTS).map((n) => row(`Lakier: ${n.toLowerCase()}`, '', paintName() === n ? 'Obecny' : zl(60), paintName() === n || save.money < 60, () => { pay(-60); setPaint(n); })));
}

// --- garaż -------------------------------------------------------------------
const thumbs = {};
function thumb(id) { // miniatura renderowana z prawdziwego modelu
  dress(vehicle(id)); const key = id + save.mode + paintName(id) + dmg(id).hits.map((h) => h[2]).join(); if (dmg(id).hits.length) wreck(id); if (thumbs[key]) return thumbs[key];
  const v = vehicle(id), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1.7, .1, 60), par = v.group.parent, pos = v.group.position.clone(), rot = v.group.rotation.y, L = VEHICLES[id].phys.len; S.background = new THREE.Color('#dfe6eb'); S.environment = scene.environment;
  const sun = new THREE.DirectionalLight('#fff', 2.6); sun.position.set(4, 7, 5); S.add(sun, new THREE.HemisphereLight('#fff', '#9aa3a8', 1.6), v.group); v.group.position.set(0, 0, 0); v.group.rotation.y = 0; v.paint.color.set(paintOf(id)); shade.visible = beam.visible = false;
  C.position.set(L * 1.15, L * .55, L * 1.55); C.lookAt(0, .75, 0); renderer.setPixelRatio(1); renderer.setSize(510, 300, false); renderer.render(S, C); thumbs[key] = renderer.domElement.toDataURL('image/jpeg', .86);
  shade.visible = beam.visible = true; if (par) par.add(v.group); else S.remove(v.group); v.group.position.copy(pos); v.group.rotation.y = rot; renderer.setPixelRatio(save.low ? Math.min(1, ratio) : ratio); resize(); renderer.render(scene, camera); return thumbs[key];
}
function renderCars() {
  $('carsm').textContent = zl(save.money); $('carl').replaceChildren(...Object.entries(VEHICLES).map(([id, v]) => {
    const own = !v.price || save.cars.includes(id), cur = save.car === id, [b, im, n, d, a] = ['button', 'img', 'b', 'small', 'span'].map((t) => document.createElement(t)); im.src = thumb(id); im.alt = ''; n.textContent = v.name; d.textContent = v.desc + (trading() ? ` Mieści towar z ${CAPACITY[id]} hurtowni.` : '') + (dmg(id).d > 3 ? ` Stan ${Math.round(100 - dmg(id).d)}%.` : ''); d.textContent += v.fuel ? ' Na benzynę.' : ' Elektryczna.'; a.textContent = cur ? 'Tym jedziesz' : own ? 'Wybierz' : `Kup za ${zl(v.price)}`; b.className = cur ? 'cur' : ''; b.append(im, n, d, a); b.disabled = cur || (!own && save.money < v.price);
    b.onclick = () => { if (!own) { pay(-v.price); save.cars.push(id); audio.cash(); } else audio.ok(); useCar(id); if (G.detour) endDetour(); camInit = false; store(); if (G.phase === 'free') { G.offers = []; G.waitOffers = .4; } renderCars(); }; return b;
  }));
}

// --- mapa -------------------------------------------------------------------
const MS = .36, mw = (BOUNDS.x1 - BOUNDS.x0) * MS, mh = (BOUNDS.z1 - BOUNDS.z0) * MS, base = document.createElement('canvas'); base.width = mw * 2; base.height = mh * 2;
function paintMap(g, k) { // k = piksele na metr
  const X = (x) => (x - BOUNDS.x0) * k, Z = (z) => (z - BOUNDS.z0) * k; g.fillStyle = '#dfe8cf'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.lineCap = g.lineJoin = 'round';
  const pl = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1])))); g.stroke(); };
  g.fillStyle = '#ece6d8'; for (const e of edges) if (['old', 'blok', 'office'].includes(e.fill)) for (const p of e.pts) { g.beginPath(); g.arc(X(p[0]), Z(p[1]), 46 * k, 0, 7); g.fill(); }
  g.fillStyle = '#b9d893'; g.beginPath(); g.ellipse(X(-470), Z(0), 130 * k, 88 * k, 0, 0, 7); g.fill(); pl(river.pts, 52 * k, '#8fc3e0'); for (const [x, z, a, b] of LAKES) { g.fillStyle = '#8fc3e0'; g.beginPath(); g.ellipse(X(x), Z(z), a * k, b * k, 0, 0, 7); g.fill(); } g.lineCap = 'butt'; pl([[RUNWAY.x0, RUNWAY.z], [RUNWAY.x1, RUNWAY.z]], RUNWAY.half * 2 * k, '#8b9095'); g.setLineDash([20 * k, 14 * k]); pl([[RUNWAY.x0 + 40, RUNWAY.z], [RUNWAY.x1 - 40, RUNWAY.z]], 2.5 * k, '#fff'); g.setLineDash([]); g.lineCap = 'round';
  for (const e of edges) pl(e.pts, (e.half * 2 + 9) * k, '#b7b9b6'); for (const e of edges) pl(e.pts, (e.half * 2 + 4) * k, e.main || e.limit > 60 ? '#ffdf80' : '#ffffff');
  return { X, Z };
}
paintMap(base.getContext('2d'), MS * 2);
const dot = (g, x, y, r, c, ring2 = '#fff') => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(1.5, r * .3); g.strokeStyle = ring2; g.stroke(); };
const mini = $('mini').getContext('2d');
function drawMini() {
  const S = 340, k = P.speed > 14 ? .62 : .85, g = mini; g.save(); g.fillStyle = '#dfe8cf'; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .62); g.rotate(P.h - Math.PI); g.scale(k, k); g.translate(-P.x, -P.z);
  g.drawImage(base, BOUNDS.x0, BOUNDS.z0, BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0);
  if (G.nav.path) { g.strokeStyle = '#2466d8'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); for (let i = G.nav.idx; i < G.nav.path.length; i++) g.lineTo(G.nav.path[i].x, G.nav.path[i].z); g.stroke(); }
  for (const l of lots) if (Math.hypot(l.stop.x - P.x, l.stop.z - P.z) < 420) dot(g, l.stop.x + l.nx * 12, l.stop.z + l.nz * 12, 9, l.color);
  for (const c of spots()) if (Math.hypot(c.x - P.x, c.z - P.z) < 420) dot(g, c.x, c.z, 13, '#1b8a4c');
  g.restore();
  if (G.dest) { const dx = G.dest.stop.x - P.x, dz = G.dest.stop.z - P.z, a = P.h - Math.PI, x = (dx * Math.cos(a) - dz * Math.sin(a)) * k, y = (dx * Math.sin(a) + dz * Math.cos(a)) * k, m = Math.min(1, 150 / Math.max(1, Math.abs(x)), (y < 0 ? 190 : 110) / Math.max(1, Math.abs(y))); dot(g, S / 2 + x * m, S * .62 + y * m, 13, G.phase === 'pickup' ? '#f7bd15' : '#2466d8'); }
  g.save(); g.translate(S / 2, S * .62); g.beginPath(); g.moveTo(0, -18); g.lineTo(13, 14); g.lineTo(0, 7); g.lineTo(-13, 14); g.closePath(); g.fillStyle = '#cf2027'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fill(); g.restore();
}
function drawFull() {
  const near3 = energyList(); $('vis').textContent = `${save.visited.length} z ${lots.length} miejsc odwiedzonych`; const c = $('full'), W = 1500, k = W / (BOUNDS.x1 - BOUNDS.x0), H = (BOUNDS.z1 - BOUNDS.z0) * k, d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; const g = c.getContext('2d'); const { X, Z } = paintMap(g, k * d);
  if (G.nav.path) { g.strokeStyle = '#2466d8'; g.lineWidth = 4 * d; g.beginPath(); for (let i = G.nav.idx; i < G.nav.path.length; i++) g.lineTo(X(G.nav.path[i].x), Z(G.nav.path[i].z)); g.stroke(); }
  g.font = `700 ${19 * d}px Barlow, sans-serif`; g.fillStyle = 'rgba(40,55,45,.5)'; g.textAlign = 'center'; for (const [t, x, z] of [['RUDAWA', -2480, -850], ['ZABIERZÓW', -1870, -800], ['BALICE', -1200, -140], ['Cholerzyn', -1660, 165], ['KRAKÓW', -120, -640], ['Las Zabierzowski', -2130, -420], ['Błonia', -470, 8], ['Wisła', -900, 340], ['NOWA HUTA', 890, -300], ['MICHAŁOWICE', 250, -1335], ['POSĄDZA', 1690, -880], ['ŚWIĄTNIKI GÓRNE', 10, 1290]]) g.fillText(t, X(x), Z(z));
  // etykiety rozsuwane, gdy na siebie nachodzą
  const boxes = [], fs = 12.5 * d; g.font = `700 ${fs}px Barlow, sans-serif`; const pts = lots.map((l) => ({ l, x: X(l.stop.x + l.nx * 14), y: Z(l.stop.z + l.nz * 14) })); for (const p of pts) boxes.push([p.x - 8 * d, p.y - 8 * d, p.x + 8 * d, p.y + 8 * d]);
  for (const p of pts) { const t = p.l.name.replace('Szkoła Podstawowa w Rudawie', 'Szkoła Podstawowa').replace('Kościół w Rudawie', 'Kościół'), w = g.measureText(t).width, h = fs * 1.15; let b = null; for (const [ax, ay] of [[1, 0], [-1, 0], [0, -1], [0, 1], [.7, -1.1], [-.7, -1.1], [.7, 1.1], [-.7, 1.1], [0, -2.2], [0, 2.2], [1, -2], [-1, 2]]) { const cx = p.x + ax * (w / 2 + 11 * d), cy = p.y + ay * (h * .5 + 9 * d), q = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; if (q[0] < 2 || q[2] > c.width - 2 || q[1] < 2 || q[3] > c.height - 2) continue; if (!boxes.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) { b = q; break; } } if (!b) continue; boxes.push(b); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4 * d; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(t, b[0], (b[1] + b[3]) / 2); g.fillStyle = '#15191d'; g.fillText(t, b[0], (b[1] + b[3]) / 2); }
  for (const p of pts) { const v = save.visited.includes(p.l.id); dot(g, p.x, p.y, 6.5 * d, v ? p.l.color : '#fff', v ? '#fff' : p.l.color); } g.textBaseline = 'alphabetic';
  for (const q of spots()) { const hot = near3.some((s) => s.l.id === q.poi), z = d * (hot ? 1.5 : 1), x = X(q.x) + (hot ? 0 : 10 * d), y = Z(q.z) + (hot ? -24 : 10) * d; if (hot) { g.beginPath(); g.arc(x, y, 12 * z, 0, 6.3); g.fillStyle = P.battery < LOW ? '#cf2027' : '#1b8a4c'; g.lineWidth = 3 * d; g.strokeStyle = '#fff'; g.stroke(); g.fill(); }
    g.beginPath(); if (P.ev) { g.moveTo(x + 2 * z, y - 7 * z); g.lineTo(x - 5 * z, y + z); g.lineTo(x, y + z); g.lineTo(x - 2 * z, y + 7 * z); g.lineTo(x + 5 * z, y - z); g.lineTo(x, y - z); } else { g.moveTo(x, y - 7 * z); g.bezierCurveTo(x + 3 * z, y - 3 * z, x + 5 * z, y, x + 5 * z, y + 2.5 * z); g.arc(x, y + 2.5 * z, 5 * z, 0, Math.PI); g.bezierCurveTo(x - 5 * z, y, x - 3 * z, y - 3 * z, x, y - 7 * z); } g.closePath(); if (!hot) { g.lineWidth = 3 * d; g.strokeStyle = '#fff'; g.stroke(); } g.fillStyle = hot ? '#fff' : '#1b8a4c'; g.fill(); }
  g.save(); g.translate(X(P.x), Z(P.z)); g.rotate(Math.PI - P.h); g.beginPath(); g.moveTo(0, -12 * d); g.lineTo(8 * d, 9 * d); g.lineTo(0, 4 * d); g.lineTo(-8 * d, 9 * d); g.closePath(); g.fillStyle = '#cf2027'; g.strokeStyle = '#fff'; g.lineWidth = 3 * d; g.stroke(); g.fill(); g.restore();
  const s = $('mapscroll'); s.scrollLeft = (P.x - BOUNDS.x0) * k - s.clientWidth / 2; s.scrollTop = (P.z - BOUNDS.z0) * k - s.clientHeight / 2;
  c.onclick = (ev) => { const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / k + BOUNDS.x0, z = (ev.clientY - r.top) / k + BOUNDS.z0, l = [...lots].sort((a, b) => Math.hypot(a.stop.x - x, a.stop.z - z) - Math.hypot(b.stop.x - x, b.stop.z - z))[0]; if (Math.hypot(l.stop.x - x, l.stop.z - z) > 110 || G.tow || G.race) return; if (spots().some((c) => c.poi === l.id) && (G.job || P.battery < 60)) { goEnergy(l); return; } if (G.job) { toast('Najpierw dokończ kurs albo go anuluj'); return; } G.free = l; setDest(l); close('bigmap'); toast(`Nawigacja: ${l.name}`); };
}

// --- sterowanie ---------------------------------------------------------------
const MAP = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode !== 'play') { close('cars'); return; } const o = screens.find((s) => s !== 'bill' && !$(s).hidden); if (o) close(o); else if (!anyOpen()) open('pause'); return; }
  if (e.code === 'KeyM' && G.mode === 'play') { if (!$('bigmap').hidden) close('bigmap'); else if (!anyOpen()) open('bigmap'); return; }
  if (G.mode !== 'play' || anyOpen()) return;
  if (MAP[e.code]) { keys[MAP[e.code]] = 1; e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'KeyC') nextCam(); else if (e.code === 'KeyF') setAP(!G.ap); else if (e.code === 'KeyH') audio.horn(); else if (e.code === 'KeyE') $('action').hidden || $('action').click(); else if (e.code === 'KeyR') radioKey(); else if (e.code === 'KeyB') { if (!G.tow && !G.race) open('bigmap'); } else if (e.code === 'KeyG') { if (!G.tow && !G.race) open('gang'); } else if (e.code === 'Digit4') { if (!trading()) acceptGang(); else if (!G.tow && !G.race) open('trade'); } else if (e.code === 'KeyT') { if (G.phase === 'free' && !G.tow) { setMode(trading() ? 'taxi' : 'trade'); toast(trading() ? 'Tryb handlarza' : 'Tryb taxi', '', 1.8); } } else if (/Digit[123]/.test(e.code)) accept(+e.code[5] - 1);
});
addEventListener('keyup', (e) => { if (MAP[e.code]) keys[MAP[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.querySelectorAll('#touch [data-k]').forEach((b) => { const k = b.dataset.k, up = () => { tkeys[k] = 0; b.classList.remove('dn'); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* zdarzenie syntetyczne */ } tkeys[k] = 1; b.classList.add('dn'); if (k === 'horn') audio.horn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); });
addEventListener('contextmenu', (e) => e.preventDefault());
let drag = null; $('view').addEventListener('pointerdown', (e) => { drag = [e.clientX, G.yaw]; }); addEventListener('pointermove', (e) => { if (drag && G.mode === 'play') { G.yaw = drag[1] - (e.clientX - drag[0]) * .006; G.yawT = 1.6; } }); addEventListener('pointerup', () => (drag = null));
$('gTitle').onclick = () => open('cars');
const nextCam = () => { G.cam = (G.cam + 1) % 4; toast(['Kamera za autem', 'Kamera z daleka', 'Kamera z maski', 'Widok z góry'][G.cam], '', 1.2); };
$('bCam').onclick = nextCam; $('bPause').onclick = () => open('pause'); $('bAP').onclick = () => setAP(!G.ap); $('mini').onclick = () => open('bigmap'); $('mini').onkeydown = (e) => { if (e.key === 'Enter') open('bigmap'); }; $('cancel').onclick = cancel;
const foldTrip = (f) => { $('trip').classList.toggle('fold', f); $('tfold').setAttribute('aria-expanded', !f); }; $('tfold').onclick = () => { save.tripOpen = !save.tripOpen; foldTrip(!save.tripOpen); store(); }; foldTrip(!save.tripOpen); // na telefonie zlecenie to jeden pasek, reszta po dotknięciu
const foldOffers = (f) => { if (!touch) f = false; $('olist').hidden = $('ogang').hidden = $('omode').hidden = f; $('ohead').setAttribute('aria-expanded', !f); }; $('ohead').onclick = () => foldOffers(!$('olist').hidden); foldOffers(touch && innerHeight < 520);
$('action').onclick = () => G.act && G.act();
$('paints').replaceChildren(...Object.entries(PAINTS).map(([n, c]) => { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = c; b.append(i); b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', n === paintName()); b.onclick = () => { setPaint(n); applyUp(); store(); }; return b; }));
if (touch) $('keys').textContent = 'Strzałki po lewej skręcają, pedały są po prawej. Przeciągnij palcem, żeby się rozejrzeć. Dotknij mapy, żeby ją powiększyć.';

// --- pętla --------------------------------------------------------------------
const start = off(edges[0], edges[0].trimA + 34, edges[0].half / 2); const START0 = [start.x, start.z, Math.atan2(start.tx, start.tz)]; P.place(...START0);
const camP = new THREE.Vector3(), camT = new THREE.Vector3(); let camInit = false;
function moveCamera(dt) {
  if (G.tow && G.tow.t < G.tow.out) { const [x, y, z] = G.tow.cam; camera.position.set(x, y, z); camera.lookAt(...G.tow.look); camInit = false; return; }
  if (G.mode === 'title') { G.orbit += dt * .09; const a = P.h + 2.5 + Math.sin(G.orbit) * .5, w = innerWidth > innerHeight; camera.position.set(P.x + Math.sin(a) * 7.4, 2.1, P.z + Math.cos(a) * 7.4); const s = w ? 2.4 : 0; camera.lookAt(P.x - Math.cos(a) * s, w ? 1.5 : -1.1, P.z + Math.sin(a) * s); camInit = false; return; }
  if (!drag) { G.yawT = (G.yawT || 0) - dt; if (G.yawT < 0) G.yaw *= Math.exp(-3 * dt); } if (Math.abs(G.yaw) > Math.PI) G.yaw -= Math.sign(G.yaw) * Math.PI * 2;
  const back = P.v < -2 ? 0 : 0, h = P.h + G.yaw + back, fx = Math.sin(h), fz = Math.cos(h), port = innerWidth < innerHeight;
  if (G.cam === 2) { camera.position.set(P.x + P.tx * (P.len / 2 - .9), P.h2 * .82 + .15, P.z + P.tz * (P.len / 2 - .9)); camera.lookAt(P.x + Math.sin(h) * 20, P.h2 * .7, P.z + Math.cos(h) * 20); camInit = false; return; }
  if (G.cam === 3) { camP.set(P.x, 62, P.z); camera.up.set(P.tx, 0, P.tz); camera.position.copy(camP); camera.lookAt(P.x + P.tx * 6, 0, P.z + P.tz * 6); camera.up.set(0, 1, 0); camInit = false; return; }
  let D = (G.cam ? 13 : 6.9) + (P.len - 4.7) * .7 + (P.h2 - 1.45) * 1.6 + P.speed * .06 + (port ? 1.4 : 0); const H = (G.cam ? 6 : 2.75) + (P.h2 - 1.45) * .75 + (port ? .7 : 0); for (; D > 3; D -= .6) if (!world.colliders.hit(P.x - fx * D, P.z - fz * D, .4)) break;
  const T = new THREE.Vector3(P.x - fx * D, H, P.z - fz * D); if (!camInit) { camP.copy(T); camT.set(P.x, 1.2, P.z); camInit = true; }
  const k = 1 - Math.exp(-dt * 7); camP.x += P.vx * dt * .85; camP.z += P.vz * dt * .85; camP.lerp(T, k); camT.set(P.x + fx * 4.5, 1.25, P.z + fz * 4.5); camera.position.copy(camP); camera.lookAt(camT);
}
// --- laweta: podjeżdża, czarny ekran, wyjazd z warsztatu ---------------------------------
const TOW_COST = 250; let truck = null;
function startTow() {
  if (G.race) endRace();
  const lost = G.phase === 'ride' || G.phase === 'pickup', name = G.job?.name; if (G.phase === 'ride') save.rates.push(1); setAP(false); if (G.job) endJob(); G.free = null; setDest(null); G.phase = 'tow'; G.offers = []; G.hold = 0; store();
  if (!truck) { truck = makeTruck(); scene.add(truck.group); }
  const n = nearest(P.x, P.z, true), e = n.e, room = (d) => (d > 0 ? n.s : e.len - n.s), d0 = roadDir(n), d = room(d0) > 26 || room(d0) >= room(-d0) ? d0 : -d0, gap = P.len / 2 + truck.len / 2 + 2.2, s1 = clamp(n.s - d * gap, 1, e.len - 1), s0 = clamp(s1 - d * 40, 1, e.len - 1);
  const pos = (s) => { const p = off(e, s, d * e.half / 2); return { x: p.x, z: p.z, h: Math.atan2(p.tx * d, p.tz * d) }; }, a = pos(s1);
  for (const c of traffic.cars) if (!c.dead && (Math.hypot(c.x - a.x, c.z - a.z) < 14 || Array.from({ length: 9 }, (_, i) => pos(s0 + (s1 - s0) * i / 8)).some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 7))) { c.dead = true; c.x = 0; c.z = -9999; }
  // kamera z boku, po stronie bez ścian i drzew
  const mx = (P.x + a.x) / 2, mz = (P.z + a.z) / 2, fx = Math.sin(a.h), fz = Math.cos(a.h); let cam = null; for (const D of [12, 9.5, 7.5]) for (const q of [1, -1]) for (const k of [5, 0, 9]) { const x = P.x + fz * q * D + fx * k, z = P.z - fx * q * D + fz * k; if (!cam && ![0, .3, .6].some((u) => world.colliders.hit(x + (mx - x) * u, z + (mz - z) * u, .5))) cam = [x, 3.4, z]; }
  G.tow = { t: 0, out: 7.4, s0, s1, pos, cam: cam || [P.x + fx * 9, 9, P.z + fz * 9], look: [mx, 1, mz], lost }; truck.group.visible = true; audio.bad();
  toast('Auto nie pojedzie dalej. Laweta już jedzie.', 'bad', 4.5); if (lost) say(name || 'Centrala', 'No to po kursie. Zadzwonię po inną taksówkę.', 4.5);
}
function towStep(dt) {
  const T = G.tow, t0 = T.t; T.t += dt; const at2 = (x) => t0 < x && T.t >= x, F = $('fade');
  const k = clamp(T.t / 4.6, 0, 1), q = T.pos(T.s0 + (T.s1 - T.s0) * (1 - (1 - k) ** 2)); truck.group.position.set(q.x, 0, q.z); truck.group.rotation.y = q.h; truck.lamps.forEach((l, i) => (l.material.emissiveIntensity = Math.sin(T.t * 11 + i * Math.PI) > 0 ? 4 : .2)); if (at2(4.5)) audio.beep();
  if (at2(5.7)) { F.children[0].textContent = 'Warsztat'; F.children[1].textContent = (T.lost ? 'Kurs się nie udał. ' : '') + (save.costs ? `Laweta i naprawa: ${zl(Math.min(TOW_COST, save.money))}` : 'Laweta i naprawa za darmo'); F.classList.add('on'); }
  if (at2(6.6)) { const l = lot.mechanik; if (save.costs) pay(-TOW_COST); repair(); applyUp(); P.battery = Math.max(P.battery, 60); truck.group.visible = false; P.place(l.fx + l.nx * 7, l.fz + l.nz * 7, Math.atan2(-l.nx, -l.nz)); P.acc = P.lat = 0; prevSig = null; audio.clang(3); }
  if (at2(8.6)) F.classList.remove('on');
  if (T.t > 10.6) { G.tow = null; G.phase = 'free'; G.waitOffers = .6; toast('Auto jak nowe. Szerokiej drogi!', 'good'); audio.ok(); }
}
// --- gangi i nocne wyścigi -----------------------------------------------------------
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
function renderGang() {
  const B = $('gbody'), g = save.gang, D = gang(), again = () => { G.gangJob = null; applyUp(); store(); renderGang(); if (G.phase === 'free') renderOffers(); };
  $('gang').style.setProperty('--gang', D.color || '#8a949c'); $('gname').textContent = g ? D.name : 'Gangi taksówkarskie';
  if (!g) {
    B.replaceChildren(el('p', { textContent: 'Wybierz ekipę. Każda ma własne misje, bonus i neon pod autem. Członkowie gangu ścigają się nocą po pustych ulicach.' }), el('div', { className: 'gangs' }, ...Object.entries(GANGS).map(([id, q]) => {
      const b = el('button', {}, el('b', { textContent: q.name }), el('small', { textContent: `${q.area}. Szef: ${q.boss}` }), el('em', { textContent: `„${q.motto}”` }), el('em', { textContent: q.perk }), el('span', { textContent: 'Dołącz' })); b.style.setProperty('--gang', q.color); b.onclick = () => { save.gang = { id, rep: 0, done: 0 }; audio.cash(); again(); }; return b;
    }))); return;
  }
  const r = rankOf(g.rep), all = MISSIONS[g.id].length, bar = el('i'), o = nextJob(), busy = G.mode !== 'play' || G.phase !== 'free'; bar.style.width = (r.next ? (g.rep - r.from) / (r.next - r.from) * 100 : 100) + '%';
  B.replaceChildren(el('div', {}, el('p', { textContent: `${r.name}, szacunek ${g.rep}${r.next ? `. Do stopnia ${r.nextName} brakuje ${r.next - g.rep}.` : '. Wyżej jest już tylko szef.'}` }), el('p', { textContent: `${D.perk}. Każdy stopień podnosi zapłatę za zadania.` })), el('div', { className: 'rep' }, bar),
    el('h3', { textContent: `Zadanie gangu${o.no ? ` ${o.no} z ${all}` : ''}` }), el('button', { className: 'race', disabled: busy, onclick: () => { close('gang'); acceptGang(); } }, el('b', { textContent: `${o.name}: ${lot[o.from].name} → ${lot[o.to].name}` }), el('small', { textContent: o.msg }), el('span', { textContent: zl(o.fare) })),
    el('h3', { textContent: 'Nocne wyścigi' }), ...TRACKS.map((t) => { const b = save.races[t.id]; return el('button', { className: 'race', disabled: busy, onclick: () => { close('gang'); startRace(t); } }, el('b', { textContent: t.name }), el('small', { textContent: `${t.desc}. ${b ? `Rekord ${clock(b.time)}, najlepsze miejsce ${b.pos}.` : 'Jeszcze nieprzejechany.'}` }), el('span', { textContent: `do ${zl(t.prize[0])}` })); }),
    ...(busy ? [el('p', { textContent: G.mode === 'play' ? 'Najpierw dokończ albo anuluj obecny kurs.' : 'Zadania i wyścigi zaczniesz po wyjechaniu na ulicę.' })] : []),
    el('button', { className: 'quit', textContent: 'Odejdź z gangu', onclick: (e) => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Na pewno? Stracisz szacunek i postęp misji'; return; } save.gang = null; again(); } }));
}
// --- handel -------------------------------------------------------------------
function renderTrade() {
  const t = save.trade, r = tradeRank(t.done), pips = (n) => { const w = el('span', { className: 'pips' }); w.setAttribute('role', 'img'); w.setAttribute('aria-label', `${n} z ${MAX}`); for (let i = 0; i < MAX; i++) w.append(el('i', { className: i < n ? 'on' : '' })); return w; };
  $('tbodyT').replaceChildren(el('p', { textContent: `${r.name}. Wykonane zlecenia: ${t.done}, sprzedane sztuki: ${t.sold}.${r.next ? ` Do stopnia ${r.nextName} brakuje ${r.next - t.done}.` : ''}` }),
    el('p', { textContent: 'Dowoź towar z hurtowni. Po każdym zleceniu sklepy sprzedają to, co mają na półkach, a utarg jest twój.' }),
    el('div', { className: 'shops' }, ...SHOP_KEYS.map((s) => { const n = missing(t, s), c = el('section', {}, el('h3', { textContent: SHOPS[s].town }), el('small', { textContent: n ? `${SHOPS[s].who}. Puste półki: ${n}` : `${SHOPS[s].who}. Niczego nie brakuje` }), ...GOOD_KEYS.map((g) => el('div', { className: t.stock[s][g] ? '' : 'none' }, el('span', { textContent: GOODS[g].name }), pips(t.stock[s][g])))); c.style.setProperty('--gang', SHOPS[s].color); return c; })));
}

// --- zapis stanu i wyjście ------------------------------------------------------
function snapshot() { // auto, pora dnia i trwający kurs; wyścigu i lawety nie zapisujemy
  if (G.mode !== 'play') return; if (G.tow || G.race) { save.state = null; return; }
  const J = G.job && ['pickup', 'ride'].includes(G.phase) ? { ...G.job } : null; save.state = { x: P.x, z: P.z, h: P.h, b: P.battery, hour: G.hour, wx: wx.state(), job: J, phase: J ? G.phase : 'free', t: G.t, comfort: G.comfort };
}
function restore(s) {
  if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) return; P.place(s.x, s.z, +s.h || 0); if (Number.isFinite(s.b)) P.battery = clamp(s.b, 0, 100); if (Number.isFinite(s.hour)) G.hour = s.hour; if (save.wx === 'auto') wx.load(s.wx);
  const J = s.job; if (!J || !['pickup', 'ride'].includes(s.phase) || !Array.isArray(J.stops) || ![J.from, ...J.stops].every((q) => lot[q])) return; J.k = clamp(J.k | 0, 0, J.stops.length - 1); G.job = J; G.phase = s.phase; G.t = +s.t || 0; G.comfort = Number.isFinite(s.comfort) ? s.comfort : 100; if (G.phase === 'pickup') { setDest(lot[J.from], '#f7bd15'); showRider(J); } else setDest(lot[J.stops[J.k]]);
}
function saveExit() {
  if (G.race) endRace(); if (G.tow) { toast('Poczekaj, aż laweta skończy'); close('pause'); return; } if (G.phase === 'bill') { close('bill'); endJob(); } snapshot(); store(); audio.c?.suspend();
  if (app) { app.zamknij(JSON.stringify(save)); return; } // aplikacja sama się zamyka
  close('pause'); setAP(false); for (const k in keys) keys[k] = 0; G.mode = 'title'; P.vx = P.vz = P.v = P.speed = 0; $('hud').hidden = true; $('title').hidden = false; startLabel(); $('saved').hidden = false; try { window.close(); } catch { /* przeglądarka zamyka tylko okna otwarte przez stronę */ }
}
const rivalCars = [], rivalM = carMaterial();
function startRace(t) {
  if (G.phase !== 'free' || !save.gang) return; sayT = Math.min(sayT, .01); const F = $('fade'); G.phase = 'race'; G.free = null; setAP(false); setDest(null); G.offers = []; F.children[0].textContent = t.name; F.children[1].textContent = 'Zbliża się północ. Światła migają, ulice są puste.'; F.classList.add('on');
  G.race = { track: t, T: trackPath(t), t: -7, rivals: [], me: { s: 0 }, pos: 4, off: 0, set: false };
}
function rivalCar(k) {
  if (rivalCars[k]) return rivalCars[k]; const [, color, type] = RIVALS[k], m = new THREE.Mesh(painted(type, color), rivalM), n = new THREE.Mesh(neon.geometry, neon.material.clone()), hl = new THREE.Mesh(new THREE.PlaneGeometry(5, 13).rotateX(-Math.PI / 2).translate(0, 0, 9), neon.material.clone());
  m.castShadow = true; n.position.y = .03; hl.position.y = .04; n.renderOrder = hl.renderOrder = 2; n.material.color.set(color); n.material.opacity = .7; hl.material.color.set('#fff1c9'); hl.material.opacity = .35; m.add(n, hl); return (rivalCars[k] = m);
}
function setupRace() {
  const R = G.race, T = R.T, top = VEHICLES[save.car].phys.top, pace = clamp(P.power ** .3 * (top < 32 ? .8 : top < 38 ? .92 : 1), .7, 1.08), g = gridPos(T, GRID[3]), z = T.path[T.path.length - 1];
  G.hour = 23.3; traffic.night = traffic.race = true; traffic.clear(); P.place(g.x, g.z, g.h); P.battery = Math.max(P.battery, 70); camInit = false; prevSig = null; R.me.s = g.s; hitCool = 0;
  R.rivals = RIVALS.map(([, , type], k) => { scene.add(rivalCar(k)); return new Rival(T, k, TYPES[type].len, TYPES[type].hw, pace); }); traffic.rivals = R.rivals;
  G.nav = { path: T.path, idx: 0, route: T.route }; ring.position.set(z.x, 0, z.z); ring.userData.m.color.set('#f7bd15'); ring.visible = true; drawLine();
}
function raceStep(dt) {
  const R = G.race, T = R.T, t0 = R.t; R.t += dt; const at2 = (x) => t0 < x && R.t >= x;
  if (R.t > -6.2 && !R.set) { R.set = true; setupRace(); } if (!R.set) return; if (at2(-4.6)) $('fade').classList.remove('on');
  for (const n of [3, 2, 1]) if (at2(-n)) { $('count').textContent = n; audio.tone(440, .25, .2, 'square'); }
  if (at2(0)) { $('count').textContent = 'START!'; audio.tone(880, .6, .22, 'square'); } if (at2(1.1)) $('count').textContent = '';
  const [i, d] = nearestIdx(T.path, P, G.nav.idx, 45); if (d < 26) { G.nav.idx = Math.max(G.nav.idx, i); R.off = 0; } else if ((R.off += dt) > 5) { R.off = 0; toast('Wróć na niebieską linię. Możesz też ustawić auto na drodze w pauzie.', 'bad', 4); }
  const n = T.path[G.nav.idx]; R.me.s = T.cum[G.nav.idx] + clamp((P.x - n.x) * n.tx + (P.z - n.z) * n.tz, -6, 6); G.drawT = (G.drawT || 0) - dt; if (G.drawT < 0) { G.drawT = .3; drawLine(); }
  if (R.t > 0) for (const q of R.rivals) q.update(dt, R.t, R.me, [...R.rivals, P, ...traffic.cars.filter((c) => !c.dead)], wx.grip(0));
  R.rivals.forEach((q, k) => { rivalCars[k].position.set(q.x, 0, q.z); rivalCars[k].rotation.y = Math.atan2(q.tx, q.tz); });
  R.pos = 1 + [...R.rivals].sort((a, b) => b.s - a.s).filter((q, k) => q.done || q.s > R.me.s + (k < R.pos - 1 ? -1.5 : 1.5)).length; if (R.me.s > T.len - 7 && R.t > 5) finishRace();
}
function raceHud() {
  const R = G.race, left = Math.max(0, R.T.len - R.me.s); put('tname', R.track.name); put('tgoal', `Pozycja ${R.pos} z 4`); put('tshort', `Miejsce ${R.pos} z 4`); put('tmini', num(left / 1000, 1) + ' km'); put('tdist', num(left / 1000, 2) + ' km'); put('ttime', clock(Math.max(0, R.t))); put('tfare', `do ${zl(R.track.prize[0])}`); $('ttime').className = $('tmini').className = ''; $('cwrap').hidden = true; put('cancel', 'Poddaj'); $('offers').hidden = true;
}
function finishRace() {
  const { pos, track: t, t: time } = G.race, b = save.races[t.id], prize = t.prize[pos - 1]; save.races[t.id] = { time: b ? Math.min(b.time, time) : time, pos: b ? Math.min(b.pos, pos) : pos }; pay(prize); const rep = addRep([25, 14, 7, 2][pos - 1]);
  endRace(); G.phase = 'bill'; if (pos < 3) audio.cash(); else audio.ok(); $('bstars').textContent = pos === 1 ? 'Wygrana!' : `Miejsce ${pos}`; $('btext').textContent = `${gang().boss}: „${['Tak się jeździ! Miasto jest nasze.', 'Blisko! Następnym razem ich połkniesz.', 'Podium to podium. Herbatę masz gratis.', 'Każdy kiedyś zaczynał. Jeszcze raz?'][pos - 1]}”`;
  billRows([['Trasa', t.name], ['Czas', clock(time) + (b && time < b.time ? ', rekord' : '')], ['Szacunek w gangu', rep], ['Nagroda', zl(prize), 'sum']]); open('bill'); store();
}
function endRace() { for (const m of rivalCars) scene.remove(m); traffic.rivals = null; traffic.race = false; $('count').textContent = ''; $('fade').classList.remove('on'); G.race = null; G.phase = 'free'; setDest(null); G.offers = []; G.waitOffers = 1; }
let prevSig = null;
function watchRedLight() {
  const n = P.road; if (!n) { prevSig = null; return; } const d = roadDir(n), e = n.e, node = nodes[d > 0 ? e.b : e.a], line = (d > 0 ? e.len - n.s : n.s) - (d > 0 ? e.trimB : e.trimA) - 5; if (!node.lights) { prevSig = null; return; }
  const key = e.id + d; if (prevSig && prevSig.key === key && prevSig.line > 0 && line <= 0 && P.v > 2 && traffic.phase(node, armOf(node, e)) === 'red') { audio.bad(); toast('Czerwone światło!' + fine(100), 'bad'); jolt(12, 'Chyba było czerwone…'); } prevSig = { key, line };
}
function updateGame(dt) {
  traffic.night = G.hour >= 23 || G.hour < 5; hitCool -= dt; pedCool -= dt; const man = { gas: keys.gas || tkeys.gas ? 1 : 0, brake: keys.brake || tkeys.brake ? 1 : 0, steer: (keys.right || tkeys.right ? 1 : 0) - (keys.left || tkeys.left ? 1 : 0), hand: !!keys.hand };
  if (G.race) raceStep(dt); let inp = man; if (G.ap) { if (man.brake || man.steer || man.hand) setAP(false); else inp = autopilot(P, G.nav, traffic, dt); } if (!G.tow && P.damage >= 99.5 && G.phase !== 'bill') startTow(); if (G.tow) towStep(dt); if (G.tow) inp = G.tow.t > 8.9 ? { gas: .32, brake: 0, steer: 0 } : { gas: 0, brake: P.v > .2 ? 1 : 0, steer: 0, hand: true }; else if (G.race?.t < 0) inp = { gas: 0, brake: 0, steer: 0, hand: true }; else if (G.hold > 0) inp = { gas: 0, brake: P.v > .2 ? 1 : 0, steer: 0, hand: true };
  P.paved = !P.road && lots.some((l) => { const dx = P.x - l.obb.x, dz = P.z - l.obb.z; return Math.abs(dx * l.obb.nz - dz * l.obb.nx) < l.obb.hw && Math.abs(dx * l.obb.nx + dz * l.obb.nz) < l.obb.hd; }) || Math.hypot(P.x, P.z) < 72;
  const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) P.update(dt / n, inp, world, traffic, onHit); traffic.update(dt, P); world.updateJet(dt); world.props.update(dt, P, onProp); watchRedLight();
  // nawigacja
  if (G.dest && G.nav.path && !G.race) { const [i, d] = nearestIdx(G.nav.path, P, G.nav.idx); G.nav.idx = i; G.reT = (G.reT || 0) - dt; if (d > 16 && G.reT < 0) { G.reT = 1.2; navigate(); } G.drawT = (G.drawT || 0) - dt; if (G.drawT < 0) { G.drawT = .4; drawLine(); let r = 0; for (let k = G.nav.idx; k < G.nav.path.length - 1; k++) r += Math.hypot(G.nav.path[k + 1].x - G.nav.path[k].x, G.nav.path[k + 1].z - G.nav.path[k].z); G.nav.left = r; } }
  // kurs
  const onLot = (l) => { const o = l.obb, dx = P.x - o.x, dz = P.z - o.z; return o.hw > 0 && Math.abs(dx * o.nz - dz * o.nx) < o.hw && Math.abs(dx * o.nx + dz * o.nz) < o.hd; }; // plac przed budynkiem też jest celem
  const near = G.dest && !G.detour ? onLot(G.dest) ? 0 : Math.hypot(G.dest.stop.x - P.x, G.dest.stop.z - P.z) : 1e9, arrive = G.dest ? G.dest.edge.half + 7.6 : 0;
  if (G.phase === 'pickup') { if (near < arrive && P.speed < .8 && !G.hold) { G.hold = 1.5; } if (G.hold > 0) { G.hold -= dt; const k = 1 - Math.max(0, G.hold) / 1.5; rider.position.set(G.wx.x + (P.x - G.wx.x) * k * .85, 0, G.wx.z + (P.z - G.wx.z) * k * .85); if (G.hold <= 0) { G.hold = 0; rider.visible = false; G.phase = 'ride'; G.t = 0; const L = G.job; L.limit = Math.round(Math.max(L.limit, 25) * (1 + (1 - wx.grip(0)) * .7)); /* na śliskiej drodze klient daje więcej czasu */ setDest(lot[L.stops[0]]); audio.ok(); say(L.name, L.msg, 7); } } }
  else if (G.phase === 'ride') { if (!G.detour) G.t += dt; const f = Math.abs(P.acc) > 13.5 ? (Math.abs(P.acc) - 13) * dt * 3 : 0, s = Math.abs(P.lat) > 5.6 ? (Math.abs(P.lat) - 5) * dt * 2.4 : 0; jolt(f + s); if (near < arrive && P.speed < .8) { const J = G.job; if (J.k < J.stops.length - 1) { J.k++; if (J.trade) toast(`Załadowane: ${GOODS[lot[J.stops[J.k - 1]].good].name.toLowerCase()}. Dalej: ${lot[J.stops[J.k]].name}`, 'good', 4); setDest(lot[J.stops[J.k]]); audio.ok(); if (!J.trade) say(J.name, J.say?.[J.k - 1] || 'Jedziemy dalej!', 6); } else { G.ap && setAP(false); finish(); } } else if (G.t > G.job.limit && !G.job.warned) { G.job.warned = 1; say(G.job.name, G.job.trade ? 'Halo, gdzie ten towar?' : 'Chyba już jesteśmy spóźnieni…', 3); } }
  else if (G.phase === 'free') { if (G.free && near < arrive && P.speed < 1) { toast(`Jesteś na miejscu: ${G.free.name}`, 'good'); G.free = null; setAP(false); setDest(null); } if (!G.offers.length) { G.waitOffers -= dt; if (G.waitOffers <= 0) { refreshOffers(); if (save.rides === 0 && !trading()) say('Centrala', 'Dzień dobry! Wybierz pierwsze zlecenie z listy i jedź po niebieskiej linii.', 7); } } }
  // odkrywanie miejsc
  for (const l of lots) if (!save.visited.includes(l.id) && Math.hypot(l.stop.x - P.x, l.stop.z - P.z) < 26) { save.visited.push(l.id); pay(15); const all = save.visited.length === lots.length; if (all) pay(1000); toast(all ? 'Wszystkie miejsca odwiedzone! Premia 1000 zł' : `Nowe miejsce: ${l.name} (${save.visited.length}/${lots.length})`, 'good', all ? 6 : 2.4); }
  // ładowanie i mechanik
  G.act = null; let label = ''; if (G.tow || G.race) { $('action').hidden = true; if (G.race) G.hour = (G.hour + dt / 42) % 24; return; } const ga = lot.garaz, slow = P.speed < 1; energyStep(dt);
  const me = lot.mechanik.stop, mo = lot.mechanik.obb; if (slow && (Math.hypot(me.x - P.x, me.z - P.z) < 12 || Math.hypot(mo.x - P.x, mo.z - P.z) < 26) && G.phase !== 'ride') { label = touch ? 'Wjedź na serwis' : 'Wjedź na serwis (E)'; G.act = () => open('shop'); }
  if (slow && (Math.hypot(ga.stop.x - P.x, ga.stop.z - P.z) < 12 || Math.hypot(ga.obb.x - P.x, ga.obb.z - P.z) < 17) && G.phase !== 'ride') { label = touch ? 'Wjedź do garażu' : 'Wjedź do garażu (E)'; G.act = () => open('cars'); }
  $('action').hidden = !label; if (label) { $('action').textContent = label; if (touch) sayT = Math.min(sayT, .01); }
  G.hour = (G.hour + dt / 42) % 24;
}
const CL = '<path d="M7 16a4 4 0 0 1 .3-8 5.5 5.5 0 0 1 10.5 1.2A3.5 3.5 0 0 1 17.5 16z"/>', WXI = { slonce: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>', chmury: CL, deszcz: CL + '<path d="M8 19l-1 2.5M12.5 19l-1 2.5M17 19l-1 2.5"/>', burza: CL + '<path d="M13 13l-3 4.5h4L11 22"/>', mgla: '<path d="M4 7h16M6 11.5h14M4 16h13M8 20h9"/>', snieg: CL + '<path d="M8 20h.01M12 21.5h.01M16 20h.01"/>' };
const hud = {}; const put = (id, v) => { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } };
const at100 = () => (G.last.ch ? `${Math.round(P.battery)}%` : '');
function updateHud(dt) {
  put('spd', String(Math.round(Math.abs(P.v) * 3.6))); const cond = Math.round(100 - P.damage); $('cond').hidden = cond > 97; put('cond', `Stan auta ${cond}%`); $('cond').classList.toggle('low', cond < 50); const g = P.v < -.4 ? 'R' : Math.abs(P.v) < .2 && !keys.gas && !tkeys.gas ? 'P' : 'D'; if (hud.g !== g) { hud.g = g; document.querySelectorAll('.gears i').forEach((i) => i.classList.toggle('on', i.dataset.g === g)); }
  if (hud.ev !== P.ev) { hud.ev = P.ev; $('eico').innerHTML = P.ev ? '<path d="M13 2 5 13h6l-1 9 8-12h-6z"/>' : '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'; } lowHud(dt); put('batt', Math.round(P.battery) + '%'); $('batf').style.width = P.battery + '%'; $('batf').parentNode.parentNode.classList.toggle('low', P.battery < LOW); const e = P.road?.e; put('street', e ? e.name : 'poza drogą'); const lim = e ? e.limit : 50; put('lim', String(lim)); $('lim').classList.toggle('over', Math.abs(P.v) * 3.6 > lim + 6); put('money', zl(save.money)); put('rating', num(rating()) + ' ★');
  if (hud.wx !== wx.kind) { hud.wx = wx.kind; $('wxi').innerHTML = WXI[wx.kind]; $('wx').title = `Pogoda: ${wx.k.name}`; } const mu = wx.grip(P.v), slick = mu < .6 ? 2 : mu < .85 ? 1 : 0; if (hud.slick !== slick) { hud.slick = slick; $('wx').className = ['', 'slick', 'ice'][slick]; $('wxt').textContent = ['', 'ślisko', 'ślisko'][slick]; }
  if (G.race) raceHud(); const T = G.phase === 'pickup' || G.phase === 'ride' || G.free, show = !!(T || G.race); if (hud.trip !== show) { hud.trip = show; $('trip').hidden = !show; }
  if (G.phase !== hud.phase || G.free !== hud.free) { hud.phase = G.phase; hud.free = G.free; if (G.phase !== 'free' || G.free) $('offers').hidden = G.phase !== 'free'; $('trip').style.top = ''; if (G.phase === 'free' && !G.free) renderOffers(); if (G.free) $('offers').hidden = true; }
  if (T) { const l = G.dest || G.free; put('tname', G.job ? G.job.name : l.name); const goal = (G.job ? (G.phase === 'pickup' ? 'Odbiór: ' : G.job.stops.length > 1 ? `Przystanek ${G.job.k + 1} z ${G.job.stops.length}: ` : 'Cel: ') : 'Nawigacja: ') + l.name + ', ' + l.area; put('tgoal', goal); put('tshort', (G.job ? (G.phase === 'pickup' ? 'Odbiór: ' : 'Cel: ') : '') + l.name); put('tdist', num((G.nav.left || 0) / 1000, 2) + ' km'); const left = G.job ? Math.ceil(G.job.limit - G.t) : 0; put('ttime', G.phase === 'ride' ? (left >= 0 ? `${left} s` : `spóźnienie ${-left} s`) : ''); put('tmini', G.phase === 'ride' ? `${left} s` : num((G.nav.left || 0) / 1000, 1) + ' km'); $('ttime').className = $('tmini').className = left < 0 ? 'late' : ''; put('tfare', G.job ? zl(G.job.fare) : ''); $('cwrap').hidden = G.phase !== 'ride'; put('cname', G.job?.trade ? 'Towar' : 'Komfort'); $('comf').style.width = G.comfort + '%'; put('cancel', G.job && !G.detour ? 'Anuluj' : 'Zakończ'); if (G.detour) { const w = words(), t = at100(); put('tname', w.act); put('tgoal', `${l.name}, ${l.area}${G.job ? '. Kurs czeka' : ''}`); put('tshort', `${w.act}: ${l.name}`); put('ttime', t); put('tmini', t || km(G.nav.left || 0)); } }
  $('cancel').onclick = G.race ? () => { endRace(); toast('Wyścig przerwany'); } : G.detour ? () => endDetour() : G.job ? cancel : () => { G.free = null; setDest(null); setAP(false); };
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = ''; if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  G.miniT = (G.miniT || 0) - dt; if (G.miniT < 0) { G.miniT = .066; drawMini(); }
}
let nightSet = -1;
function drawCar(dt) {
  car.group.position.set(P.x, 0, P.z); car.group.rotation.y = P.h; const b = car.body, k = 1 - Math.exp(-dt * 8); b.rotation.x += (clamp(-P.acc * .0055, -.05, .05) - b.rotation.x) * k; b.rotation.z += (clamp(P.lat * -.006, -.055, .055) - b.rotation.z) * k; b.position.y = P.road || P.paved ? 0 : Math.sin(P.odo * 2.2) * .02 * Math.min(1, P.speed / 5);
  for (const w of car.wheels) { w.sp.rotation.x += P.v * dt / (w.r || .345); if (w.front) w.st.rotation.y = -P.steer; }
  const n = sky.night; car.head.emissiveIntensity = .5 + n * 3.5; car.tail.emissiveIntensity = P.braking ? 4 : .4 + n * .9; neon.material.opacity = .12 + n * .6; beam.intensity = n * 130 * (P.damage > 60 ? .5 : 1); if (dt) smoke.update(dt, P, P.damage, n); car.sign.emissiveIntensity = (G.phase === 'free' || G.mode === 'title' ? .35 + n * .8 : .02);
  G.blink += dt; const on = G.blink % .72 < .36; let bl = 0; if (G.nav.path && G.mode === 'play') { let d = 0; for (let i = G.nav.idx; i < G.nav.path.length - 3 && d < 38; i++) { const p = G.nav.path[i], q = G.nav.path[i + 1]; d += Math.hypot(q.x - p.x, q.z - p.z); if (p.turn) { const r = G.nav.path[Math.min(G.nav.path.length - 1, i + 10)], a = Math.atan2(r.x - P.x, r.z - P.z) - P.h, w = Math.atan2(Math.sin(a), Math.cos(a)); bl = w > .3 ? -1 : w < -.3 ? 1 : 0; break; } } } if (G.hold > 0) bl = 2;
  car.blinkL.emissiveIntensity = on && (bl === -1 || bl === 2) ? 3 : 0; car.blinkR.emissiveIntensity = on && (bl === 1 || bl === 2) ? 3 : 0; if (bl && on !== G.tick) { G.tick = on; if (G.mode === 'play') audio.tick(); }
}
function frame(dt, draw = true) {
  const paused = G.mode === 'play' && anyOpen(); if (G.mode === 'play' && !paused) updateGame(dt); else if (G.mode === 'title') traffic.update(dt, P);
  weather(paused ? 0 : dt, G.mode === 'play' && !paused); sky.set(G.hour); if (Math.abs(sky.night - nightSet) > .004) { nightSet = sky.night; world.setNight(nightSet); } sky.follow(P.x, P.z, dt); drawCar(paused ? 0 : dt); moveCamera(paused ? .0001 : dt); if (G.mode === 'play') updateHud(dt);
  cullTiles(); G.anim = (G.anim || 0) + dt; ring.userData.ar.position.y = Math.sin(G.anim * 3) * .5; ring.userData.ar.rotation.y = G.anim * 1.6; rider.userData.arm.rotation.z = -.25 + Math.sin(G.anim * 7) * .35; const f = G.anim % 9; fire.visible = f < 2.2; if (fire.visible) { const s = Math.sin(f / 2.2 * Math.PI); fire.scale.set(.4 + s, .5 + s * .6 + Math.sin(G.anim * 40) * .1, .5 + s * .6); fire.position.x = world.dragon[0] + (world.dragonDir || 1) * 2 * s; }
  audio.update(Math.abs(P.v), keys.gas || tkeys.gas ? 1 : 0, P.slip, paused || G.mode === 'title', wx); if (draw) renderer.render(scene, camera);
}
let last = performance.now(), slowT = 0, manual = false;
function loop(t) { requestAnimationFrame(loop); if (manual) return; const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; if (raw <= 0 || document.hidden) return; frame(dt);
  // automatyczne zmniejszenie rozdzielczości, gdy telefon nie nadąża
  if (G.mode === 'play' && raw < .5) { slowT = raw > .031 ? slowT + raw : Math.max(0, slowT - raw * 1.5); if (slowT > 3.5) { slowT = 0; if (ratio > .9) { ratio = Math.max(.85, ratio * .78); renderer.setPixelRatio(save.low ? Math.min(1, ratio) : ratio); resize(); } else if (!save.low) { save.low = true; quality(); } } } }
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.c?.suspend(); snapshot(); store(); } else { last = performance.now(); if (G.mode === 'play') audio.c?.resume(); } });
restore(save.state); if (trading() && !G.job) toShop(); quality(); frame(.016); $('exitT').hidden = !app; $('play').disabled = false; startLabel();
$('play').onclick = () => { G.mode = 'play'; $('saved').hidden = true; $('title').hidden = true; hud.phase = null; $('hud').hidden = false; audio.start(); $('view').focus?.(); };
// po publikacji nowej wersji strony wracamy w to samo miejsce
window.claude?.hot?.snapshot?.(() => ({ x: P.x, z: P.z, h: P.h, b: P.battery, hour: G.hour }));
const back = window.claude?.hot?.data; if (back && Number.isFinite(back.x)) { P.place(back.x, back.z, back.h); P.battery = back.b; G.hour = back.hour; }
window.__taxi = { goEnergy, stations, wx, setMode, saveExit, snapshot, take, startRace, TRACKS, acceptGang, renderOffers, applyUp, store, hurt, repair, dmg, G, P, traffic, world, renderer, camera, scene, save, lots, lot, accept, setAP, useCar, onProp, setDest, frame, open, close, refreshOffers, navigate, riverDist, set manual(v) { manual = v; } };
requestAnimationFrame(loop);
