[English](README.md) | **Polski**

[![Strona w 25 sekund: filmy, samochód na magistrali CAN, program, który słyszy drona, mapa hackathonów i Paint](docs/assets/tour.webp)](https://hapole0n.github.io)

[![CI](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml)
[![Licencja: MIT](https://img.shields.io/badge/licencja-MIT-000080)](LICENSE)

**[hapole0n.github.io](https://hapole0n.github.io)** to moja strona: pulpit z 1995 roku, na nim 34 filmy, 64 zdjęcia i obrazki, dziewięć hackathonów na mapie i dziesięć programów. Programy liczą to, co pokazują, w przeglądarce, po polsku i po angielsku. Strona działa też na telefonie.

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

## Projekty

![Okno z projektami: na górze sześć kart, po lewej grupy z liczbami, wyżej pole wyszukiwania i lista języków](docs/assets/projects.webp)

W oknie [Projekty](https://hapole0n.github.io/#projects) są wszystkie publiczne repozytoria. Sześć głównych stoi na początku, na kartach z krótkim filmem. Pozostałe są podzielone na grupy, każde w jednym wierszu. Wyszukiwarka przegląda nazwy, tematy, języki i opisy po polsku i po angielsku, nawet jeśli ktoś pisze bez polskich znaków. Z listy można wybrać język programowania, a liczby obok grup zmieniają się razem z wyszukiwaniem i filtrem. Wystarczy klawiatura: wpisz słowo i naciśnij Enter albo przejdź do projektu strzałkami.

Okno jest przygotowane na około czterdzieści projektów i test otwiera je z taką listą. Każdy projekt ma mały obrazek z banera swojego repozytorium, od 2 do 17 KB. Wczytuje się on dopiero wtedy, gdy jego miejsce pojawia się na ekranie: z czterdziestu obrazków telefon i komputer pobierają na początku od 8 do 10.

## Co jest prawdziwe, a co jest modelem

- `bcm stand`: identyfikatory, długości i zawartość ramek są odczytane ze zdjęć prawdziwego stanowiska. Przyciski, odstępy czasu i bity uszkodzonych lamp w `1020C040` są wymyślone na potrzeby strony. Program stanowiska nie jest publiczny.
- `drone ear` to demo do nauki, nie kod DDDS. Dźwięki, odległość i głośność to prosty model. Dźwięk z mikrofonu zostaje w przeglądarce.
- Punkt nasłuchowy DDDS, w `3d_model.avi` i na czterech obrazkach, to model 3D: w planach, jeszcze nie zbudowany. Projekt 3D punktu nasłuchowego na EDTH w Warszawie: Kateryna Zinchuk. Ten model: Blender, grudzień 2026, na podstawie rysunku technicznego, który wykonał Ihor Paukov.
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
assets/projects/  ich małe obrazki i filmy, tools/make_thumbs.py wycina je z banerów
tools/            czcionki, mapa, filmy, zdjęcia i obrazki na tej stronie
```

Odnośnik do repozytorium pojawia się tylko wtedy, gdy repozytorium jest w `data/projects.json`: jeden wpis umieszcza je w grupie i włącza przycisk we wszystkich oknach.

Pierwszy widok ma około 0,7 MB na komputerze i 0,6 MB na telefonie, programy i filmy wczytują się przy otwarciu. Gdy ktoś prosi w systemie o mniej ruchu, pierwszy widok stoi w miejscu. Programy ruszają się po otwarciu.

## Testy

```bash
npm ci
npm test                      # 37 testów bez przeglądarki
npx playwright install chromium
npm run test:browser          # każde okno na komputerze i na telefonie, w obu językach
npm run speed                 # pierwsza wizyta z telefonu, w milisekundach i KB
npm run serve                 # http://localhost:8770
```

| Co jest sprawdzane | Z czym |
|---|---|
| ramki CAN z bitami wstawionymi i sumą kontrolną | 40 ramek z pakietu Pythona do mojej pracy, dwie sumy kontrolne odczytane z prawdziwego oscyloskopu |
| UART, SPI, CAN i Modbus w zamku | 12 zamków z [bus-lock](https://github.com/hapole0n/bus-lock), potem 2000 losowych |
| polecenia dla lampy | 558 tekstów, zrozumianych albo odrzuconych tak samo jak przez bota w Pythonie |
| dron w hałasie | program słyszy drona samego, na wietrze i obok samochodu, a sam wiatr i samochód nigdy nie włączają alarmu |
| S-box, atak, cztery mikrofony, silnik | FIPS 197, cały klucz, 1 cm, 30 A |
| okno z projektami | lista czterdziestu: główne na początku, brak uciętych napisów, obrazek wczytuje się dopiero, gdy jego miejsce jest na ekranie. Każdy projekt da się znaleźć po nazwie i po każdym z jego tematów |
| strona | brak błędów w konsoli, brak uciętych napisów, pierwszy widok poniżej 2 MB i na dziewięciu ekranach |

Czego nie sprawdziłem: Safari i Firefoksa programem, prawdziwego drona przed mikrofonem.

## Pierwszy widok na telefonie

`npm run speed` otwiera na zmianę dwie wersje strony w Chromium. Udaje przy tym telefon z ekranem 390 x 780 pikseli, cztery razy wolniejszym procesorem, łączem 1,6 Mbit/s i opóźnieniem 150 ms. Środkowa wartość z siedmiu wizyt, 1 stycznia 2027:

| | 2.1.1 | 2.2.0 |
|---|---|---|
| pierwsza wizyta z tekstem startowym: film rusza po | 4,6 s | 3,6 s |
| bez tekstu startowego: film rusza po | 2,9 s | 2,7 s |
| bez tekstu startowego: pulpit jest gotowy po | 1,7 s | 1,7 s |
| bez tekstu startowego: coś widać po | 1,1 s | 1,3 s |
| rozmiar pierwszego widoku | 582 KB | 592 KB |

Pierwszy film wczytuje się teraz już podczas wyświetlania tekstu startowego. Przeglądarka prosi od razu o wszystkie moduły, które dzielą łącze z arkuszem stylów, dlatego strona z samym tekstem, którą widać przed pulpitem, pojawia się trochę później niż w 2.1.1. To liczby z jednego komputera, pomiaru na prawdziwym telefonie nie było.

## Co poszło nie tak i co zmieniłem

| Problem | Teraz |
|---|---|
| filmy w 125 kolorach źle się oglądało | filmy są ostre, stary tryb został jako przycisk |
| odczyt ramki CAN kończył się przed bitem wstawionym, który stoi po sumie kontrolnej | znalazł to test, który odwraca każdy bit po kolei |
| pola wyboru w jednym programie wyglądały na puste, bo wartość prawda zapisywała się jako pusty tekst | zobaczyłem to na zrzucie ekranu |
| na tablecie litery były o połowę za małe | rozmiar zależy od rodzaju wskaźnika |
| tekst obok filmu był ucięty na niektórych ekranach | test mierzy go na dziewięciu rozmiarach |
| w konsoli był błąd, gdy telefon zmienił rozmiar strony w trakcie wczytywania | strona czeka, aż będzie gotowa, test wysyła listę projektów z opóźnieniem i obraca telefon |
| pierwszy film czekał, aż skończy się tekst startowy | wczytuje się w tym samym czasie i rusza o sekundę wcześniej |
| pod dwoma filmami był przycisk, który donikąd nie prowadził | jest ukryty, test sprawdza każdy film |

## Licencja

Kod: [MIT](LICENSE). Czcionki: Liberation w zmienionym kształcie, VT323 i Jersey 10, [SIL Open Font License](assets/fonts/OFL.txt). Mapa: Natural Earth, domena publiczna. Małe obrazki w `assets/projects/` są wycięte z banerów repozytoriów. Na dwóch są cudze materiały na własnych licencjach: zmiany skórne z ISIC Archive (ISIC_5311130 i ISIC_3161093, Imperial College London, CC-BY, ISIC_0022214, CC-0, przycięte, z obrysem i mapą tekstury) oraz linie rzek autorów OpenStreetMap (ODbL). Filmy, zdjęcia i obrazki modelu 3D nie są objęte licencją kodu: należą do mnie i moich zespołów, a te z podpisem do European Defense Tech Hub, CASSINI Hackathon Wrocław, Ultrahack i PRIvE, WEiI Politechnika Lubelska. Wszelkie prawa zastrzeżone.

Kontakt: mail@kropyva.com
