<h1 align="center">Driftwood Days</h1>

<p align="center">A slow little island that lives on your screen while you're away.</p>

<p align="center">
  <a href="https://github.com/mario0318/driftwood-days/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/mario0318/driftwood-days?color=1e665d"></a>
  <img alt="Windows 10 and 11, 64-bit" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-1e665d">
  <a href="https://github.com/mario0318/driftwood-days/actions/workflows/checks.yml"><img alt="Checks" src="https://github.com/mario0318/driftwood-days/actions/workflows/checks.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-1e665d"></a>
</p>

<p align="center">
  <a href="https://github.com/mario0318/driftwood-days/releases/latest"><b>Download for Windows</b></a>
  &nbsp;·&nbsp; <a href="#what-goes-on-out-there">What happens</a>
  &nbsp;·&nbsp; <a href="#settings">Settings</a>
  &nbsp;·&nbsp; <a href="#build-it-yourself">Build it</a>
</p>

![A bearded castaway sitting by his camp on a small sandy island, with a palm tree, a hut and a raft](docs/images/island.jpg)

Driftwood Days is a screen saver about a man stuck on a very small island. He fishes, reads, naps, argues with crabs and slowly makes the place his own. It follows your clock, so it's night there when it's night where you are, and it remembers everything between visits.

It isn't in a hurry. Some days all you'll catch is him reading a chapter. Then one evening there's a jet engine on the beach.

## What goes on out there

<table>
  <tr>
    <td width="50%"><img src="docs/images/chess.jpg" alt="The castaway pointing at a chessboard while a shark fin waits in the water"></td>
    <td width="50%"><img src="docs/images/whale.jpg" alt="The castaway in a straw hat watching a whale breach beside his raft"></td>
  </tr>
  <tr>
    <td>Not every opponent plays fair.</td>
    <td>Some neighbors are bigger than others.</td>
  </tr>
  <tr>
    <td><img src="docs/images/night.jpg" alt="The island at night with a full moon and two lanterns lit"></td>
    <td><img src="docs/images/storm.jpg" alt="The castaway sitting in the rain in front of his hut"></td>
  </tr>
  <tr>
    <td>Nights have real moon phases and lanterns.</td>
    <td>Weather rolls in, and he puts up with it.</td>
  </tr>
</table>

There are 109 scenes. Most are short stories with no words in them, and nine are long ones that play out differently every time, like a morning of fishing where the gulls may or may not win.

The big surprises are days apart on purpose, and you won't see the same one again for about a month. Holidays get their own scenes and decorations.

### He's building something

<img src="docs/images/camp.jpg" alt="A close look at the camp, with shells, a treasure sack, a trunk, a lantern and a finished hut" width="640">

Things wash up, he keeps the good ones, and over a few weeks four posts in the sand turn into a hut. Close the screen saver in the middle of a nap and he'll carry on from there next time.

## Install

1. Download the setup file from the [latest release](https://github.com/mario0318/driftwood-days/releases/latest) and run it. It installs for your account only, so it doesn't need admin rights.
2. That's it. Setup picks Driftwood Days as your screen saver and keeps your current wait time, or uses five minutes if you didn't have one.

The setup file isn't signed, so Windows may show a SmartScreen warning the first time. Every release lists a SHA-256 checksum if you want to check your download.

To remove it, use **Installed apps** in Windows Settings. Your previous screen saver comes back if Driftwood Days is still the selected one.

## Settings

Search for "screen saver" in the Start menu, pick Driftwood Days and press **Settings**.

| Setting | What it does |
| --- | --- |
| Event pace | Easy, the default, is a little quicker than Relaxed. Relaxed is the slowest. Lively is about twice as busy as Relaxed and Wild about five times. |
| Play ocean ambience and effects | Turns all sound on or off. |
| Overall volume | Everything at once. |
| Surf and weather | Only the waves, wind and rain. |
| Show episode title | Puts the name of the current scene in the corner. |

Move the mouse or press any key to leave.

## Good to know

With several monitors, the island shows on all of them and the sound comes from the main one.

The program doesn't go online and doesn't collect anything. The island's memory is one small file, `episode-history.json` in `%APPDATA%\driftwood-days`. Delete that file and he starts over on an empty beach.

It's still before 1.0, so if a shadow looks off or something floats that shouldn't, [open an issue](https://github.com/mario0318/driftwood-days/issues/new/choose).

## Build it yourself

You need 64-bit Windows, [Node.js](https://nodejs.org) 22 or newer and [PowerShell 7](https://github.com/PowerShell/PowerShell).

```powershell
git clone https://github.com/mario0318/driftwood-days.git
cd driftwood-days
npm install
npm start
```

`npm start` opens the island in a small window and leaves your saved island alone. `npm test` runs the checks, which takes a few minutes.

`npm run package` builds the screen saver into `build\win-unpacked`. After that, `npm run installer` makes the setup file, and it needs [NSIS](https://nsis.sourceforge.io).

There's more about how the scenes work in [docs/how-it-works.md](docs/how-it-works.md), and [CONTRIBUTING.md](CONTRIBUTING.md) if you'd like to add one.

## Credits

Inspired by the desert island screen savers people left running in the early 90s. The code, art and stories here are made for this project, with no files taken from any of them, and it isn't connected to any other screen saver or its owners. The artwork was painted with an AI image generator and then cut, matched and animated for the island. The sound is generated in code.

Released under the [MIT license](LICENSE).
