// Gangi taksówkarskie, ich zadania i nocne wyścigi. Dane i logika bez rysowania, działa też w Node (testy).
import { edges, lanePos, routePath } from './roads.js';

export const GANGS = {
  obwarzanki: { name: 'Nocne Obwarzanki', area: 'Stare Miasto', color: '#f0a51f', boss: 'Babcia Stenia', motto: 'Kto rano wstaje, ten wraca z nocki.', perk: 'Napiwki większe o 25%', tip: 1.25 },
  smoki: { name: 'Smocza Brygada', area: 'Wawel i Nowa Huta', color: '#35a853', boss: 'Heniek Ziewający', motto: 'Ogień z rury, dym z komina.', perk: 'Auto psuje się o 35% wolniej', armor: .65 },
  chmury: { name: 'Chmura z Balic', area: 'Lotnisko', color: '#3f8cff', boss: 'Kapitan Turbulencja', motto: 'Lądujemy zawsze przed czasem.', perk: 'Silnik mocniejszy o 12%', power: 1.12 },
};
export const RANKS = [[0, 'Świeżak'], [40, 'Swój'], [110, 'Prawa ręka'], [220, 'Legenda']];
export const rankOf = (rep) => { let i = 0; while (i < RANKS.length - 1 && rep >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1]?.[0] ?? null, nextName: RANKS[i + 1]?.[1] ?? null }; };

