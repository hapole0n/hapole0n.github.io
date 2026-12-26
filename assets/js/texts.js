// All words of the page in English and Polish.
export const TEXTS = {
  en: {
    lead: "I build hardware, robots and the software that runs them.", areas: ["hardware and robots", "AI and data", "security"],
    projects: "Projects", hackathons: "Hackathons", photos: "Photos", contact: "Contact", tryDemo: "Break AES", city: "Lublin, Poland", photoStage: "Oleh Kropyva on the stage of HackNation 2026",
    all: "Everything", objects: "objects", openRepo: "Open on GitHub", runDemo: "Try it here", watch: "Watch", start: "Start", video: "Video", demos: "Programs", about: [
      ["Oleh Kropyva, cebularz", "I am a master's student at Lublin University of Technology, field: Engineering Applications of Computer Science in Electrical Engineering. In 2026 I finished the engineer's degree with a laboratory stand of a car body control module on a CAN bus.",
        "From 2022 to 2025 I repaired car electronics in a workshop. Since 2023 I have been the president of PRIvE, a student science club for automotive electronics.",
        "In 2026 I went to nine hackathons, mostly as the team leader: robots, drone detection, satellites, open source intelligence."],
      ["Why cebularz", "Cebularz is a flat bread with onion and poppy seeds from Lublin. It is on the Start button."],
      ["This page", "Plain HTML, CSS and JavaScript without a framework. The icons, the letters and the windows are drawn by scripts in the repository.", "The programs here are small teaching versions. Full projects are in the repositories."]],
    aboutTitle: "About", hackHead: ["Place", "Event", "City", "Date", "What we built"], hackCount: "9 in 2026", hackNote: "Places as announced by the organisers", copy: "Copy", copied: "Address copied", mail: "Mail", site: "Site", language: "Polski", shut: "Shut down", bye: "You can close this tab now.\nClick to start again.",
    colFew: "125 colours", colMany: "16 million colours", play: "play", next: "next", position: "position",
    sorted: "sorted", wrong: "wrong", armAuto: "The arm works alone. Move the mouse over it to take over.", armManual: "Press to close the gripper, let go over the right bin.",
    aesKey: "Secret, 16 letters:", aesStart: "Encrypt", aesNoise: "Noise", aesMask: "Masked implementation", aesFound: "Recovered:", aesTrace: "power during one encryption, 16 S-box look ups", aesAxis: "correlation of 256 guesses for key byte",
    aesTraces: "traces", aesBytes: "bytes found:", aesDone: "The whole key was read from the power consumption.", aesMasked: "With masking the first order attack stays blind.",
    radarNoise: "Timing error", radarSound: "Sound", radarHint: "Drag the drone. Four microphones hear it.", radarSpec: "spectrum, nearest microphone", radarErr: "error",
    motorSpeed: "Speed", motorLoad: "Brake, 12 N m", motorOld: "My controller of 2024", motorHint: "The motor follows a program. Move the slider to take over.", motorNewHint: "Three controllers in cascade, at most 30 A.", motorOldHint: "One controller without limits. Watch the current.",
    motorAskI: "speed controller asks for", motorAsk: "duty of the bridge", motorPeak: "highest current",
    boot: ["cebularz BIOS 2026, Lublin", "", "Memory test ............ 640 KB, enough", "Keyboard ............... found", "Robot arm on COM1 ...... ready", "CAN bus 500000 bps ..... 2 nodes", "Onion and poppy seeds .. fresh", "", "Starting the desktop"],
  },
  pl: {
    lead: "Buduję sprzęt, roboty i oprogramowanie, które nimi steruje.", areas: ["sprzęt i roboty", "AI i dane", "bezpieczeństwo"],
    projects: "Projekty", hackathons: "Hackathony", photos: "Zdjęcia", contact: "Kontakt", tryDemo: "Złam AES", city: "Lublin", photoStage: "Oleh Kropyva na scenie HackNation 2026",
    all: "Wszystko", objects: "obiektów", openRepo: "Otwórz na GitHubie", runDemo: "Wypróbuj tutaj", watch: "Obejrzyj", start: "Start", video: "Wideo", demos: "Programy", about: [
      ["Oleh Kropyva, cebularz", "Studiuję na studiach magisterskich na Politechnice Lubelskiej, kierunek: Inżynierskie Zastosowania Informatyki w Elektrotechnice. W 2026 roku obroniłem pracę inżynierską: stanowisko laboratoryjne ze sterownikiem nadwozia samochodu na magistrali CAN.",
        "W latach 2022-2025 naprawiałem elektronikę samochodową w warsztacie. Od 2023 roku jestem prezesem koła naukowego PRIvE, które zajmuje się elektroniką samochodową.",
        "W 2026 roku byłem na dziewięciu hackathonach, najczęściej jako lider zespołu: roboty, wykrywanie dronów, satelity, biały wywiad."],
      ["Dlaczego cebularz", "Cebularz to placek z cebulą i makiem z Lublina. Jest na przycisku Start."],
      ["Ta strona", "Zwykły HTML, CSS i JavaScript, bez frameworka. Ikony, litery i okna rysują skrypty z repozytorium.", "Programy na stronie to małe wersje do nauki. Pełne projekty są w repozytoriach."]],
    aboutTitle: "O mnie", hackHead: ["Miejsce", "Wydarzenie", "Miasto", "Data", "Co zbudowaliśmy"], hackCount: "9 w 2026 roku", hackNote: "Miejsca podane przez organizatorów", copy: "Kopiuj", copied: "Adres skopiowany", mail: "Poczta", site: "Strona", language: "English", shut: "Zamknij system", bye: "Możesz zamknąć tę kartę.\nKliknij, żeby zacząć od nowa.",
    colFew: "125 kolorów", colMany: "16 milionów kolorów", play: "odtwórz", next: "następny", position: "pozycja",
    sorted: "posortowane", wrong: "błędy", armAuto: "Ramię pracuje samo. Najedź myszką, żeby przejąć stery.", armManual: "Naciśnij, żeby zamknąć chwytak. Puść nad właściwym koszem.",
    aesKey: "Sekret, 16 znaków:", aesStart: "Szyfruj", aesNoise: "Szum", aesMask: "Implementacja maskowana", aesFound: "Odzyskane:", aesTrace: "pobór mocy podczas szyfrowania, 16 odczytów S-box", aesAxis: "korelacja 256 hipotez dla bajtu klucza",
    aesTraces: "przebiegi", aesBytes: "znalezione bajty:", aesDone: "Cały klucz odczytany z poboru mocy.", aesMasked: "Przy maskowaniu atak pierwszego rzędu nic nie widzi.",
    radarNoise: "Błąd czasu", radarSound: "Dźwięk", radarHint: "Przeciągnij drona. Słyszą go cztery mikrofony.", radarSpec: "widmo, najbliższy mikrofon", radarErr: "błąd",
    motorSpeed: "Prędkość", motorLoad: "Hamulec, 12 N m", motorOld: "Mój regulator z 2024", motorHint: "Silnik wykonuje program. Przesuń suwak, żeby przejąć stery.", motorNewHint: "Trzy regulatory w kaskadzie, najwyżej 30 A.", motorOldHint: "Jeden regulator bez ograniczeń. Patrz na prąd.",
    motorAskI: "regulator prędkości żąda", motorAsk: "wypełnienie mostka", motorPeak: "największy prąd",
    boot: ["cebularz BIOS 2026, Lublin", "", "Test pamięci ........... 640 KB, wystarczy", "Klawiatura ............. jest", "Ramię robota na COM1 ... gotowe", "Magistrala CAN 500000 .. 2 węzły", "Cebula i mak ........... świeże", "", "Uruchamiam pulpit"],
  },
};

