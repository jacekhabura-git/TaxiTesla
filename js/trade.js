// Tryb handlarza: hurtownie, trzy sklepy, zapasy i zlecenia. Dane i logika bez rysowania, działa też w Node (testy).
export const GOODS = {
  metal: { name: 'Śruby i metal', from: 'hmetal', short: 'Metalowa', price: 22 },
  rtv: { name: 'RTV i AGD', from: 'hrtv', short: 'RTV i AGD', price: 48, frag: 1 },
  elektro: { name: 'Kable i lampy', from: 'helektro', short: 'Elektryczna', price: 30 },
  chemia: { name: 'Chemia', from: 'hchemia', short: 'Chemia', price: 18 },
  farby: { name: 'Farby', from: 'hfarby', short: 'Farby', price: 28 },
  kwiaty: { name: 'Kwiaty', from: 'kwiaty', short: 'Giełda kwiatowa', price: 20, frag: 1 },
  hydro: { name: 'Hydraulika', from: 'hhydro', short: 'Hydraulika', price: 32 },
  bhp: { name: 'Narzędzia i BHP', from: 'hbhp', short: 'Narzędzia', price: 34 },
  szklo: { name: 'Szkło i garnki', from: 'hszklo', short: 'Szkło', price: 24, frag: 1 },
  ogrod: { name: 'Nasiona i ogród', from: 'hogrod', short: 'Ogród', price: 16 },
};
export const SHOPS = {
  sposadza: { town: 'Posądza', to: 'Posądzy', who: 'Pani Jadzia', color: '#2f7d4f' },
  smichalowice: { town: 'Michałowice', to: 'Michałowicach', who: 'Pan Rysiek', color: '#b5562a' },
  sswiatniki: { town: 'Świątniki Górne', to: 'Świątnikach', who: 'Pani Wanda', color: '#3a5fa8' },
};
export const MAX = 6, BOX = 3; // pojemność półki i ile sztuk przywozi jedna dostawa
export const RANKS = [[0, 'Kramarz'], [6, 'Handlarz'], [16, 'Kupiec'], [32, 'Król hurtu']];
export const rankOf = (n) => { let i = 0; while (i < RANKS.length - 1 && n >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], next: RANKS[i + 1]?.[0] ?? null, nextName: RANKS[i + 1]?.[1] ?? null }; };

// Ile rodzajów towaru mieści pojazd
export const CAPACITY = { klasyk: 1, tesla: 2, suv: 2, skoda: 3, bus: 3, van: 4 };

const keys = Object.keys(GOODS), shops = Object.keys(SHOPS);
export function freshTrade() { const stock = {}; shops.forEach((s, i) => { stock[s] = Object.fromEntries(keys.map((g, k) => [g, [0, 3, 1, 4, 2][(k + i * 2) % 5]])); }); return { stock, done: 0, sold: 0 }; }
// Uzupełnia braki po zmianach w grze albo uszkodzonym zapisie
export function fixTrade(t) { const f = freshTrade(); if (!t || typeof t !== 'object') return f; for (const s of shops) for (const g of keys) { const n = t.stock?.[s]?.[g]; if (Number.isFinite(n)) f.stock[s][g] = Math.max(0, Math.min(MAX, Math.round(n))); } f.done = +t.done || 0; f.sold = +t.sold || 0; return f; }
export const missing = (t, s) => keys.filter((g) => t.stock[s][g] === 0).length;

