# Changelog

## 2.2.3, 2 January 2027

Changed
- The windows of four hackathons say which part was mine. Two jobs have exact months.
- "About me" says that the work in car electronics ran beside the studies.

## 2.2.2, 2 January 2027

Changed
- What was written or drawn in December 2026 has that date in every list, also where the coursework before it is older: Motor lab, Bus Lock, Lamp bot and Swing games on the first view, thirteen projects in the window "Projects". The planned post of DDDS, a 3D model of December, has a row of its own. A test looks after it.
- Tampere: "2nd place, counter-UAS challenge", without a number of teams.
- In the window "Projects" a group that has main projects above it is called "Hardware and robots, others". Before, one name stood on the screen with two numbers.
- The card of the skin lesions says that the network also used the camera.
- ShelfSight was made by two people, and the photo from the stage in Rzeszów names the organiser of the hackathon.
- The picture for links and the three pictures in the README show the corrected page.

Fixed
- DDDS: "Microphones, a direction, a radar". The map in Kraków had simulated nodes and drones.
- The motion detector in the film from Nokia Arena is the work of AeroRozum. The sentence about a missing cable under the film of the robot arms is gone, the glasses were on a cable.
- The label "3D model: planned, not built yet" was cut beside the film of the listening post on many screens, and a little in the window of DDDS. The browser test looks at it wherever the photo is shown.
- The window of the power attack says that the power is simulated.
- Hackology II: the team was larger than two people.
- Simpler sentences in English and Polish, "akumulator" in the drawing of the car, a comma in Polish numbers, 71 tests in the project about a smart home.

## 2.2.1, 2 January 2027

Fixed
- The letters "w" and "j" of the pixel fonts stood one pixel too far to the left, "partswith" looked like one word. Now every letter stands in the middle of its width, the lengths of the lines are the same.
- Chromium on Linux no longer changes the distances between letters when the page is enlarged.

## 2.2.0, 1 January 2027

Added
- The window "Projects" is made for about forty repositories: six main projects as cards with a short film, the others in groups, a search field, a filter by programming language, numbers beside every group.
- Every project has a small picture, cut from the banner of its repository by `tools/make_thumbs.py`. A picture is loaded when its place comes into view, a film when its card has stood there for a moment.
- `npm run speed` measures the first visit of a phone and compares it with an older version.

Changed
- The list for readers without JavaScript has the same order: main projects, then the groups.
- The window of a project shows the small picture at once, the banner covers it when it has arrived.
- The first film is loaded while the start-up text is on the screen and runs about one second sooner on the first visit. All modules of the first view are asked for at once, the plain text page before the desktop appears about 0.3 s later for that.
- On a phone "Projects" is the first icon.

Fixed
- A long text pushed the buttons of a project below the edge of its window. The window is as high as its text now, on a low screen the picture gets smaller.
- The list for readers without JavaScript can be scrolled.

## 2.1.1, 26 December 2026

Changed
- The film with the spectrogram shows only the plot. It runs slower than the original recording, 1.7 times.
- Three pictures of the 3D model of the DDDS listening post have the words "3D model: planned, not built yet" in the picture as well.
- The list of projects says that the 600 traces of the AES attack are simulated.

Fixed
- On phones the yellow hint covered the sentence under the film. The browser test now checks this on nine screens.

## 2.1.0, 26 December 2026

Added
- A film and four pictures of a 3D model of the DDDS listening post, which is planned and not built yet. The film is one of those on the first view. 3D design of the post at EDTH in Warsaw: Kateryna Zinchuk. This model: Blender, December 2026, after the blueprint by Ihor Paukov.
- A window of DDDS with what it does, results, pictures and two films. The link to GitHub appears in it together with the repository.
- "Large" in the photo window. The view of the post in 27 named parts opens large, on a phone it can be moved with a finger.

Changed
- The film with the spectrogram shows the hall in Kraków as well, one line on the screen is blurred.

Fixed
- An error when the size of the page changed while it was still loading, which phones do.
- A button without a target under the films `petryk.avi` and `coil.avi`.

## 2.0.0, 26 December 2026

Added
- First view: a film, a page that types itself, a photo from the same event and a list with its row lit. It looks like the header of my GitHub profile.
- Programs: `bcm stand`, `lock.exe`, `drone ear`, `room.exe`, Paint, guest book.
- Windows: hackathons on a pixel map of Europe, book and talks, a longer page about me with work and studies.
- 33 films with 804 x 546 pixels instead of 8 with 336 x 252, 60 photos and pictures in full colour, credits of the photographers.
- LinkedIn in the contacts, a sitemap, a new picture for links, a page for wrong addresses.
- Tests: frames, locks, orders of the lamp and sounds against known answers, the first view on nine screens, a check for cut text in every window.

Changed
- Films and photos are sharp and in full colour. The mode with 125 colours stays as a button in the player.
- Programs are loaded when they are opened. The first view takes about 0.7 MB.
- Larger buttons on touch screens. Arrow keys walk over the shortcuts, Escape closes a window and gives the focus back.

Fixed
- Four years in car electronics, not three. President of PRIvE since October 2024, member since 2023.
- Links and buttons to a repository appear only when the repository is public.
- Letters were too small on tablets.

## 1.0.0, 26 December 2026

First version: desktop, start menu, robot arm, power attack, drone radar, motor, films and photos.