// Zadania: from -> via -> to. say: co słychać na kolejnych przystankach, frag = każda stłuczka mocno psuje ocenę, rush = mało czasu
export const MISSIONS = {
  obwarzanki: [
    { from: 'rynek', via: ['dworzec'], to: 'hotel', name: 'Babcia Stenia', msg: 'Dwieście obwarzanków na śniadanie w hotelu. Po drodze zabierz mak z dworca.', say: ['Mak jest. Teraz do hotelu, zanim ostygną!'], end: 'Ciepłe i nikt nie podjadał. Witaj w rodzinie.' },
    { from: 'wawel', to: 'szkola', name: 'Trębacz Tadek', msg: 'Hejnał gram w południe, a dzieci w Rudawie czekają na mój koncert. Trąbka nie lubi wstrząsów!', end: 'Nawet nie zagięło się C. Szacun.', frag: 1 },
    { from: 'kebab', via: ['mcd', 'kfc'], to: 'rynek', name: 'Kuzyn Seba', msg: 'Nocna zmiana jest głodna. Trzy przystanki, jedna misja. Nic nie wylej.', say: ['Pierwsza torba jest. Teraz KFC.', 'Komplet! Na Rynek, frytki stygną.'], end: 'Frytki chrupią. Jesteś legendą nocnej zmiany.', rush: 1 },
    { from: 'dworzec', to: 'kopiec', name: 'Pan z gołębiami', msg: 'W klatce mam czterdzieści gołębi z Rynku. Chcą zobaczyć miasto z góry.', end: 'Poleciały. I od razu wróciły na Rynek.', frag: 1 },
    { from: 'rynek', via: ['kosciol', 'lewiatan'], to: 'rynek', name: 'Babcia Stenia', msg: 'Szopka krakowska musi objechać Rudawę i wrócić cała. Zależy od tego honor gangu.', say: ['Proboszcz pobłogosławił. Jeszcze Lewiatan, tam robią zdjęcia.', 'Teraz do domu. Ostrożnie z wieżyczkami.'], end: 'Pierwsze miejsce w konkursie szopek! Nasze!', frag: 1 },
  ],
  smoki: [
    { from: 'wawel', to: 'mechanik', name: 'Heniek Ziewający', msg: 'Smokowi zepsuł się palnik. Zawieź go do mechanika i nie pytaj, skąd go mam.', end: 'Będzie zionął jak nowy. Jesteś z nami.' },
    { from: 'obi', via: ['leroy'], to: 'bloki', name: 'Brygadzista Rychu', msg: 'Robimy smokowi garaż. Najpierw farba z OBI, potem śrubki z Leroya.', say: ['Śrubki są, brakuje tylko śrubokręta. Jedziemy do Czyżyn.'], end: 'Garaż stoi. Trochę krzywo, ale stoi.' },
    { from: 'm1', to: 'kino', name: 'Kaskader Olgierd', msg: 'Za chwilę moja premiera, a ja stoję w stroju smoka. Gazu!', end: 'Wchodzę prosto z ulicy. Publiczność oszaleje.', rush: 1 },
    { from: 'planetarium', to: 'parkwodny', name: 'Pani od jajka', msg: 'To jest jajo. Duże. Ciepłe. Proszę jechać bardzo, bardzo ostrożnie.', end: 'Jeszcze się nie wykluło. Na szczęście.', frag: 1 },
    { from: 'wawel', via: ['m1', 'bloki'], to: 'wawel', name: 'Heniek Ziewający', msg: 'Parada smoków. Pokażesz się w Hucie i wrócisz pod Wawel. Klakson dozwolony.', say: ['Pod M1 wiwatują! Teraz Czyżyny.', 'Cały blok macha z balkonów. Wracamy!'], end: 'Sam Smok zionął na twoją cześć.' },
  ],
  chmury: [
    { from: 'lotnisko', to: 'hangary', name: 'Kapitan Turbulencja', msg: 'Zgubiłem czapkę, a bez czapki nie jestem kapitanem. Do hangaru, proszę.', end: 'Jest! Leżała na skrzydle. Witamy na pokładzie.' },
    { from: 'cargo', via: ['hotel'], to: 'gorka', name: 'Stewardesa Kinga', msg: 'Ta walizka krąży na taśmie od trzech dni. Szukamy właściciela.', say: ['W hotelu był, ale poszedł oglądać samoloty.'], end: 'To jego! W środku był drugi komplet walizek.' },
    { from: 'hotel', to: 'lotnisko', name: 'Spóźniona załoga', msg: 'Samolot stoi, pasażerowie siedzą, a pilot jest w pana taksówce.', end: 'Startujemy o czasie. Prawie.', rush: 1 },
    { from: 'masarnia', via: ['zalew'], to: 'cargo', name: 'Celnik Mirek', msg: 'Kiełbasa lisiecka leci do Chicago. Po drodze lód z baru nad zalewem.', say: ['Lód jest. Do cargo, zanim popłynie!'], end: 'Polonia będzie płakać ze szczęścia.', rush: 1 },
    { from: 'hangary', via: ['zalew', 'biurowce'], to: 'lotnisko', name: 'Kapitan Turbulencja', msg: 'Model Boeinga na rocznicę lotniska. Skrzydła są przyklejone na ślinę.', say: ['Zdjęcie nad wodą gotowe. Teraz prezes w Business Parku.', 'Prezes wzruszony. Lądujemy na lotnisku.'], end: 'Lądowanie jak po maśle. Klaszczą nawet w wieży.', frag: 1 },
  ],
};
const RANDOM = {
  obwarzanki: [['Kurier z piekarni', 'Świeża partia, jeszcze parzy w ręce.', 'Dostarczone na ciepło.'], ['Kuzyn Seba', 'Zapomniałem kluczy. I portfela. I kurtki.', 'Mam wszystko. Chyba.']],
  smoki: [['Brygadzista Rychu', 'Części do smoka. Nie pytaj do którego.', 'Rachunku nie będzie, ale będzie szacunek.'], ['Kaskader Olgierd', 'Tylko tym razem bez dachowania, dobrze?', 'Nawet nudno. Czyli dobrze.']],
  chmury: [['Stewardesa Kinga', 'Proszę zapiąć pasy i wyprostować oparcie.', 'Dziękujemy za wspólny lot.'], ['Celnik Mirek', 'Mam tu coś do oclenia, ale nie wiem co.', 'Oclone. Dalej nie wiem co.']],
};
const pick = (a) => a[Math.random() * a.length | 0];

