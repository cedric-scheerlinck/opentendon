# Guide for AI agents

A fork of [OpenStretch](https://github.com/cedric-scheerlinck/openstretch) for tendons. Keep files, names and data in its shape, so the two could become one app.

A static web app: no server, no build step, no dependencies. Keep it that way, and keep it small.

- `app/`: the app itself. `ending/`: the treat after the last hold. `images/`: the icons and the QR code. `font/`: the font. `tools/`: checks to run by hand, not part of the page.
- `index.html`, `sw.js` and `manifest.webmanifest` stay in the top folder: `sw.js` can only keep files beside or below it for offline, and home screens and saved copies count on these addresses.

| To change                                               | Edit                                                                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Exercises: which, order, wording, areas, poses          | `app/exercises.js`                                                                                        |
| Holds, rests and the time to get into place             | `DOSE` and `MOVE` in `app/app.js`                                                                         |
| Drawing colors, body and clothes                        | `LOOK` at the top of `app/figure.js`, and the shapes in `NET` below                                       |
| Page colors, type, layout                               | `app/style.css` (colors at the top)                                                                       |
| How a routine is picked, and the body parts             | `app/mix.js`, and `BODY` in `app/app.js`                                                                  |
| Get the app and the GitHub link on the start card       | `Get the app` in `app/app.js`, and `#how` in `index.html`                                                 |
| The QR code on the start card                           | `images/qr.svg`, made for the live address: make a new one if the app moves                               |
| Times on the start card                                 | `TIMES` in `app/app.js`                                                                                   |
| End-of-hold chimes                                      | `CHIMES` in `app/chimes.js`                                                                               |
| Timer, swipes, keys, chime menu                         | `app/app.js`                                                                                              |
| The endings: which for how many minutes, length, words  | `ENDINGS` in `ending/ending.js`                                                                           |
| What he does in an ending                               | `SCRIPTS` in `ending/moves.js`, then run `node tools/hands.js`, which writes `ending/holds.js`            |
| The streak: its rule, colors and star on the start card | `app/streak.js`                                                                                           |
| The stars it adds at the end of an ending               | `ending/stars.js`                                                                                         |
| Fireworks, sky and disco lights                         | `SHOWS` in `ending/sky.js`. They are timed to the music                                                   |
| Music and firework sounds                               | `ending/tune.js`                                                                                          |
| The visit count: what it sends, and when                | the end of `app/app.js`. An empty `COUNTER` turns it off                                                  |
| Name                                                    | the first lines of `index.html`, `manifest.webmanifest`, `README.md`                                      |
| Icon                                                    | `images/icon.png` and `images/icon-android.png` (smaller figure, as Android crops to a circle), 512 x 512 |

- An exercise has an `area` (one or two of those in `BODY` in `app/app.js`), a `tendon` and what it `needs`. Exercises with the same `tendon` rest together and share a routine only when nothing else fits, so name it the same way each time.
- The floor exercises come first, then the standing ones, so people get up only once.
- The app shows no safety text or sources: the holds and their sources are in `README.md` and `SOURCES.md`.
- Never raise the effort, the holds or the days without a source in `SOURCES.md`. Loads can hurt people, so say what is tested and what is a guess.
- A hard exercise has an `easier` version, and a routine mixes hard and mild ones. `gym` ones, named by their station, are only picked when Gym is chosen on the start card. The few home ones with `gymToo` take turns with them there, though most of a routine stays on gym equipment. No other home ones are picked.
- In timed routines with more than 15 tendons to pick from, no tendon comes twice in a routine or two days running: a long routine ends early instead, and the start card shows the real minutes. All lists every matching exercise in order, including repeats of a tendon.
- Don't count repetitions for people. It is always the same four holds.
- After changing a pose, look at the start, the middle, the full hold and the other side. Limbs should not jump or pass through each other, and hands should stay within arm's reach.
- A hand or forearm that would sink into the body is moved out to its surface, and the fingers bend until they touch (`keepOn` in `figure.js`). Place hands close to where they belong; it does the last bit.
- The scripts share one scope, so two files can't use the same top-level name.
- The figure is drawn by the graphics chip (`NET` and `PAINT` in `figure.js`): a net of points round every bone, fitted to the body's soft shapes for each picture. More points or shapes cost time on a phone. Three quick taps on the section's name, or the d key, show the real size and speed.
- To check a change, run `python3 -m http.server` here and open http://localhost:8000 at phone size and computer size. Each exercise must fit its screen without scrolling. `#heel-raise` at the end of the address opens that exercise.
- **With every release, raise each `v=` in `index.html` by one.** Browsers keep files for a while, and a new page with an old script breaks.
- If you add a file the page needs, list it in `sw.js` too, or it won't work offline.
- The streak counts the days trained and survives one missed day, not two in a row. OpenStretch's is daily. `lasts` in `app/streak.js` is the only difference in the rule.
- `leftOff` in `app/app.js` brings people back to the same second when the phone has dropped the page. A new thing that a routine keeps track of belongs in it, too.
- The endings are fetched as the last exercise begins. `spent` in `app.js` counts the seconds the timer ran, and `least` in `ENDINGS` says from how many minutes each ending plays. `node tools/check.js twenty` lists the worst moments of a dance: hands inside the body, feet that slide, joints that bend too far.
- Nothing in an ending may flash: large parts of the screen change brightness less than 3 times a second.
- To look at an ending without a whole routine, put `?ending=30` (or 5, 10, 15, 20) at the end of the address and tap. Nothing in the app shows this.
