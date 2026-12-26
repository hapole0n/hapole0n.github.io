# hapole0n.github.io

[![CI](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/hapole0n/hapole0n.github.io/actions/workflows/ci.yml)

My page: **[hapole0n.github.io](https://hapole0n.github.io)**

[![A desktop from 1995 with three windows: about me, a motor and an attack on AES](assets/preview.png)](https://hapole0n.github.io)

A desktop from 1995 with my projects, hackathons, films and photos, in English and Polish. The programs on it do real computation in the browser:

| Program | What it does |
|---|---|
| `power attack.exe` | encrypts with a secret you type in and reads the key back from the simulated power consumption |
| `motor.exe` | a DC motor with three controllers in cascade, or with the one from my report of 2024 |
| `drone radar.exe` | finds a drone from the differences of arrival times at four microphones |
| `arm.exe` | a robot arm with inverse kinematics that sorts trash, alone or with your mouse |
| `Video` | films from hackathons, in 125 colours or in full colour |

## How it is made

Plain HTML, CSS and JavaScript modules without a framework and without a build step. One pixel of the desktop is always a whole number of pixels on the screen, so letters and icons stay sharp. A browser cannot switch off the smoothing of fonts, therefore [tools/make_fonts.py](tools/make_fonts.py) turns every glyph of Liberation into an outline made of squares. The icons are drawn by the same scripts as the banners of my repositories.

The list of projects is in [data/projects.json](data/projects.json). [tools/make_page.py](tools/make_page.py) writes it into `index.html` as a plain list as well, for readers without JavaScript.

## Run and test

```bash
npm run serve          # http://localhost:8770
npm test               # S-box, attack, microphones, motor, texts, files
npm install && npx playwright install chromium
npm run test:browser   # opens every window on a desktop and on a phone, in both languages
```

## Licence

Code: [MIT](LICENSE). Fonts: Liberation, reshaped, [SIL Open Font License](assets/fonts/OFL.txt). Films and photos: mine and my teams', all rights reserved.
