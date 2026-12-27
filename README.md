# Taxi Teslą po Krakowie

Gra 3D w przeglądarce, na telefon i komputer. Wozisz pasażerów elektryczną taksówką po uproszczonej mapie Krakowa i okolic: od Rynku i Wawelu przez Bronowice, Modlniczkę i Zabierzów aż do Rudawy, z lotniskiem w Balicach i zalewem w Kryspinowie. Na mapie są 53 miejsca, także w Michałowicach, Posądzy i Świątnikach Górnych.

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
| Kamera, klakson, radio | C, H, R | przyciski |
| Zlecenia | 1, 2, 3 | dotknięcie |
| Gang, zadanie gangu | G, 4 | wiersz pod zleceniami |
| Taxi albo handlarz | T | przełącznik nad zleceniami |
| Pauza | Esc | przycisk |

## Garaż, znaki i radio

- W garażu (przycisk na ekranie startowym, budynek na mapie albo mechanik) wybierasz pojazd: Tesla, Škoda kombi, dostawczy, mały klasyk, rodzinny SUV lub mikrobus. Meble wożą tylko auta dostawcze, a kursy grupowe lepiej płacą w mikrobusie.
- Znaki, tablice i latarnie przewracają się po uderzeniu i uszkadzają auto. Uderzenia gną blachy, tłuką lampy i szyby, auto zwalnia, dymi i ściąga na bok. Naprawia je mechanik.
- Przy stanie 0% kurs przepada, a laweta zabiera auto do warsztatu (250 zł). Mandaty i koszty napraw można wyłączyć w pauzie.
- Radio ma trzy stacje: relaks, techno i rock. Muzyka powstaje na żywo w przeglądarce, bez plików i licencji.

## Gangi i nocne wyścigi

- Są trzy gangi: Nocne Obwarzanki, Smocza Brygada i Chmura z Balic. Każdy ma własny bonus, neon pod autem i pięć misji fabularnych, a potem kolejne zlecenia bez końca. Część zadań ma przystanki po drodze, kruchy ładunek albo krótki czas.
- Za zadania i wyścigi rośnie szacunek, a z nim stopień w gangu i stawki.
- Wyścigi: Pauza → „Gangi i nocne wyścigi” (klawisz G), po dołączeniu do gangu na dole okna.
- Członkowie gangu ścigają się z trzema rywalami na trzech trasach. Po ulicach prawie nic wtedy nie jeździ.
- Między 23 a 5 światła migają na żółto, a ruch jest dużo mniejszy, także poza wyścigami.

## Tryb handlarza

- Masz trzy sklepy: w Posądzy, Michałowicach i Świątnikach Górnych. Towar bierzesz z dziesięciu hurtowni w Krakowie.
- Zaczynasz na placu najbliższego sklepu, a pojazdy są zwykłe: bez napisu TAXI, szachownicy i neonu gangu.
- Zlecenia są trzy: zamówienie sklepu (od jednej do czterech hurtowni), przewóz między sklepami i dostawa do klienta.
- Po każdym zleceniu sklepy sprzedają to, co mają na półkach. Puste półki nie zarabiają.
- Pojazd ogranicza liczbę hurtowni na jedno zlecenie: mały klasyk 1, Tesla i SUV 2, Škoda kombi i mikrobus 3, dostawczy 4.

## Prąd i paliwo

- Tesla jeździ na prąd, pozostałe auta na benzynę. Każde auto ma własny zapas.
- Poniżej 25% pod pulpitem pojawia się czerwony przycisk z zasięgiem i najbliższą stacją. Otwiera mapę z trzema najbliższymi ładowarkami albo stacjami paliw, dotknięcie nazwy ustawia trasę. Mapę otwiera też klawisz B albo M.
- Trwający kurs czeka: czas stoi, a po naładowaniu nawigacja sama wraca do celu.
- Stacji paliw jest sześć (`fuel: 1` w `js/map.js`), ładowarek trzynaście. Test: `node tests/energia.cjs`.

## Pogoda

- Słońce, chmury, deszcz, burza, mgła i śnieg zmieniają się same co 1,5 do 3 minut. W pauzie można wybrać jedną na stałe.
- Od pogody zależą hamowanie, przyspieszenie, skręt i poślizg. Droga schnie, a śnieg topnieje stopniowo. Przy dużej prędkości w deszczu pojawia się aquaplaning, a w burzy boczny wiatr.
- Autopilot, inne auta i rywale w wyścigach zwalniają na śliskiej drodze, a czas na kurs jest wtedy dłuższy.
- Mgła jest gęsta: widać od około 45 do 70 metrów.
- Liczby są w `js/weather.js`, test: `node tests/pogoda.cjs`.

## Zapis

Gra zapisuje się sama. „Zapisz i zamknij grę” w pauzie zapamiętuje też miejsce auta, porę dnia i trwający kurs. Aplikacja na Androida się wtedy zamyka, a w przeglądarce trzeba zamknąć kartę samemu.

## Pliki

- `js/map.js`: skrzyżowania, ulice i miejsca. Tu przesuwa się i dodaje budynki.
- `js/places.js`: wygląd budynków charakterystycznych.
- `js/missions.js`: zlecenia, dialogi, stawki i oceny.
- `js/gangs.js`: gangi, ich misje, trasy wyścigów i rywale.
- `js/trade.js`: hurtownie, sklepy, zapasy i zlecenia handlarza.
- `js/roads.js`: geometria ulic i wyznaczanie trasy.
- `js/world.js`: składanie świata, `js/traffic.js`: ruch, światła i piesi, `js/player.js`: fizyka auta.
- `js/cars.js`: pojazdy i ich cechy, `js/props.js`: przewracane znaki, `js/damage.js`: uszkodzenia, `js/radio.js`: stacje radiowe.
- `vendor/`: three.js 0.170 (MIT), `fonts/`: Barlow (OFL).

## Aplikacja na Androida

`android/build.sh` pakuje grę do jednego pliku APK (Android 8 lub nowszy). Aplikacja nie ma uprawnienia do internetu, więc działa całkiem offline, a postęp zapisuje na telefonie, osobno od wersji w przeglądarce. Przed kolejnym wydaniem zwiększ `versionCode` w `android/AndroidManifest.xml`. Klucz podpisu nie jest w repozytorium. Bez tego samego klucza nie da się zaktualizować zainstalowanej gry.

## Testy

```
npm test                                             # mapa: ulice, działki, trasy
python3 -m http.server 8123 & node tests/zielone.cjs   # auta ruszają na zielonym przy 20, 60 i 120 klatkach
node tests/autopilot.cjs 5 0 van   # autopilot wozi pasażerów (wymaga Playwrighta)
node tests/gangi.cjs     # gangi, zadania, noc, laweta w wyścigu
node tests/handel.cjs    # handel, zapis i wyjście
node tests/handlarz-jazda.cjs   # autopilot rozwozi towar
node tests/wyscigi.cjs   # prosty kierowca przejeżdża trasy wyścigów
```

Nazwy sklepów i marek należą do ich właścicieli. Gra jest nieoficjalna, a szyldy są uproszczone.
