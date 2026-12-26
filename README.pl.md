[English](README.md) | **Polski**

[![Strona w 25 sekund: filmy, samochód na magistrali CAN, program, który słyszy drona, mapa hackathonów i Paint](docs/assets/tour.webp)](https://hapole0n.github.io)

[![CI](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml)
[![Licencja: MIT](https://img.shields.io/badge/licencja-MIT-000080)](LICENSE)

**[hapole0n.github.io](https://hapole0n.github.io)** to moja strona: pulpit z 1995 roku, na nim 33 filmy, 60 zdjęć i obrazków, dziewięć hackathonów na mapie i dziesięć programów. Programy liczą to, co pokazują, w przeglądarce, po polsku i po angielsku. Strona działa też na telefonie.

## Programy

| Program | Co robi |
|---|---|
| `bcm stand` | panel z mojej pracy inżynierskiej: włącz lampy, przerwij obwód i poszukaj zmiany na dwóch magistralach CAN i na oscyloskopie |
| `lock.exe` | cztery zamki: UART, SPI, CAN i Modbus. Odczytaj bity z przebiegu i wpisz bajt. Za każdym razem są nowe kody |
| `drone ear` | spektrogram i grzebień harmonicznych, który znajduje drona w policzonych dźwiękach albo przez Twój mikrofon |
| `room.exe` | napisz do lampy: `impreza na 4 sekundy`, `#ffb347`, `zachód za 10 sekund`, po angielsku też |
| `Paint` | 28 kolorów i kapibara do pokolorowania |
| `power attack` | szyfruje wpisany sekret i odczytuje klucz z symulowanego poboru mocy |
| `arm.exe` | ramię robota z kinematyką odwrotną sortuje śmieci, samo albo pod Twoją myszką |
| `drone radar` | znajduje drona z różnic czasu dotarcia dźwięku do czterech mikrofonów |
| `motor.exe` | silnik prądu stałego z trzema regulatorami w kaskadzie albo z tym z mojego sprawozdania z 2024 roku |
| Księga gości | wpis od razu staje się publicznym zgłoszeniem w tym repozytorium, z nazwą konta. Na stronie pojawia się, gdy go przeczytam |

![Lampa na stanowisku ma przerwany obwód, drugi bajt ramki ją wskazuje](docs/assets/bcm.webp)

## Co jest prawdziwe, a co jest modelem

- `bcm stand`: identyfikatory, długości i zawartość ramek odczytałem ze zdjęć prawdziwego stanowiska. Przyciski, odstępy czasu i bity uszkodzonych lamp w `1020C040` wymyśliłem na potrzeby strony. Program stanowiska nie jest publiczny.
- `drone ear` to demo do nauki, nie kod DDDS. Dźwięki, odległość i głośność to prosty model. Dźwięk z mikrofonu zostaje w przeglądarce.
- `lock.exe` ma losowe kody, nigdy te z ćwiczenia na uczelni.
- Atak na AES działa na przebiegach z symulacji.

## Jak to jest zrobione

Zwykły HTML, CSS i moduły JavaScript, bez frameworka i bez kroku budowania. Jeden piksel pulpitu to zawsze całkowita liczba pikseli ekranu, dlatego litery i ikony są ostre. Przeglądarka nie pozwala wyłączyć wygładzania czcionek, więc [tools/make_fonts.py](tools/make_fonts.py) zamienia każdy znak Liberation na kontur złożony z kwadratów.

```
assets/js/core/   części liczące, bez okien: ramki, zamki, dźwięki, lampa, Paint, księga gości
assets/js/apps/   jeden plik na jedno okno albo program
assets/js/things.js   filmy, zdjęcia, hackathony, wystąpienia i praca w obu językach
assets/js/texts.js    pozostałe słowa w obu językach
data/projects.json    lista projektów, tools/make_page.py wpisuje ją także do index.html
tools/            czcionki, mapa, filmy, zdjęcia i obrazki na tej stronie
```

Odnośnik do repozytorium pojawia się tylko wtedy, gdy repozytorium jest w `data/projects.json`: jeden wpis włącza przycisk we wszystkich oknach.

Pierwszy widok ma około 0,7 MB, programy i filmy wczytują się przy otwarciu. Gdy ktoś prosi w systemie o mniej ruchu, pierwszy widok stoi w miejscu. Programy ruszają się po otwarciu.

## Testy

```bash
npm ci
npm test                      # 30 testów bez przeglądarki
npx playwright install chromium
npm run test:browser          # każde okno na komputerze i na telefonie, w obu językach
npm run serve                 # http://localhost:8770
```

| Co jest sprawdzane | Z czym |
|---|---|
| ramki CAN z bitami wstawionymi i sumą kontrolną | 40 ramek z pakietu Pythona do mojej pracy, dwie sumy kontrolne odczytane z prawdziwego oscyloskopu |
| UART, SPI, CAN i Modbus w zamku | 12 zamków z [bus-lock](https://github.com/hapole0n/bus-lock), potem 2000 losowych |
| polecenia dla lampy | 558 tekstów, zrozumianych albo odrzuconych tak samo jak przez bota w Pythonie |
| dron w hałasie | program słyszy drona samego, na wietrze i obok samochodu, a sam wiatr i samochód nigdy nie włączają alarmu |
| S-box, atak, cztery mikrofony, silnik | FIPS 197, cały klucz, 1 cm, 30 A |
| strona | brak błędów w konsoli, brak uciętych napisów, pierwszy widok poniżej 2 MB i na dziewięciu ekranach |

Czego nie sprawdziłem: Safari i Firefoksa programem, prawdziwego drona przed mikrofonem.

## Co poszło nie tak i co zmieniłem

| Problem | Teraz |
|---|---|
| filmy w 125 kolorach źle się oglądało | filmy są ostre, stary tryb został jako przycisk |
| odczyt ramki CAN kończył się przed bitem wstawionym, który stoi po sumie kontrolnej | znalazł to test, który odwraca każdy bit po kolei |
| pola wyboru w jednym programie wyglądały na puste, bo wartość prawda zapisywała się jako pusty tekst | zobaczyłem to na zrzucie ekranu |
| na tablecie litery były o połowę za małe | rozmiar zależy od rodzaju wskaźnika |
| tekst obok filmu był ucięty na niektórych ekranach | test mierzy go na dziewięciu rozmiarach |

## Licencja

Kod: [MIT](LICENSE). Czcionki: Liberation w zmienionym kształcie, VT323 i Jersey 10, [SIL Open Font License](assets/fonts/OFL.txt). Mapa: Natural Earth, domena publiczna. Filmy i zdjęcia nie są objęte licencją kodu: należą do mnie i moich zespołów, a te z podpisem do European Defense Tech Hub, CASSINI Hackathon Wrocław, Ultrahack i PRIvE, WEiI Politechnika Lubelska. Wszelkie prawa zastrzeżone.

Kontakt: mail@kropyva.com
