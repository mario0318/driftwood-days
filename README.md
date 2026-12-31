<h1 align="center">Driftwood Days™</h1>

<p align="center">A slow little island that lives on your screen while you're away.</p>

<p align="center">
  <a href="https://github.com/mario0318/driftwood-days/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/mario0318/driftwood-days?color=1e665d"></a>
  <img alt="Windows, Linux and Mac" src="https://img.shields.io/badge/Windows%20%7C%20Linux%20%7C%20Mac-1e665d">
  <a href="https://github.com/mario0318/driftwood-days/actions/workflows/checks.yml"><img alt="Checks" src="https://github.com/mario0318/driftwood-days/actions/workflows/checks.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="PolyForm Noncommercial license" src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-1e665d"></a>
</p>

<p align="center">
  <a href="https://github.com/mario0318/driftwood-days/releases/latest"><b>Download for Windows, Linux or Mac</b></a>
  &nbsp;·&nbsp; <a href="#what-goes-on-out-there">What happens</a>
  &nbsp;·&nbsp; <a href="#settings">Settings</a>
  &nbsp;·&nbsp; <a href="#build-it-yourself">Build it</a>
</p>

![A bearded castaway standing on a small sandy island, with a palm tree, a chest, a hut and a raft](docs/images/island.jpg)

Driftwood Days is a screen saver about a man stuck on a very small island. He fishes, reads, naps, argues with crabs and slowly makes the place his own. It follows your clock, so it's night there when it's night where you are, and it remembers everything between visits.

It isn't in a hurry. Some days all you'll catch is him reading a chapter. Then one evening there's a jet engine on the beach.

## What goes on out there

<table>
  <tr>
    <td width="50%"><img src="docs/images/chess.jpg" alt="The castaway sitting at a chessboard while a shark fin waits in the water"></td>
    <td width="50%"><img src="docs/images/whale.jpg" alt="The castaway in a straw hat waving at a whale as it breaches beside his raft"></td>
  </tr>
  <tr>
    <td>Not every opponent plays fair.</td>
    <td>Some neighbors are bigger than others.</td>
  </tr>
  <tr>
    <td><img src="docs/images/night.jpg" alt="The castaway standing by a campfire under a full moon, with the sand lit around him"></td>
    <td><img src="docs/images/dream.jpg" alt="The castaway asleep in his hut by the fire, dreaming that crabs carry him around as their king"></td>
  </tr>
  <tr>
    <td>Nights have real moon phases, and he lights something different each evening.</td>
    <td>He dreams big, and not all of it stays in the cloud.</td>
  </tr>
  <tr>
    <td><img src="docs/images/disco.jpg" alt="A mirror ball in the palm throwing colored beams across the sand at night"></td>
    <td><img src="docs/images/gulls.jpg" alt="Gulls lifting a treasure chest off the beach while the castaway walks away"></td>
  </tr>
  <tr>
    <td>Every so often there's a mirror ball in the palm.</td>
    <td>He really liked that chest.</td>
  </tr>
</table>

There are 111 scenes. Most are short stories with no words in them, and nine are long ones that play out differently every time, like a morning of fishing where the gulls may or may not win. The weather has a say too, and a good shower will put his fire out. On a rare clear night you might catch a thunderstorm far out at sea, too distant to bother him.

The big surprises are hours apart on purpose, and the same one stays away for days. Holidays get their own scenes and decorations. On Puerto Rican holidays, and on a rare other night, a coquí sings after dark.

### He's building something

<img src="docs/images/camp.jpg" alt="The castaway standing between a chest that washed in and his finished driftwood hut" width="640">

Things wash up, he keeps the good ones behind the palm, and over a few weeks four posts in the sand turn into a hut. Close the screen saver in the middle of a nap and he'll carry on from there next time.

## Install

