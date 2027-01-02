**English** | [Polski](README.pl.md)

[![The page in 25 seconds: films, a car on a CAN bus, a program that hears a drone, a map of hackathons and Paint](docs/assets/tour.webp)](https://hapole0n.github.io)

[![CI](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-000080)](LICENSE)

**[hapole0n.github.io](https://hapole0n.github.io)** is my page: a desktop from 1995 with 34 films, 64 photos and pictures, nine hackathons on a map and ten programs. The programs compute what they show, in the browser, in English and in Polish. It works on a phone too.

## Programs

| Program | What it does |
|---|---|
| `bcm stand` | the panel of my engineering thesis: turn the lamps on, break a circuit and look for the change on two CAN buses and on an oscilloscope |
| `lock.exe` | four locks, UART, SPI, CAN and Modbus. Read the bits from the wave, type the byte. New codes every time |
| `drone ear` | a spectrogram and a comb of harmonics that finds a drone, in computed sounds or with your microphone |
| `room.exe` | write to a lamp: `party for 4 seconds`, `#ffb347`, `sunset in 10 seconds`, also in Polish |
| `Paint` | 28 colours and a capybara to colour |
| `power attack` | encrypts a secret you type in and reads the key back from the simulated power consumption |
| `arm.exe` | a robot arm with inverse kinematics that sorts trash, alone or with your mouse |
| `drone radar` | finds a drone from the differences of arrival times at four microphones |
| `motor.exe` | a DC motor with three controllers in cascade, or with the one from my report of 2024 |
| Guest book | an entry becomes a public issue of this repository, at once and with the name of the account. On the page it appears after I have read it |

![A lamp from the car electronics stand is broken, the second byte of a frame names it](docs/assets/bcm.webp)

## Projects

![The window with the projects: six cards on top, groups with numbers on the left, a search field and a list of languages above](docs/assets/projects.webp)

The window [Projects](https://hapole0n.github.io/#projects) has all public repositories. The six main ones come first, as cards with a short film. The others stand in groups, one row each. The search looks through names, topics, languages and descriptions in English and in Polish and does not need accents, a list box filters by programming language, and the numbers beside the groups follow both. The keyboard is enough: type, press Enter, or walk with the arrows.

It is made for about forty projects, a test opens it with that many. Every project has a small picture of 2 to 17 KB from the banner of its repository. It is loaded when its place comes into view: of forty pictures 8 to 10 are fetched at first, on a phone and on a desktop.

## What is true and what is a model

- `bcm stand`: identifiers, lengths and contents of the frames were read from photos of the real stand. The buttons, the timing and the bits for broken lamps in `1020C040` are invented for this page. The program of the stand is not public.
- `drone ear` is a teaching demo, not the code of DDDS. Sounds, distance and loudness are a simple model. The sound of the microphone stays in the browser.
- The listening post of DDDS, in `3d_model.avi` and on four pictures, is a 3D model: planned, not built yet. 3D design of the post at EDTH in Warsaw: Kateryna Zinchuk. This model: Blender, December 2026, after the blueprint by Ihor Paukov.
- `lock.exe` has random codes, never those of the exercise at the university.
- The power attack works on simulated traces.

## How it is made

Plain HTML, CSS and JavaScript modules without a framework and without a build step. One pixel of the desktop is always a whole number of pixels on the screen, so letters and icons stay sharp. A browser cannot switch off the smoothing of fonts, therefore [tools/make_fonts.py](tools/make_fonts.py) turns every glyph of Liberation into an outline made of squares.

```
assets/js/core/   the computing parts without a window: frames, locks, sounds, lamp, Paint, guest book
assets/js/apps/   one file for one window or program
assets/js/things.js   films, photos, hackathons, talks and work in both languages
assets/js/texts.js    all other words in both languages
data/projects.json    list of projects, tools/make_page.py writes it into index.html as well
assets/projects/  their small pictures and films, tools/make_thumbs.py cuts them from the banners
tools/            fonts, map, films, photos and the pictures on this page
```

A repository is linked only when it is in `data/projects.json`: one line there puts it into its group and switches on the button in every window.

The first view is about 0.7 MB on a desktop and 0.6 MB on a phone, programs and films are loaded when they are opened. For somebody who has asked the system for less movement the first view stands still. Programs move after they are opened.

## Tests

```bash
npm ci
npm test                      # 37 tests without a browser
npx playwright install chromium
npm run test:browser          # every window on a desktop and on a phone, in both languages
npm run speed                 # the first visit of a phone, in milliseconds and KB
npm run serve                 # http://localhost:8770
```

| What is checked | Against what |
|---|---|
| CAN frames with stuffed bits and checksum | 40 frames made by the Python package of my thesis, two checksums read from a real oscilloscope |
| UART, SPI, CAN and Modbus of the lock | 12 locks of [bus-lock](https://github.com/hapole0n/bus-lock), then 2,000 random ones |
| orders to the lamp | 558 texts, understood or refused in the same way as by the Python bot |
| the drone in the noise | a drone alone, in wind and next to a car is heard, wind and a car alone never raise the alarm |
| S-box, power attack, four microphones, motor | FIPS 197, the whole key, 1 cm, 30 A |
| the window with the projects | a list of forty: the main ones first, no cut text, a picture is fetched only when its place comes into view. Every project is found by its name and by each of its topics |
| the page | no error in the console, no cut text, first film within the first view of 2 MB, the first view on nine screens |

What is not tested: Safari and Firefox by a program, a real drone in front of the microphone.

## First view on a phone

`npm run speed` opens two versions in turn in Chromium, as a phone with 390 x 780 pixels, a processor four times slower, 1.6 Mbit/s and 150 ms to the server. The middle of seven visits on 1 January 2027:

| | 2.1.1 | 2.2.0 |
|---|---|---|
| first visit with the start-up text: the film runs after | 4.6 s | 3.6 s |
| without the start-up text: the film runs after | 2.9 s | 2.7 s |
| without the start-up text: the desktop is there after | 1.7 s | 1.7 s |
| without the start-up text: something is visible after | 1.1 s | 1.3 s |
| size of the first view | 582 KB | 592 KB |

The first film is loaded behind the start-up text now. All modules are asked for at once and share the line with the style sheet, so the plain text page that is there before the desktop comes a little later than in 2.1.1. These are numbers of one computer, a real phone was not measured.

## What went wrong and what I changed

| Problem | Now |
|---|---|
| films with 125 colours were hard to look at | sharp films, the old mode is a button |
| a reader of CAN frames stopped before a stuffed bit that follows the checksum | found by a test that flips every single bit |
| checkboxes in one program looked empty, because a true value was written as empty text | found on a screenshot |
| on a tablet the letters were half as large as planned | the size depends on the kind of pointer |
| the text beside the film was cut on some screens | a test measures it on nine sizes |
| an error in the console when a phone changed the size of the page while it was still loading | the page waits until it is ready, a test sends the list of projects late and turns the phone |
| the first film waited until the start-up text was over | it is loaded behind the text and runs one second sooner |
| under two films there was a button that led nowhere | it is hidden, a test looks at every film |

## Licence

Code: [MIT](LICENSE). Fonts: Liberation, reshaped, VT323 and Jersey 10, [SIL Open Font License](assets/fonts/OFL.txt). Map: Natural Earth, public domain. The small pictures in `assets/projects/` are cut from the banners of the repositories. Two of them show things of others under their own licences: skin lesions from the ISIC Archive (ISIC_5311130 and ISIC_3161093, Imperial College London, CC-BY, ISIC_0022214, CC-0, cropped, with an outline and a texture map) and river lines of OpenStreetMap contributors (ODbL). Films, photos and the pictures of the 3D model are not under the licence of the code: they belong to me and my teams, those with a credit line to European Defense Tech Hub, CASSINI Hackathon Wrocław, Ultrahack and PRIvE, WEiI Politechnika Lubelska. All rights reserved.

Contact: mail@kropyva.com
