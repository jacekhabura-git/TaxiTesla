// Dane mapy: uproszczony Kraków i trasa przez Bronowice, Modlniczkę i Zabierzów do Rudawy.
// Jednostka = 1 metr w grze. x rośnie na wschód, z na południe. Rynek Główny leży w (0, 0).

export const BOUNDS = { x0: -2760, x1: 1130, z0: -930, z1: 640 };

// id: [x, z, sygnalizacja]
export const NODES = {
  P1: [-95, -95, 1], P2: [95, -95, 1], P3: [105, 75, 0], P4: [0, 130, 0], P5: [-105, 75, 0],
  KL: [0, -270, 1], A1: [-250, -215, 1], A2: [-290, -40, 1], A3: [-250, 185, 1],
  MG: [270, -110, 1], GR: [275, 130, 1], ST: [20, 262, 1],
  E1: [500, 105, 0], E2: [740, 85, 0], E3: [980, 10, 0], E4: [790, -190, 0], E5: [510, -170, 1],
  N1: [70, -460, 1], N2: [390, -430, 0],
  S1: [-285, 440, 0], S2: [10, 460, 1], S3: [290, 430, 0],
  W1: [-445, -285, 0], W2: [-620, -335, 1], W3: [-860, -480, 1],
  O1: [-590, -590, 0], O2: [-290, -560, 1],
  B1: [-470, -120, 0], B2: [-640, -20, 1], B3: [-470, 120, 0],
  V1: [-880, -260, 1], V2: [-1110, -310, 0], V3: [-1370, -380, 1], V4: [-1430, -220, 0], V5: [-1600, -430, 0],
  K1: [-1090, -545, 0], K2: [-1330, -590, 1],
  Z1: [-1720, -650, 1], Z2: [-1930, -700, 1], Z3: [-1780, -480, 0], Z4: [-1980, -520, 0],
  L1: [-990, -20, 0], L2: [-1120, 60, 0], L3: [-1480, 72, 0], L4: [-1850, 50, 0], L5: [-1885, -165, 0], L6: [-1660, -158, 0],
  R0: [-2200, -780, 0], R1: [-2460, -790, 0], R2: [-2610, -640, 0], R3: [-2400, -570, 0],
};