// kolejne zadanie gangu: najpierw fabularne po kolei, potem losowe
export function gangOffer(g, lots, len, rnd = pick) {
  const by = Object.fromEntries(lots.map((l) => [l.id, l])), L = MISSIONS[g.id], n = g.done || 0; let o;
  if (n < L.length) o = { ...L[n], no: n + 1, of: L.length };
  else { const [name, msg, end] = rnd(RANDOM[g.id]); let a, b, k = 0; do { a = rnd(lots); b = rnd(lots); } while (k++ < 50 && (a === b || Math.hypot(a.stop.x - b.stop.x, a.stop.z - b.stop.z) < 700)); o = { from: a.id, to: b.id, name, msg, end, ...(Math.random() < .5 ? { rush: 1 } : { frag: 1 }) }; }
  const stops = [o.from, ...(o.via || []), o.to]; let d = 0; for (let i = 1; i < stops.length; i++) d += len(by[stops[i - 1]], by[stops[i]]);
  const r = rankOf(g.rep || 0).i; return { ...o, gang: g.id, dist: d, fare: Math.round((30 + d * .055) * (1 + r * .1)), limit: Math.round((d / 11.5 + 28 + (stops.length - 2) * 14) * (o.rush ? .9 : 1.15)) };
}
export const repFor = (stars) => (stars >= 4.5 ? 20 : stars >= 3.5 ? 14 : stars >= 2.5 ? 8 : 3);

// --- wyścigi -------------------------------------------------------------------
export const TRACKS = [
  { id: 'aleje', name: 'Pętla Alej', desc: 'Szybkie okrążenie wokół Starego Miasta', nodes: ['KL', 'A1', 'A2', 'A3', 'ST', 'GR', 'MG', 'KL'], prize: [250, 130, 60, 0] },
  { id: 'lotnisko', name: 'Dookoła pasa startowego', desc: 'Długie proste i ostre zakręty przy lotnisku', nodes: ['V2', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'V4', 'V3', 'V2'], prize: [320, 160, 80, 0] },
  { id: 'zachod', name: 'Nocny sprint do Rudawy', desc: 'Z Alej prosto na zachód, prawie bez hamulca', nodes: ['A1', 'W1', 'W2', 'W3', 'K1', 'K2', 'Z1', 'Z2', 'R0', 'R1'], prize: [400, 200, 100, 0] },
];
export const START = 34; // odległość linii startu od pierwszego skrzyżowania
export function trackPath(t) {
  const hops = t.nodes.slice(1).map((b, i) => { const a = t.nodes[i], e = edges.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)); return { e, dir: e.a === a ? 1 : -1, s0: 0, s1: e.len }; });
  hops[0].s0 = START; const z = hops[hops.length - 1]; z.s1 = z.e.len - (z.dir > 0 ? z.e.trimB : z.e.trimA) - 6;
  const route = { hops, len: 0 }, raw = routePath(route), path = raw.filter((p, i) => !i || Math.hypot(p.x - raw[i - 1].x, p.z - raw[i - 1].z) > .4).map((p, i, A) => { // punkty na skrzyżowaniach nie mają kierunku, liczymy go z sąsiadów
    if (p.tx !== undefined) return p; const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { ...p, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l };
  }), cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)); route.len = cum[cum.length - 1];
  // prędkość na łukach i hamowanie przed nimi
  const v = path.map(() => 60), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hd = (i) => Math.atan2(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z), W = 7;
  for (let i = 0; i < path.length; i++) { let a = i, b = i; while (a > 0 && cum[i] - cum[a] < W) a--; while (b < path.length - 2 && cum[b] - cum[i] < W) b++; if (b - a < 2 || b >= path.length - 1) continue; let turn = 0; for (let k = a; k < b; k++) turn += wrap(hd(k + 1) - hd(k)); const r = (cum[b] - cum[a]) / Math.max(.001, Math.abs(turn)); v[i] = Math.min(60, Math.max(7.5, Math.sqrt(9 * r))); }
  for (let i = path.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 7.5 * (cum[i + 1] - cum[i])));
  return { route, path, cum, v, len: route.len };
}
export const RIVALS = [['Turbo Tosia', '#e5484d', 'hatch', .935], ['Baca bez hamulców', '#8f5bd6', 'sedan', .895], ['Pan Tadeusz GT', '#19a7a0', 'suv', .85]];
// pola startowe: gracz z tyłu, bo to gra o wyprzedzaniu
export const GRID = [[18, -1], [18, 1], [9, -1], [9, 1]];
export function gridPos(T, [ahead, side]) { const i = Math.max(0, T.cum.findIndex((c) => c >= ahead)), p = T.path[i], h = T.route.hops[0], w = h.e.lanes === 2 ? 2 : 2.35, mid = lanePos(h.e, h.dir, h.e.lanes - 1, p.s ?? h.s0); const o = (h.e.lanes === 2 ? side * w : side > 0 ? 0 : -2 * w); return { x: mid.x - mid.tz * o, z: mid.z + mid.tx * o, h: Math.atan2(mid.tx, mid.tz), s: T.cum[i], o }; }

