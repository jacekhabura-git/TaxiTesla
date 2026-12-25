// Kursy: ręcznie napisane zlecenia i losowi pasażerowie.
export const STORIES = [
  { from: 'dworzec', to: 'rynek', name: 'Turystka Emma', msg: 'Dzień dobry! Na Rynek proszę. Podobno obwarzanki trzeba jeść, zanim znajdą je gołębie.', end: 'Dziękuję! Lecę po obwarzanka.' },
  { from: 'ikea', to: 'bloki', name: 'Pan Marek z szafą', msg: 'Szafa w sześciu paczkach, do tego lustro. Ostrożnie na zakrętach, bo lustro trzymam ja.', end: 'Dojechała cała. Została mi tylko jedna śrubka.', soft: 1, need: 'cargo' },
  { from: 'domy', to: 'szkola', name: 'Kuba, klasa 4b', msg: 'Zaraz dzwonek, a pierwsza jest matematyka! Szybko, ale mama prosiła, żeby przepisowo.', end: 'Zdążyłem! Szkoda, że na kartkówkę.', rush: 1 },
  { from: 'lodziarnia', to: 'basen', name: 'Zosia i trzy gałki', msg: 'Pistacja, malina i słony karmel. Topnieją, więc prosimy bez zwiedzania.', end: 'Karmel przeżył. Dziękujemy!', rush: 1 },
  { from: 'kino', to: 'kebab', name: 'Ekipa po seansie', msg: 'Film trwał trzy godziny. Do Pajdy, zanim nas głód pokona!', end: 'Czujesz ten zapach? Najlepszy koniec filmu.', group: 1 },
  { from: 'lotnisko', to: 'biurowce', name: 'Pani prezes Nowicka', msg: 'Za chwilę prezentacja w Business Parku. Proszę jechać tak, żeby kawa została w kubku.', end: 'Kubek pełny, slajdy gotowe. Świetna jazda.', soft: 1, rush: 1 },
  { from: 'obi', to: 'mechanik', name: 'Złota rączka Staszek', msg: 'Kupiłem klucz siedemnastkę. Mechanik mówi, że bez niego nie ruszy.', end: 'To był jednak rozmiar osiemnaście. Zaraz dzwonię po następny kurs.' },
  { from: 'leroy', to: 'domy', name: 'Państwo od remontu', msg: 'Mamy farbę „poranna mgła”. Żona widzi szary, ja biały. Pan nie musi się wypowiadać.', end: 'Będzie pięknie. Kiedyś.', soft: 1 },
  { from: 'jysk', to: 'kopiec', name: 'Janek z poduszką', msg: 'Biorę poduszkę i jadę oglądać zachód słońca z Kopca. Komfort to podstawa.', end: 'Widok i poduszka na pięć gwiazdek.' },
  { from: 'kosciol', to: 'lewiatan', name: 'Babcia Halina', msg: 'Po mszy tylko po drożdże i mąkę. Niech pan jedzie spokojnie, dziecko.', end: 'Tu masz cukierka na drogę.', soft: 1 },
  { from: 'szkola', to: 'planetarium', name: 'Pani od przyrody', msg: 'Jadę sprawdzić trasę przed wycieczką klasową. Dwadzieścia ośmioro dzieci, proszę trzymać kciuki.', end: 'Stąd już tylko do gwiazd.' },
  { from: 'apteka', to: 'bloki', name: 'Pan Zenon z katarem', msg: 'Wziąłem wszystko, co było na przeziębienie. Uchylę szybę, dobrze?', end: 'Zdrowia życzę. Przede wszystkim sobie.' },
  { from: 'm1', to: 'dworzec', name: 'Studentka Ola', msg: 'Pociąg do Tarnowa odjeżdża za chwilę! Torby to tylko drobne zakupy, przysięgam.', end: 'Peron trzeci, biegnę!', rush: 1 },
  { from: 'parkwodny', to: 'mcd', name: 'Rodzina Wiśniewskich', msg: 'Dzieci zjechały czterdzieści razy ze zjeżdżalni. Teraz chcą frytki.', end: 'Frytki uratują ten dzień.', group: 1 },
  { from: 'kfc', to: 'kino', name: 'Bartek z kubełkiem', msg: 'Reklamy trwają dwadzieścia minut, więc jestem spokojny. Ale niech pan jedzie.', end: 'Zdążyłem na zwiastuny!', rush: 1 },
  { from: 'biurowce', to: 'orlen', name: 'Programista Tomek', msg: 'Serwer padł, hot dog go podniesie. Jedziemy na stację.', end: 'Z sosem czosnkowym. To wersja stabilna.' },
  { from: 'lidl', to: 'kosciol', name: 'Pan młody Paweł', msg: 'Zapomniałem kwiatów, kupiłem w Lidlu. Proszę nikomu nie mówić.', end: 'Trzymaj kciuki! I ani słowa o kwiatach.', rush: 1 },
  { from: 'wawel', to: 'lotnisko', name: 'Profesor smokologii', msg: 'Pobrałem próbkę ognia do analizy. Proszę nie używać zapalniczki.', end: 'Nauka będzie panu wdzięczna.' },
  { from: 'basen', to: 'ikea', name: 'Ratownik Michał', msg: 'Skończyłem zmianę. Potrzebuję leżaka i klopsików, kolejność dowolna.', end: 'Pachnie klopsikami. Jestem na miejscu.' },
  { from: 'kebab', to: 'rynek', name: 'Grzesiek z dwoma kebabami', msg: 'Jeden dla mnie, jeden dla dziewczyny. Jest o co walczyć, więc bez gwałtownego hamowania.', end: 'Oba całe! Sos też został w środku.', soft: 1 },
  { from: 'planetarium', to: 'wawel', name: 'Astronomka Celina', msg: 'Kopernik studiował w Krakowie. Ja dziś tylko sprawdzam, czy smok widzi Marsa.', end: 'Orbita idealna, dziękuję.' },
  { from: 'bronowice', to: 'lodziarnia', name: 'Kasia i Magda', msg: 'Zakupy zrobione. Teraz najlepsze lody w okolicy, czyli aż do Rudawy.', end: 'Warto było jechać taki kawał.' },
  { from: 'lewiatan', to: 'leroy', name: 'Sołtys z Rudawy', msg: 'Ławka pod sklepem się rozpadła. Wieś wybrała mnie, żebym kupił deski.', end: 'Będzie ławka na pokolenia.' },
  { from: 'bloki', to: 'parkwodny', name: 'Dziadek Rysiek', msg: 'Wnuki myślą, że się boję zjeżdżalni. Dziś zobaczą.', end: 'Trzymaj mi okulary. Żartuję, do zobaczenia!' },
  { from: 'garaz', to: 'mechanik', name: 'Praktykant Olek', msg: 'Szef kazał zawieźć mnie do mechanika. Mam się uczyć od najlepszych, czyli patrzeć, jak pan jeździ.', end: 'Zapisałem: kierunkowskaz to nie ozdoba.' },
  { from: 'jysk', to: 'domy', name: 'Pani Renata z materacem', msg: 'Materac dwuosobowy, twardość średnia. Już go przetestowałam w sklepie, zasnęłam.', end: 'Dziś wreszcie się wyśpię.', need: 'cargo' },
  { from: 'leroy', to: 'szkola', name: 'Woźny Tadeusz', msg: 'Deski na scenę. Jasełka tuż-tuż, a trzej królowie nie mają gdzie stanąć.', end: 'Scena będzie jak w Teatrze Słowackiego.', need: 'cargo', rush: 1 },
  { from: 'obi', to: 'kosciol', name: 'Organista Józef', msg: 'Wiozę drabinę i cztery wiadra farby. Dach przecieka dokładnie nad organami.', end: 'W niedzielę zagram coś dla kierowcy.', need: 'cargo', soft: 1 },
  { from: 'hotel', to: 'zalew', name: 'Turystka Ingrid', msg: 'W Szwecji kąpiemy się w grudniu. Proszę tylko nie wyłączać ogrzewania.', end: 'Lagom ciepło. Tack!' },
  { from: 'gorka', to: 'lotnisko', name: 'Spotter Bartek', msg: 'Za kwadrans ląduje coś dużego. Muszę być po drugiej stronie płotu!', end: 'Mam zdjęcie. I pan też jest na nim w tle.', rush: 1 },
  { from: 'cargo', to: 'm1', name: 'Pan Zenon z cargo', msg: 'Trzy palety zabawek utknęły w odprawie. Zostały tylko te, które grają kolędy.', end: 'Już słyszę „Wśród nocnej ciszy” z bagażnika.', need: 'cargo' },
  { from: 'hangary', to: 'mechanik', name: 'Mechanik lotniczy Ewa', msg: 'Samoloty naprawiam sama. Ale mój golf to zupełnie inna liga.', end: 'Tam przynajmniej są instrukcje.' },
  { from: 'parking', to: 'hotel', name: 'Pan z biletem parkingowym', msg: 'Trzy tygodnie postoju. Taniej było kupić drugi samochód.', end: 'Paragon oprawię w ramkę.' },
  { from: 'masarnia', to: 'dworzec', name: 'Pani Zofia z Liszek', msg: 'Kiełbasa lisiecka dla syna w Warszawie. Pociąg nie poczeka, kiełbasa też nie.', end: 'Pętko dla pana. Należy się.', rush: 1 },
  { from: 'gospodarstwo', to: 'rynek', name: 'Gospodyni Nowakowa', msg: 'Wiozę kapustę na kiermasz. Cztery główki na kolana, reszta do bagażnika.', end: 'Dla pana główka gratis. Kapusty, oczywiście.' },
  { from: 'budowa', to: 'obi', name: 'Majster Zdzisiek', msg: 'Ktoś zamurował mi poziomicę w ścianie. Kupię nową i udaję, że nic się nie stało.', end: 'Ani słowa kierownikowi.' },
  { from: 'klodki', to: 'wawel', name: 'Mistrz Alojzy', msg: 'Kłódka do królewskiego skarbca. Klucz mam w drugiej kieszeni, chyba.', end: 'Pasuje! Smok może spać spokojnie.', soft: 1 },
];
const NAMES = ['Pani Krystyna', 'Pan Adam', 'Natalia', 'Pan Wojtek', 'Student Filip', 'Pani Beata', 'Iwona', 'Dawid', 'Pani Danuta', 'Szymon', 'Marta', 'Pan Leszek', 'Turysta Luca', 'Weronika'];
const LINES = ['Dzień dobry! Pierwszy raz jadę taką cichą taksówką.', 'Proszę jechać, jak pan uważa. Byle nie przez Aleje o szesnastej.', 'Czy to prawda, że ona sama jeździ?', 'Ładna pogoda na kurs, prawda?', 'Jak będzie korek, to opowiem o moim zięciu.', 'Poproszę spokojnie, dopiero jadłam obiad.', 'Ma pan ładowarkę do telefonu? No tak, głupie pytanie.', 'Tylko szybko sprawdzę maile i już nie przeszkadzam.'];
const THANKS = ['Dziękuję, do widzenia!', 'Bardzo przyjemna jazda.', 'Reszty nie trzeba.', 'Polecę pana znajomym.', 'Miłego dnia i szerokiej drogi!'];
const CARGO = ['Kanapa trzyosobowa. Na metce było napisane, że mała.', 'Regał, dwa krzesła i roślina, która kosztowała więcej niż regał.', 'Lodówka. Proszę jej nie kłaść, bo się obrazi.', 'Stół dębowy po promocji. Sam bym go nie uniósł.', 'Cała kuchnia w paczkach. Instrukcja też waży swoje.'];
const GROUP = ['Jest nas siedmioro i wszyscy mówimy naraz.', 'Drużyna szachowa. Najgłośniejsza w Małopolsce.', 'Wieczór panieński, ale kulturalny. Na razie.', 'Rodzinny zjazd, wujek siada z przodu.'];
const pick = (a) => a[Math.random() * a.length | 0];