const ORDER = {
  sposadza: ['U nas żniwa się nie kończą, a półki puste. Przywieź, co trzeba, tylko bez zwiedzania.', 'Pół wsi pyta, kiedy będzie towar. Mówię, że już jedzie, więc jedź!', 'Sołtys czeka pod sklepem od rana. Chyba na dostawę, bo na kawę nie wygląda.'],
  smichalowice: ['Klienci zaczęli kupować półki, bo nic innego na nich nie ma. Ratuj!', 'Nowe osiedle się buduje i każdy chce wszystko na wczoraj.', 'Zapisałem listę na paragonie. Paragon był długi, lista też.'],
  sswiatniki: ['Świątniki kłódkami stoją, ale sam kłódki nie sprzedam bez reszty towaru.', 'Podjazd stromy, klienci uparci, półki puste. Czekam!', 'Przywieź towar, a dostaniesz herbatę. Z prądem, ale tylko z czajnika elektrycznego.'],
};
const THANKS = ['Rozładowane, policzone, zgadza się. Sam nie wierzę.', 'Towar jeszcze ciepły, a już pytają o cenę.', 'Półki pełne! Zrobię zdjęcie, bo to nie potrwa długo.', 'Pięknie. Teraz tylko sprzedać.'];
const MOVE = ['Tam zalega, tu brakuje. Przewieź karton i wszyscy będą zadowoleni.', 'Zamówiliśmy za dużo. To znaczy: ktoś zamówił, ale nie powiem kto.', 'Klient stoi przy kasie i czeka. Drugi sklep ma, więc kurs!'];
export const CLIENTS = [
  { good: 'kwiaty', to: 'kosciol', name: 'Organista Józef', msg: 'Jutro ślub, a w kościele ani jednej róży. Proszę ostrożnie, płatki spadają od samego patrzenia.', end: 'Pachnie jak w ogrodzie. Młodzi się wzruszą.' },
  { good: 'farby', to: 'szkola', name: 'Woźny Tadeusz', msg: 'Dyrekcja wybrała kolor „radosny groszek”. Ja się nie wypowiadam, ja maluję.', end: 'Radosny jest. Bardzo.' },
  { good: 'metal', to: 'klodki', name: 'Mistrz Alojzy', msg: 'Skończyły mi się nity, a kłódka bez nitów to tylko ciężki breloczek.', end: 'Nity pierwsza klasa. Trzymaj kłódkę na szczęście.' },
  { good: 'hydro', to: 'basen', name: 'Ratownik Michał', msg: 'Cieknie nam rura. Wiem, że basen ma być mokry, ale nie w szatni.', end: 'Sucho! Tam, gdzie ma być sucho.' },
  { good: 'ogrod', to: 'gospodarstwo', name: 'Gospodyni Nowakowa', msg: 'Nasiona kapusty i sznurek. Proszowicka ziemia czeka, tylko ja nie lubię czekać.', end: 'Na jesień zapraszam po kapustę.' },
  { good: 'bhp', to: 'budowa', name: 'Kierownik budowy', msg: 'Jedzie kontrola, a mam jeden kask na sześciu ludzi. Nosimy go na zmianę.', end: 'Kaski są! Kontrola może wjeżdżać.', rush: 1 },
  { good: 'elektro', to: 'kino', name: 'Bileterka Hania', msg: 'Zgasły żarówki nad wejściem i zamiast KINO świeci się INO. Ratunku!', end: 'Świeci cały napis. Popcorn na koszt firmy.', rush: 1 },
  { good: 'szklo', to: 'hotel', name: 'Szef kuchni', msg: 'Kelner potknął się z tacą. Zostały mi dwie szklanki i jeden kelner, na razie.', end: 'Komplet i ani jednej rysy. Szacunek.' },
  { good: 'rtv', to: 'domy', name: 'Pan Andrzej', msg: 'Lodówka padła, a w niej bigos na trzy dni. Każda minuta się liczy!', end: 'Bigos uratowany. Zostanie pan na obiad?', rush: 1 },
  { good: 'chemia', to: 'parkwodny', name: 'Pani z Parku Wodnego', msg: 'Zjeżdżalnia skrzypi. Potrzebuję płynu, dużo płynu.', end: 'Teraz ślizga się aż za dobrze.' },
  { good: 'farby', to: 'budowa', name: 'Malarz Heniek', msg: 'Biała, biała i jeszcze jedna biała. Każda inna, proszę nie pomylić.', end: 'Dziękuję. Ta trzecia jest bardziej biała.' },
  { good: 'szklo', to: 'klodki', name: 'Żona mistrza Alojzego', msg: 'Garnek na rosół dla dwudziestu osób. Rodzina przyjeżdża na święta.', end: 'Zmieści się nawet teść.' },
  { good: 'ogrod', to: 'kopiec', name: 'Ogrodnik z Kopca', msg: 'Trawa na Kopcu łysieje. Nasiona proszę, zanim zauważą turyści.', end: 'Za miesiąc będzie jak dywan.' },
  { good: 'metal', to: 'gospodarstwo', name: 'Gospodarz Nowak', msg: 'Brama wisi na jednym zawiasie i na słowie honoru. Przywieź okucia.', end: 'Brama stoi. Honor też.' },
  { good: 'elektro', to: 'bloki', name: 'Dozorca z Czyżyn', msg: 'Światło na klatce miga jak na dyskotece. Emeryci już tańczą.', end: 'Koniec dyskoteki. Trochę szkoda.' },
  { good: 'kwiaty', to: 'dworzec', name: 'Zakochany Kamil', msg: 'Ona wysiada za chwilę z pociągu, a ja stoję z pustymi rękami!', end: 'Zdążył pan! Idę, bo pociąg już stoi.', rush: 1 },
];