// [od, do, { name, main (2 pasy w każdą stronę), limit, fill (zabudowa), via }]
export const EDGES = [
  ['P1', 'P2', { name: 'ul. Basztowa', limit: 30, fill: 'old', inner: 1 }],
  ['P2', 'P3', { name: 'ul. Westerplatte', limit: 30, fill: 'old', inner: 1, via: [[118, -10]] }],
  ['P3', 'P4', { name: 'ul. św. Gertrudy', limit: 30, fill: 'old', inner: 1, via: [[66, 118]] }],
  ['P4', 'P5', { name: 'ul. Podzamcze', limit: 30, fill: 'old', inner: 1, via: [[-66, 118]] }],
  ['P5', 'P1', { name: 'ul. Podwale', limit: 30, fill: 'old', inner: 1, via: [[-120, -10]] }],
  ['P1', 'KL', { name: 'ul. Długa', limit: 50, fill: 'old' }],
  ['P2', 'KL', { name: 'ul. Warszawska', limit: 50, fill: 'old' }],
  ['P1', 'A1', { name: 'ul. Karmelicka', limit: 50, fill: 'old' }],
  ['P5', 'A2', { name: 'ul. Piłsudskiego', limit: 50, fill: 'old' }],
  ['P2', 'MG', { name: 'ul. Lubicz', limit: 50, fill: 'old' }],
  ['P3', 'GR', { name: 'ul. Kopernika', limit: 50, fill: 'old' }],
  ['P4', 'ST', { name: 'ul. Stradomska', limit: 50, fill: 'old' }],
  ['KL', 'A1', { name: 'al. Słowackiego', main: 1, limit: 50, fill: 'old', via: [[-130, -262]] }],
  ['A1', 'A2', { name: 'al. Mickiewicza', main: 1, limit: 50, fill: 'old' }],
  ['A2', 'A3', { name: 'al. Krasińskiego', main: 1, limit: 50, fill: 'old' }],
  ['A3', 'ST', { name: 'Bulwar Czerwieński', limit: 50, fill: 'none', via: [[-130, 272]] }],
  ['ST', 'GR', { name: 'ul. Dietla', limit: 50, fill: 'old', via: [[160, 225]] }],
  ['KL', 'MG', { name: 'al. 29 Listopada', main: 1, limit: 50, fill: 'blok', via: [[160, -225]] }],
  ['MG', 'GR', { name: 'al. Powstania Warszawskiego', main: 1, limit: 70, fill: 'office' }],
  ['GR', 'E1', { name: 'al. Pokoju', main: 1, limit: 70, fill: 'blok' }],
  ['E1', 'E2', { name: 'al. Pokoju', main: 1, limit: 70, fill: 'blok' }],
  ['E2', 'E3', { name: 'al. Pokoju', main: 1, limit: 70, fill: 'blok' }],
  ['E3', 'E4', { name: 'al. Andersa', limit: 50, fill: 'blok', via: [[925, -120]] }],
  ['E4', 'E5', { name: 'al. Jana Pawła II', limit: 50, fill: 'blok' }],
  ['E5', 'MG', { name: 'ul. Mogilska', main: 1, limit: 50, fill: 'office' }],
  ['E1', 'E5', { name: 'ul. Lema', limit: 50, fill: 'office' }],
  ['KL', 'N1', { name: 'ul. Prądnicka', limit: 50, fill: 'blok' }],
  ['N1', 'N2', { name: 'ul. Dobrego Pasterza', main: 1, limit: 50, fill: 'blok' }],
  ['N2', 'E5', { name: 'ul. Meissnera', limit: 50, fill: 'blok' }],
  ['A3', 'S1', { name: 'most Dębnicki', main: 1, limit: 50, fill: 'bridge' }],
  ['ST', 'S2', { name: 'most Piłsudskiego', limit: 50, fill: 'bridge' }],
  ['GR', 'S3', { name: 'most Kotlarski', main: 1, limit: 70, fill: 'bridge' }],
  ['S1', 'S2', { name: 'ul. Konopnickiej', limit: 50, fill: 'blok' }],
  ['S2', 'S3', { name: 'ul. Kalwaryjska', limit: 50, fill: 'blok' }],
  ['A2', 'B1', { name: 'al. 3 Maja', limit: 50, fill: 'park' }],
  ['B1', 'B2', { name: 'ul. Piastowska', limit: 50, fill: 'park', via: [[-575, -85]] }],
  ['B2', 'B3', { name: 'al. Focha', limit: 50, fill: 'park', via: [[-575, 80]] }],
  ['B3', 'A3', { name: 'ul. Kościuszki', limit: 50, fill: 'old' }],
  ['B1', 'W1', { name: 'ul. Reymonta', limit: 50, fill: 'blok' }],
  ['A1', 'W1', { name: 'ul. Królewska', limit: 50, fill: 'old' }],
  ['W1', 'W2', { name: 'ul. Podchorążych', limit: 50, fill: 'blok' }],
  ['W2', 'W3', { name: 'ul. Bronowicka', limit: 50, fill: 'blok' }],
  ['A1', 'O2', { name: 'ul. Wrocławska', limit: 50, fill: 'blok' }],
  ['W3', 'O1', { name: 'ul. Conrada', main: 1, limit: 70, fill: 'trees' }],
  ['O1', 'O2', { name: 'ul. Opolska', main: 1, limit: 70, fill: 'blok' }],
  ['O2', 'N1', { name: 'ul. Opolska', main: 1, limit: 70, fill: 'blok', via: [[-110, -530]] }],
  ['B2', 'V1', { name: 'ul. Królowej Jadwigi', limit: 50, fill: 'house', via: [[-780, -110]] }],
  ['W2', 'V1', { name: 'ul. Balicka', limit: 50, fill: 'house' }],
  ['V1', 'V2', { name: 'ul. Balicka', limit: 50, fill: 'house' }],
  ['V2', 'V3', { name: 'ul. Krakowska, Balice', limit: 70, fill: 'trees' }],
  ['V3', 'V4', { name: 'ul. Medweckiego', limit: 50, fill: 'trees' }],
  ['V4', 'V5', { name: 'ul. Olszanicka', limit: 70, fill: 'trees', via: [[-1560, -290]] }],
  ['V3', 'V5', { name: 'ul. Szczyglice', limit: 50, fill: 'house' }],
  ['V3', 'K2', { name: 'łącznik A4', limit: 70, fill: 'trees' }],
  ['W3', 'K1', { name: 'ul. Pasternik (DK79)', main: 1, limit: 70, fill: 'trees' }],
  ['K1', 'K2', { name: 'Modlniczka (DK79)', main: 1, limit: 70, fill: 'trees' }],
  ['K2', 'Z1', { name: 'DK79', limit: 90, fill: 'trees', via: [[-1520, -600]] }],
  ['V5', 'Z3', { name: 'ul. Balicka, Zabierzów', limit: 50, fill: 'house' }],
  ['Z1', 'Z2', { name: 'ul. Krakowska, Zabierzów', limit: 50, fill: 'house' }],
  ['Z1', 'Z3', { name: 'ul. Kolejowa, Zabierzów', limit: 50, fill: 'house' }],
  ['Z3', 'Z4', { name: 'ul. Leśna, Zabierzów', limit: 50, fill: 'house' }],
  ['Z2', 'Z4', { name: 'ul. Śląska, Zabierzów', limit: 50, fill: 'house' }],
  ['Z2', 'R0', { name: 'DK79', limit: 90, fill: 'trees' }],
  ['R0', 'R1', { name: 'ul. Krakowska, Rudawa', limit: 50, fill: 'house' }],
  ['R1', 'R2', { name: 'ul. Dunajewskiego, Rudawa', limit: 50, fill: 'house', via: [[-2575, -735]] }],
  ['R2', 'R3', { name: 'ul. Legionów Polskich, Rudawa', limit: 50, fill: 'house' }],
  ['R3', 'R1', { name: 'Rynek, Rudawa', limit: 30, fill: 'house' }],
  ['R3', 'Z4', { name: 'droga przez Niegoszowice', limit: 70, fill: 'trees', via: [[-2190, -545]] }],
  // okolice lotniska
  ['V2', 'L1', { name: 'ul. Lotnicza, Balice', limit: 70, fill: 'trees', via: [[-1010, -180]] }],
  ['L1', 'B2', { name: 'ul. Księcia Józefa', limit: 70, fill: 'trees', via: [[-810, 25]] }],
  ['L1', 'L2', { name: 'ul. Kryspinowska', limit: 50, fill: 'trees' }],
  ['L2', 'L3', { name: 'ul. Nad Zalewem, Kryspinów', limit: 50, fill: 'house' }],
  ['L3', 'L4', { name: 'ul. Liszecka, Cholerzyn', limit: 50, fill: 'house' }],
  ['L4', 'L5', { name: 'ul. Morawicka', limit: 70, fill: 'trees' }],
  ['L5', 'L6', { name: 'ul. Hangarowa', limit: 50, fill: 'none' }],
  ['L6', 'V4', { name: 'ul. Cargo', limit: 50, fill: 'none' }],
  ['L5', 'V5', { name: 'ul. Radarowa', limit: 70, fill: 'trees', via: [[-1770, -330]] }],
];