export class Rival {
  constructor(T, k, len, hw, pace) { const [name, color, type, skill] = RIVALS[k], g = gridPos(T, GRID[k]); Object.assign(this, { T, k, name, color, type, skill, len, hw, pace, x: g.x, z: g.z, tx: Math.sin(g.h), tz: Math.cos(g.h), s: g.s, o: g.o, want: 0, v: 0, i: 0, shove: 0, done: 0, wob: k * 2.1 }); }
  // uderzenie przesuwa auto w bok pasa
  push(x, z) { this.shove = Math.max(-5, Math.min(5, this.shove - x * this.tz + z * this.tx)); }
  update(dt, t, me, others, mu = 1) {
    const { path, cum, v, len } = this.T;
    while (this.i < path.length - 2 && cum[this.i + 1] < this.s) this.i++;
    const a = path[this.i], b = path[this.i + 1], u = Math.min(1, (this.s - cum[this.i]) / (cum[this.i + 1] - cum[this.i] || 1));
    // guma: kto za daleko ucieknie, trochę odpuszcza; kto zostanie, ciśnie
    const lead = this.s - me.s, gum = lead > 0 ? 1 - Math.min(.18, Math.max(0, lead - 15) / 450) : 1 + Math.min(.07, (-lead - 40) / 900 > 0 ? (-lead - 40) / 900 : 0);
    let top = Math.min(33 * this.pace * this.skill * gum * (.75 + .25 * mu), (v[this.i] * (1 - u) + v[this.i + 1] * u) * (.88 + .1 * this.skill) * Math.min(1, gum + .02) * Math.sqrt(mu));
    // omijanie: szukamy wolnego toru obok wolniejszego auta
    this.wob += dt * .5; const narrow = this.T.route.hops[a.hop].e.lanes === 1, L = narrow ? [-4.4, .6] : [-4.6, 1.2]; let want = Math.sin(this.wob) * .7 - .8;
    for (const q of others) { if (q === this) continue; const dx = q.x - this.x, dz = q.z - this.z, f = dx * this.tx + dz * this.tz, l = dx * -this.tz + dz * this.tx, near = 6 + Math.max(0, this.v - (q.v || 0)) * 1.8 + this.v * .25; if (f < 0 || f > near + 6 || Math.abs(l) > 2.3) continue; const side = this.o + l, free = side - 2.9 >= L[0] ? side - 2.9 : side + 2.9; want = Math.max(L[0], Math.min(L[1], free)); if (f < 6.5 && Math.abs(l) < 1.9) top = Math.min(top, Math.max(3, (q.v || 0) - .5)); }
    if (this.done) top = 0;
    this.want += (want - this.want) * Math.min(1, dt * 2.5); this.o += Math.max(-3.2 * dt, Math.min(3.2 * dt, this.want - this.o)) * Math.min(1, this.v / 6);
    this.o = Math.max(L[0] - 1, Math.min(L[1] + 1, this.o + this.shove * dt)); this.shove *= 1 - Math.min(1, 3 * dt);
    this.v += Math.max(-9 * dt, Math.min(5.6 * this.pace * Math.min(1, mu * 1.4) * dt * (1 - this.v / 60), top - this.v));
    this.v = Math.max(0, this.v); this.s = Math.min(len + 40, this.s + this.v * dt); if (this.s >= len && !this.done) this.done = t;
    const end = Math.max(0, this.s - len), k = 1 - Math.exp(-dt * 9), px = a.x + (b.x - a.x) * u, pz = a.z + (b.z - a.z) * u; this.tx += (a.tx + (b.tx - a.tx) * u - this.tx) * k; this.tz += (a.tz + (b.tz - a.tz) * u - this.tz) * k; const m = Math.hypot(this.tx, this.tz) || 1; this.tx /= m; this.tz /= m;
    this.x = px + b.tx * end - this.tz * this.o; this.z = pz + b.tz * end + this.tx * this.o;
  }
}