// Trzy zlecenia: zamówienie sklepu, przerzut między sklepami i dostawa do klienta
export function tradeOffers(t, lots, pos, len, cap = 2, rnd = Math.random) {
  const by = Object.fromEntries(lots.map((l) => [l.id, l])), choose = (a) => a[rnd() * a.length | 0], out = [], rk = rankOf(t.done).i, st = t.stock;
  const add = (o) => { const stops = [o.from, ...(o.via || []), o.to]; let d = 0; for (let i = 1; i < stops.length; i++) d += len(by[stops[i - 1]], by[stops[i]]); const frag = o.goods.some((g) => GOODS[g].frag);
    out.push({ ...o, trade: 1, frag: frag ? 1 : 0, dist: d, fare: Math.round((16 + d * .04 + o.goods.length * 14 + (o.rush ? 12 : 0)) * (1 + rk * .08)), limit: Math.round((d / 11.5 + 34 + (stops.length - 2) * 16) * (o.rush ? .92 : 1.2)) }); };
  // 1. sklep z największymi brakami zamawia 1-4 towary; hurtownie układamy po drodze
  const need = (s) => keys.reduce((a, g) => a + (st[s][g] === 0 ? 3 : st[s][g] === 1 ? 1 : 0), 0) + rnd() * 2, shop = [...shops].sort((a, b) => need(b) - need(a))[0];
  const size = Math.min(4, Math.max(1, (rnd() < .3 ? cap + 1 : cap) - (rnd() < .35 ? 1 : 0))), goods = [...keys].sort((a, b) => st[shop][a] - st[shop][b] || rnd() - .5).slice(0, size), way = [], left = goods.map((g) => GOODS[g].from); let cur = { x: pos.x, z: pos.z };
  while (left.length) { left.sort((a, b) => Math.hypot(by[a].stop.x - cur.x, by[a].stop.z - cur.z) - Math.hypot(by[b].stop.x - cur.x, by[b].stop.z - cur.z)); const n = left.shift(); way.push(n); cur = by[n].stop; }
  add({ kind: 'order', from: way[0], via: way.slice(1), to: shop, shop, goods, name: SHOPS[shop].who, msg: choose(ORDER[shop]), end: choose(THANKS) });
  // 2. przerzut: największa różnica zapasu między dwoma sklepami
  let best = null; for (const g of keys) for (const a of shops) for (const b of shops) { const d = st[a][g] - st[b][g] + rnd() * .5; if (a !== b && st[a][g] > 1 && (!best || d > best.d)) best = { d, g, a, b }; }
  if (best) add({ kind: 'move', from: best.a, to: best.b, shop: best.b, src: best.a, goods: [best.g], name: SHOPS[best.b].who, msg: choose(MOVE), end: choose(THANKS) });
  // 3. klient z miasta; sklep musi mieć towar na półce
  const c = CLIENTS.filter((q) => shops.some((s) => st[s][q.good] > 0)).sort(() => rnd() - .5);
  for (const q of c) { if (out.length > 2) break; const s = shops.filter((k) => st[k][q.good] > 0).sort((a, b) => Math.hypot(by[a].stop.x - pos.x, by[a].stop.z - pos.z) - Math.hypot(by[b].stop.x - pos.x, by[b].stop.z - pos.z))[0]; add({ kind: 'client', from: s, to: q.to, src: s, goods: [q.good], name: q.name, msg: q.msg, end: q.end, rush: q.rush || 0 }); }
  // puste magazyny: zostają zamówienia dla pozostałych sklepów
  for (const s of shops) { if (out.length > 2) break; if (s === shop) continue; const g = [...keys].sort((a, b) => st[s][a] - st[s][b])[0]; add({ kind: 'order', from: GOODS[g].from, via: [], to: s, shop: s, goods: [g], name: SHOPS[s].who, msg: choose(ORDER[s]), end: choose(THANKS) }); }
  return out;
}

// Wykonane zlecenie zmienia zapasy, potem każdy sklep trochę sprzedaje. Zwraca utarg.
export function settleTrade(t, o, rnd = Math.random) {
  const cap = (n) => Math.max(0, Math.min(MAX, n)), st = t.stock;
  for (const g of o.goods) { if (o.kind === 'order') st[o.shop][g] = cap(st[o.shop][g] + BOX); else { const n = o.kind === 'move' ? Math.min(2, st[o.src][g]) : 1; st[o.src][g] = cap(st[o.src][g] - n); if (o.kind === 'move') st[o.shop][g] = cap(st[o.shop][g] + n); } }
  let sum = 0, sold = 0; for (const s of shops) for (const g of keys) if (st[s][g] > 0 && rnd() < .16) { st[s][g]--; sum += GOODS[g].price; sold++; }
  t.done++; t.sold += sold; return { sum, sold };
}
export const kindName = { order: 'Zamówienie', move: 'Między sklepami', client: 'Dostawa do klienta' };
export const GOOD_KEYS = keys, SHOP_KEYS = shops;