// Pas startowy (oś wschód-zachód) i jezioro: środek, półosie
export const RUNWAY = { x0: -1815, x1: -1045, z: -56, half: 21 };
export const LAKES = [[-1310, 165, 118, 50]];

export const RIVER = { half: 26, pts: [[-2900, 420], [-1700, 330], [-1100, 260], [-760, 300], [-480, 330], [-250, 335], [-100, 358], [40, 362], [180, 345], [300, 300], [480, 262], [800, 250], [1300, 330]] };

// Place: e = ulica, t = położenie na odcinku 0..1, side = 1 prawa / -1 lewa strona (patrząc od pierwszego węzła),
// w = szerokość działki, d = głębokość, kind = typ budynku
export const POIS = [
  { id: 'ikea', name: 'IKEA', area: 'Conrada', e: 'W3-O1', t: .56, side: -1, w: 122, d: 105, kind: 'ikea', color: '#0058a3', charger: 1 },
  { id: 'obi', name: 'OBI', area: 'Conrada', e: 'W3-O1', t: .66, side: 1, w: 92, d: 78, kind: 'obi', color: '#f07d00' },
  { id: 'bronowice', name: 'Galeria Bronowice', area: 'Bronowice', e: 'W2-W3', t: .62, side: -1, w: 118, d: 84, kind: 'mall', color: '#8a2a7c' },
  { id: 'leroy', name: 'Leroy Merlin', area: 'Modlniczka', e: 'K1-K2', t: .47, side: 1, w: 112, d: 92, kind: 'leroy', color: '#66a61e' },
  { id: 'jysk', name: 'JYSK', area: 'Modlniczka', e: 'K1-K2', t: .5, side: -1, w: 66, d: 62, kind: 'jysk', color: '#143c8a' },
  { id: 'mcd', name: "McDonald's", area: 'Pasternik', e: 'W3-K1', t: .5, side: 1, w: 58, d: 50, kind: 'mcd', color: '#c8102e' },
  { id: 'orlen', name: 'Orlen', area: 'DK79', e: 'K2-Z1', t: .20, side: 1, w: 66, d: 50, kind: 'orlen', color: '#e2001a', charger: 1 },
  { id: 'lidl', name: 'Lidl', area: 'Zabierzów', e: 'K2-Z1', t: .70, side: -1, w: 68, d: 68, kind: 'lidl', color: '#0050aa', charger: 1 },
  { id: 'biurowce', name: 'Biurowce', area: 'Business Park, Zabierzów', e: 'Z1-Z3', t: .5, side: -1, w: 96, d: 76, kind: 'offices', color: '#2d6f8f' },
  { id: 'domy', name: 'Domy w Zabierzowie', area: 'ul. Krakowska', e: 'Z1-Z2', t: .5, side: 1, w: 84, d: 46, kind: 'houses', color: '#a0522d' },
  { id: 'basen', name: 'Basen', area: 'Zabierzów', e: 'Z3-Z4', t: .5, side: -1, w: 62, d: 52, kind: 'pool', color: '#0091b5' },
  { id: 'kebab', name: 'Kebab u Pajdy', area: 'DK79', e: 'Z2-R0', t: .5, side: 1, w: 34, d: 30, kind: 'kebab', color: '#d2461e' },
  { id: 'lodziarnia', name: 'Lodziarnia', area: 'Rudawa', e: 'R0-R1', t: .5, side: -1, w: 32, d: 30, kind: 'icecream', color: '#e55c93' },
  { id: 'lewiatan', name: 'Lewiatan', area: 'Rudawa', e: 'R1-R2', t: .3, side: -1, w: 42, d: 44, kind: 'lewiatan', color: '#d21f26' },
  { id: 'szkola', name: 'Szkoła Podstawowa w Rudawie', area: 'Rudawa', e: 'R2-R3', t: .5, side: 1, w: 76, d: 66, kind: 'school', color: '#c9821c' },
  { id: 'kosciol', name: 'Kościół w Rudawie', area: 'Rudawa', e: 'R3-R1', t: .5, side: 1, w: 52, d: 62, kind: 'church', color: '#7b5a3c' },
  { id: 'mechanik', name: 'Mechanik', area: 'ul. Balicka', e: 'V1-V2', t: .55, side: -1, w: 46, d: 42, kind: 'mechanic', color: '#4d5963' },
  { id: 'lotnisko', name: 'Lotnisko Balice', area: 'Balice', e: 'V3-V4', t: .55, side: -1, w: 112, d: 150, kind: 'airport', color: '#2b6cb0' },
  { id: 'cargo', name: 'Terminal Cargo', area: 'ul. Cargo, Balice', e: 'L6-V4', t: .5, side: 1, w: 92, d: 58, kind: 'cargo', color: '#c26a1a' },
  { id: 'hangary', name: 'Hangary', area: 'ul. Hangarowa, Balice', e: 'L5-L6', t: .5, side: 1, w: 104, d: 56, kind: 'hangars', color: '#52708a' },
  { id: 'hotel', name: 'Hotel przy lotnisku', area: 'Balice', e: 'V3-V4', t: .5, side: 1, w: 46, d: 40, kind: 'hotel', color: '#7a3e8c' },
  { id: 'parking', name: 'Parking P1', area: 'Balice', e: 'V2-V3', t: .34, side: -1, w: 74, d: 44, kind: 'parking', color: '#2a6fbb', charger: 1 },
  { id: 'gorka', name: 'Górka spotterów', area: 'Cholerzyn', e: 'L3-L4', t: .3, side: 1, w: 50, d: 44, kind: 'spotters', color: '#5b8a3c' },
  { id: 'zalew', name: 'Zalew Kryspinów', area: 'Kryspinów', e: 'L2-L3', t: .5, side: -1, w: 96, d: 34, kind: 'beach', color: '#1a93b8' },
  { id: 'masarnia', name: 'Kiełbasa Lisiecka', area: 'ul. Liszecka', e: 'L3-L4', t: .62, side: -1, w: 34, d: 32, kind: 'sausage', color: '#a33a2a' },
  { id: 'kfc', name: 'KFC', area: 'Opolska', e: 'O1-O2', t: .5, side: 1, w: 54, d: 48, kind: 'kfc', color: '#c4122f' },
  { id: 'apteka', name: 'Apteka', area: 'ul. Królewska', e: 'A1-W1', t: .5, side: 1, w: 26, d: 24, kind: 'pharmacy', color: '#12854a' },
  { id: 'kino', name: 'Kino', area: 'al. Krasińskiego', e: 'A2-A3', t: .5, side: -1, w: 58, d: 48, kind: 'cinema', color: '#b3202c' },
  { id: 'parkwodny', name: 'Park Wodny', area: 'Dobrego Pasterza', e: 'N1-N2', t: .5, side: -1, w: 96, d: 76, kind: 'aquapark', color: '#0a86c9' },
  { id: 'planetarium', name: 'Planetarium', area: 'Ogród Doświadczeń', e: 'E1-E2', t: .5, side: 1, w: 74, d: 62, kind: 'planetarium', color: '#3a3f8f' },
  { id: 'm1', name: 'Galeria M1', area: 'al. Pokoju', e: 'E2-E3', t: .5, side: -1, w: 130, d: 92, kind: 'm1', color: '#d22630', charger: 1 },
  { id: 'bloki', name: 'Bloki w Czyżynach', area: 'al. Jana Pawła II', e: 'E4-E5', t: .5, side: 1, w: 120, d: 70, kind: 'blocks', color: '#5e7486' },
  { id: 'dworzec', name: 'Dworzec Główny', area: 'ul. Lubicz', e: 'P2-MG', t: .52, side: -1, w: 74, d: 40, kind: 'station', color: '#9a6b2f' },
  { id: 'garaz', name: 'Garaż', area: 'ul. Lubicz', e: 'P2-MG', t: .3, side: 1, w: 34, d: 30, kind: 'garage', color: '#2b3a47' },
  { id: 'rynek', name: 'Rynek Główny', area: 'Stare Miasto', e: 'P1-P2', t: .5, side: 1, w: 0, d: 0, kind: 'none', color: '#b8862b' },
  { id: 'wawel', name: 'Wawel', area: 'nad Wisłą', e: 'A3-ST', t: .5, side: -1, w: 0, d: 0, kind: 'none', color: '#a4462f' },
  { id: 'kopiec', name: 'Kopiec Kościuszki', area: 'Zwierzyniec', e: 'B2-B3', t: .42, side: 1, w: 0, d: 0, kind: 'none', color: '#4c8a3a' },
];