Everything is on the [latest release](https://github.com/mario0318/driftwood-days/releases/latest) page. Only Windows can start it by itself when you've been away for a while. On Linux and Mac it's an app you open when you want the island up.

### Windows 10 and 11

1. Download `Driftwood-Days-0.9.30-Setup.exe` and run it. It installs for your account only, so it doesn't need admin rights.
2. That's it. Setup picks Driftwood Days as your screen saver and keeps your current wait time, or uses five minutes if you didn't have one.

The setup file isn't signed, so Windows may show a SmartScreen warning the first time.

To remove it, use **Installed apps** in Windows Settings. Your previous screen saver comes back if Driftwood Days is still the selected one.

### Linux

You need a 64-bit Intel or AMD machine. On Debian, Ubuntu and their relatives, download the `.deb` file and install it with `sudo apt install ./Driftwood-Days-0.9.30-Linux-amd64.deb`. Anywhere else, use the `.AppImage`: make it executable and run it.

### Mac

Get the `arm64` disk image for Apple silicon (M1 and later) or `x64` for an Intel Mac, open it and drag Driftwood Days to Applications.

The app isn't notarized by Apple, so macOS blocks it the first time. Open **System Settings**, then **Privacy & Security**, scroll down and click **Open Anyway**.

Every release has a `SHA256SUMS.txt` if you want to check your download.

## Settings

On Windows, search for "screen saver" in the Start menu, pick Driftwood Days and press **Settings**. On Linux, right-click its icon in the app menu and choose **Settings**, or run `driftwood-days --settings`. On a Mac, run this in Terminal:

```sh
open -a "Driftwood Days" --args --settings
```

| Setting | What it does |
| --- | --- |
| Event pace | Easy, the default, is a little quicker than Relaxed. Relaxed is the slowest. Lively is about twice as busy as Relaxed and Wild about five times. |
| Play ocean ambience and effects | Turns all sound on or off. |
| Overall volume | Everything at once. |
| Surf and weather | Only the waves, wind and rain. |
| Reduced graphics | Less movement, such as the swaying palm, for slower computers. |
| Shadows | Turn them off to make it lighter still. |
| Show episode title | Puts the name of the current scene in the corner. |

Move the mouse or press any key to leave. The volume, mute and brightness keys are the exception, so you can turn it down without ending it.

## Good to know

With several monitors, the island shows on all of them and the sound comes from the main one.

The program doesn't go online and doesn't collect anything. The island's memory is one small file, `episode-history.json`. It's in `%APPDATA%\driftwood-days` on Windows, `~/.config/driftwood-days` on Linux and `~/Library/Application Support/driftwood-days` on a Mac. Delete that file and he starts over on an empty beach.

It's still before 1.0, so if a shadow looks off or something floats that shouldn't, [open an issue](https://github.com/mario0318/driftwood-days/issues/new/choose).

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer, and on Windows also [PowerShell 7](https://github.com/PowerShell/PowerShell).

```powershell
git clone https://github.com/mario0318/driftwood-days.git
cd driftwood-days
npm install
npm start
```

`npm start` opens the island in a small window and leaves your saved island alone. `npm test` runs the checks, which takes a few minutes.

On Windows, `npm run package` builds the screen saver into `build\win-unpacked`. After that, `npm run installer` makes the setup file, and it needs [NSIS](https://nsis.sourceforge.io). `npm run package:linux` and `npm run package:mac` make the other downloads, each on its own system.

There's more about how the scenes work in [docs/how-it-works.md](docs/how-it-works.md), and [CONTRIBUTING.md](CONTRIBUTING.md) if you'd like to add one.

## Credits

Inspired by the desert island screen savers people left running in the early 90s. The code, art and stories here are made for this project, with no files taken from any of them, and it isn't connected to any other screen saver or its owners. The artwork was painted with an AI image generator and then cut, matched and animated for the island. The sound, his voice included, is generated in code.

## Copyright and license

Driftwood Days™, copyright © 2026 mario0318.

It's under the [PolyForm Noncommercial License 1.0.0](LICENSE). You're free to use it, share it and change it for anything that isn't commercial, as long as the license and the copyright notice go along with it. If you'd like to use it commercially, [open an issue](https://github.com/mario0318/driftwood-days/issues/new/choose) and ask.

Versions up to 0.9.28 came out under the MIT license, and those copies stay that way. The license doesn't cover the name, so please call your own version something else.
