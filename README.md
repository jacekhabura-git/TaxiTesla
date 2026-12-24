# Taxi Teslą po Krakowie

Gra 3D w przeglądarce, na telefon i komputer. Wozisz pasażerów elektryczną taksówką po uproszczonej mapie Krakowa i okolic: od Rynku i Wawelu przez Bronowice, Modlniczkę i Zabierzów aż do Rudawy.

## Uruchomienie

Bez instalacji i bez budowania. Potrzebny jest dowolny serwer plików:

```
npm start        # python3 -m http.server 8080, potem http://localhost:8080
```

Otwarcie `index.html` prosto z dysku nie zadziała, bo przeglądarki blokują wtedy moduły JavaScript.

## Sterowanie

| | Komputer | Telefon |
|---|---|---|
| Jazda, hamulec, cofanie | strzałki lub WASD | pedały po prawej |
| Skręt | ← → lub A D | strzałki po lewej |
| Hamulec ręczny | spacja | brak |
| Autopilot | F | przycisk |
| Mapa i nawigacja | M | dotknięcie minimapy |
| Kamera, klakson, radio | C, H, R | przyciski, radio w pauzie |
| Zlecenia | 1, 2, 3 | dotknięcie |
| Pauza | Esc | przycisk |

## Pliki

- `js/map.js`: skrzyżowania, ulice i miejsca. Tu przesuwa się i dodaje budynki.
- `js/places.js`: wygląd budynków charakterystycznych.
- `js/missions.js`: zlecenia, dialogi, stawki i oceny.
- `js/roads.js`: geometria ulic i wyznaczanie trasy.
- `js/world.js`: składanie świata, `js/traffic.js`: ruch, światła i piesi, `js/player.js`: fizyka auta.
- `vendor/`: three.js 0.170 (MIT), `fonts/`: Barlow (OFL).

## Testy

```
npm test                                             # mapa: ulice, działki, trasy
python3 -m http.server 8123 & node tests/autopilot.cjs 5   # autopilot wozi pasażerów (wymaga Playwrighta)
```

Nazwy sklepów i marek należą do ich właścicieli. Gra jest nieoficjalna, a szyldy są uproszczone.