export const THEMES = [
  { id: "robots", en: "Hardware, robots", pl: "Sprzęt, roboty" }, { id: "data", en: "AI and data", pl: "AI i dane" }, { id: "security", en: "Security", pl: "Bezpieczeństwo" },
  { id: "product", en: "Own products", pl: "Własne produkty" }, { id: "study", en: "Coursework", pl: "Prace ze studiów" },
];

export const CLIPS = [
  { id: "spectacles", file: "glasses.avi", en: "TrashDrop, the view from inside the Snap Spectacles: a pinch closes the gripper.", pl: "TrashDrop, widok z okularów Snap Spectacles: ściśnięcie palców zamyka chwytak." },
  { id: "arm", file: "trashdrop.avi", en: "TrashDrop, September 2026: a hand in the air moves two robot arms.", pl: "TrashDrop, wrzesień 2026: ręka w powietrzu porusza dwoma ramionami robota." },
  { id: "bcm", file: "bcm_stand.avi", en: "My engineer's thesis: car lamps, switches and a CAN bus. The part on the floor is 3 in the morning.", pl: "Moja praca inżynierska: lampy samochodu, przełączniki i magistrala CAN. Ujęcie na podłodze to trzecia w nocy." },
  { id: "radar", file: "ddds_radar.avi", en: "DDDS in Rzeszów, March 2026: a phone plays the sound of a drone and the radar raises an alarm.", pl: "DDDS w Rzeszowie, marzec 2026: telefon odtwarza dźwięk drona i radar podnosi alarm." },
  { id: "arena", file: "nokia_arena.avi", en: "A small drone in Nokia Arena, Tampere, found by the motion detector of the joint team.", pl: "Mały dron w Nokia Arena w Tampere, znaleziony przez detektor ruchu połączonego zespołu." },
  { id: "hacknation", file: "hacknation.avi", en: "HackNation in Bydgoszcz, November 2026.", pl: "HackNation w Bydgoszczy, listopad 2026." },
  { id: "night", file: "night_shift.avi", en: "The second night of a hackathon looks like this.", pl: "Tak wygląda druga noc hackathonu." },
  { id: "humanoid", file: "neighbour.avi", en: "A walking neighbour from another team at Alien Bazaar.", pl: "Chodzący sąsiad z innego zespołu na Alien Bazaar." },
];