// Obszary bez zabudowy losowej: [x, z, półszerokość, półgłębokość]
export const RESERVED = [
  [0, -5, 86, 86],       // Rynek i Planty
  [-115, 188, 62, 56],   // Wawel
  [-450, 0, 118, 92],    // Błonia
  [-690, 130, 60, 60],   // Kopiec Kościuszki
  [-1430, -56, 400, 30],  // Pas startowy
];

export const TOWNS = [
  { name: 'KRAKÓW', e: 'W3-K1', t: .82, dir: -1 }, { name: 'MODLNICZKA', e: 'W3-K1', t: .86, dir: 1 },
  { name: 'ZABIERZÓW', e: 'K2-Z1', t: .56, dir: 1 }, { name: 'ZABIERZÓW', e: 'Z2-R0', t: .15, dir: -1 },
  { name: 'RUDAWA', e: 'Z2-R0', t: .88, dir: 1 }, { name: 'RUDAWA', e: 'R3-Z4', t: .12, dir: -1 },
  { name: 'BALICE', e: 'V2-V3', t: .5, dir: 1 }, { name: 'KRYSPINÓW', e: 'L1-L2', t: .7, dir: 1 }, { name: 'CHOLERZYN', e: 'L2-L3', t: .88, dir: 1 }, { name: 'BALICE', e: 'L4-L5', t: .7, dir: 1 }, { name: 'KRAKÓW', e: 'L1-B2', t: .4, dir: 1 }, { name: 'KRAKÓW', e: 'V1-V2', t: .9, dir: -1 },
];
export const GUIDES = [
  { lines: ['↑ Zabierzów 79', '↑ Rudawa'], e: 'W3-K1', t: .12, dir: 1 },
  { lines: ['↑ Rudawa', '← Business Park'], e: 'K2-Z1', t: .9, dir: 1 },
  { lines: ['↑ Bronowice 79', '→ Centrum'], e: 'A1-W1', t: .75, dir: 1 },
  { lines: ['↑ Kraków 79', '→ Balice'], e: 'K2-Z1', t: .12, dir: -1 },
  { lines: ['↑ Centrum', '→ Zakopane'], e: 'W3-O1', t: .12, dir: 1 },
  { lines: ['↑ Lotnisko', '← Kryspinów'], e: 'V1-V2', t: .8, dir: 1 },
  { lines: ['↑ Cargo', '→ Terminal'], e: 'L5-L6', t: .2, dir: 1 },
  { lines: ['↑ Nowa Huta', '→ Most Kotlarski'], e: 'MG-GR', t: .6, dir: 1 },
];
