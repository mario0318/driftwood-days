# How it works

Driftwood Days is an Electron app that Windows runs as a screen saver. Everything is drawn on one canvas, on a stage of 960 by 540 units that is scaled to the screen.

## How Windows starts it

| Argument | What happens |
| --- | --- |
| `/s` | Full screen on every monitor. This is the only mode that saves the island. |
| `/c` | The settings window. |
| `/p <window>` | The small preview inside Screen Saver Settings. |
| `/p` | A preview in its own window, used by `npm start`. |

## Where things are

| File in `app` | What it holds |
| --- | --- |
| `saver.js` | Windows, settings, and checking and saving the island's memory |
| `shore.js` | The main loop, which moves him around and draws each frame |
| `episodes.js` | The list of scenes, the holiday dates, and the director that picks what's next |
| `interactions.js`, `story-beats.js`, `stories.js` | The short scenes |
| `scene-polish.js` | Extra business that gives the short scenes room to breathe |
| `pastimes.js` | The long scenes, and what the island remembers |
| `camp.js`, `quiet-time.js` | His collection, the hut, and what he does between stories |
| `thoughts.js` | Thought bubbles, and what he sees in his dreams |
| `sea-chest.js` | The chest that washes in, and the ways it leaves |
| `costumes.js`, `wardrobe.js` | Costumes and how clothes are recolored |
| `castaway-controller.js`, `locomotion.js`, `acting.js` | Walking, poses, and how he holds things |
| `shadows.js` | A shadow for everything that stands on the sand |
| `lighting.js`, `environment.js`, `water.js`, `far-storm.js` | Sun, moon, stars, weather, sea and the storm on the horizon |
| `soundscape.js` | All the sound, made as it plays |

## The director

`makeDirector` in `episodes.js` picks the next scene from the real clock and from when each scene was last shown. At the Relaxed pace, events are at least 9 to 20 minutes apart, a short story waits 18 hours before it comes back, and a big surprise waits a week. Easy, the default, cuts those waits by about a quarter, Lively halves them and Wild takes them down to a fifth.

`test/check-director-variety.cjs` plays weeks of simulated use against these rules.