export const PHOTOS = [
  ["stage", "On the stage of HackNation, Bydgoszcz, November 2026.", "Na scenie HackNation w Bydgoszczy, listopad 2026."],
  ["trashdrop-team", "The TrashDrop team and the reBot arm, Alien Bazaar, Warsaw.", "Zespół TrashDrop i ramię reBot, Alien Bazaar w Warszawie."],
  ["rebot", "The reBot B601 arm that we drove from the glasses.", "Ramię reBot B601, którym sterowaliśmy z okularów."],
  ["workbench", "Our table at Alien Bazaar: one big arm, two small ones.", "Nasz stół na Alien Bazaar: jedno duże ramię i dwa małe."],
  ["bcm-can", "Engineer's thesis: the BCM stand and the oscilloscope on the CAN bus.", "Praca inżynierska: stanowisko BCM i oscyloskop na magistrali CAN."],
  ["bcm-panel", "The front panel with descriptions, twelve lamps and eight switches.", "Panel czołowy z opisami, dwanaście lamp i osiem przełączników."],
  ["bcm-lamps", "First lamps switched on over the bus.", "Pierwsze lampy włączone przez magistralę."],
  ["bcm-scope", "The control module on the desk, before there was a panel.", "Sterownik na biurku, zanim powstał panel."],
  ["bcm-first", "The first evening with the parts, 30 October 2025.", "Pierwszy wieczór z częściami, 30 października 2025."],
  ["ddds-radar", "The DDDS radar screen at EUDIS in Kraków, March 2026.", "Ekran radaru DDDS na EUDIS w Krakowie, marzec 2026."],
  ["krakow", "EUDIS Defence Hackathon, Kraków.", "EUDIS Defence Hackathon, Kraków."],
  ["tampere-team", "DDDS and AeroRozum together, second place in Tampere, June 2026.", "DDDS i AeroRozum razem, drugie miejsce w Tampere, czerwiec 2026."],
  ["nokia-arena", "Nokia Arena, the drones flew here.", "Nokia Arena, tutaj latały drony."],
  ["drone", "One of the drones we were looking for.", "Jeden z dronów, których szukaliśmy."],
  ["launchpads", "Two LaunchPad boards talk over a serial bus, bus lock laboratory.", "Dwie płytki LaunchPad rozmawiają po magistrali szeregowej, laboratorium z zamkiem."],
  ["tesla-coil", "The mini Tesla coil from 2025 lights a tube without wires.", "Mała cewka Tesli z 2025 roku zapala świetlówkę bez przewodów."],
  ["motor-team", "The team with the motor built from bolts and wire, May 2025.", "Zespół z silnikiem zrobionym ze śrub i drutu, maj 2025."],
  ["humanoid", "Handshake with a robot at Alien Bazaar.", "Uścisk dłoni z robotem na Alien Bazaar."],
].map(([id, en, pl]) => ({ id, en, pl }));

export const HACKATHONS = [
  { place: "2", event: "Detect and Defend", city: "Rzeszów", date: "03.2026", en: "DDDS, acoustic drone radar", pl: "DDDS, akustyczny radar dronów", open: "project:ddds" },
  { place: "", event: "EUDIS Defence Hackathon", city: "Kraków", date: "03.2026", en: "DDDS, order of targets", pl: "DDDS, kolejność celów", open: "project:ddds" },
  { place: "5", event: "CASSINI, Space for Water", city: "Wrocław", date: "04.2026", en: "Flood map for a water company", pl: "Mapa powodzi dla wodociągów", open: "project:flood-copilot" },
  { place: "", event: "Hackology", city: "Lublin", date: "05.2026", en: "", pl: "" },
  { place: "2", event: "Drone Innovation Hackathon 2", city: "Tampere", date: "06.2026", en: "AeroRozum Detect, with another team", pl: "AeroRozum Detect, z innym zespołem", open: "project:ddds" },
  { place: "", event: "European Defense Tech Hackathon", city: ["Warsaw", "Warszawa"], date: "06.2026", en: "DDDS", pl: "DDDS", open: "project:ddds" },
  { place: "4", event: "Alien Bazaar", city: ["Warsaw", "Warszawa"], date: "09.2026", en: "TrashDrop, sorting robot", pl: "TrashDrop, robot sortujący", open: "project:trashdrop" },
  { place: "", event: "HackNation", city: "Bydgoszcz", date: "11.2026", en: "KROPKA, crypto addresses", pl: "KROPKA, adresy kryptowalut", open: "project:kropka" },
  { place: "", event: "HoHoHack", city: "", date: "12.2026", en: "", pl: "" },
];

export const CONTACTS = [
  { key: "mail", icon: "mail", text: "mail@kropyva.com", url: "mailto:mail@kropyva.com", copy: "mail@kropyva.com" },
  { name: "GitHub", icon: "folder", text: "github.com/hapole0n", url: "https://github.com/hapole0n" },
  { key: "site", icon: "globe", text: "kropyva.com", url: "https://kropyva.com" },
];