export function makeOffers(lots, done, pos, len, veh = {}) {
  lots = lots.filter((l) => !l.trade); // hurtownie i sklepy ma tryb handlarza
  const by = Object.fromEntries(lots.map((l) => [l.id, l])), out = [], near = (id) => Math.hypot(by[id].stop.x - pos.x, by[id].stop.z - pos.z);
  const open = STORIES.map((s, i) => ({ ...s, story: i })).filter((s) => !done.includes(s.story)).sort((a, b) => near(a.from) - near(b.from));
  // w dostawczym zawsze jest kurs z meblami, w mikrobusie grupa; bez dostawczego najwyżej jedno takie zlecenie
  const special = (o) => o.need === 'cargo', gr = pick(['ikea', 'jysk', 'leroy', 'obi']);
  if (veh.cargo) { const s = open.find(special); out.push(s || { from: gr, to: pick(['bloki', 'domy', 'biurowce', 'szkola', 'lewiatan', 'rynek']), name: pick(NAMES), msg: pick(CARGO), end: pick(THANKS), need: 'cargo', soft: 1 }); if (s) open.splice(open.indexOf(s), 1); }
  if (veh.group) { const s = open.find((o) => o.group); out.push(s || { from: pick(['dworzec', 'rynek', 'lotnisko', 'kino']), to: pick(['parkwodny', 'planetarium', 'wawel', 'kebab']), name: 'Grupa ośmiu osób', msg: pick(GROUP), end: pick(THANKS), group: 1 }); if (s) open.splice(open.indexOf(s), 1); }
  if (!veh.cargo) { let seen = 0; for (let i = open.length - 1; i >= 0; i--) if (special(open[i]) && (seen++ || open.length > 6 && Math.random() < .4)) open.splice(i, 1); }
  if (open.length) out.push(open[0]);
  if (open.length > 1 && out.length < 3) out.push(open[1 + Math.floor(Math.random() * Math.min(4, open.length - 1))]);
  let guard = 0;
  while (out.length < 3 && guard++ < 60) {
    const from = pick([...lots].sort((a, b) => near(a.id) - near(b.id)).slice(0, 8)), to = pick(lots);
    if (from === to || out.some((o) => o.from === from.id) || Math.hypot(from.stop.x - to.stop.x, from.stop.z - to.stop.z) < 250) continue;
    out.push({ from: from.id, to: to.id, name: pick(NAMES), msg: pick(LINES), end: pick(THANKS), rush: Math.random() < .2 ? 1 : 0 });
  }
  return out.map((o) => { const d = len(by[o.from], by[o.to]), k = o.need === 'cargo' ? 1.6 : o.group && veh.group ? 1.5 : 1; return { ...o, dist: d, away: near(o.from), fare: Math.round((9 + d * .042) * k + (o.rush ? 8 : 0) + (o.story !== undefined ? 12 : 0)), limit: Math.round((d / 11.5 + 28) * (o.rush ? .86 : 1.12)) }; });
}
// Ocena przejazdu 1..5 i napiwek
export function settle(o, comfort, time, tipK = 1) {
  const late = Math.max(0, time - o.limit), stars = Math.max(1, Math.min(5, Math.round((5 - (100 - comfort) / (o.soft ? 16 : 22) - late / 18) * 2) / 2));
  const tip = Math.round(tipK * o.fare * (stars >= 4.5 ? .3 : stars >= 4 ? .15 : 0) + (late === 0 && o.rush ? o.fare * .2 : 0));
  return { stars, tip, late: Math.round(late) };
}
