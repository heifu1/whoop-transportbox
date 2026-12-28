# Whoop-box-configurator

**Build a 3D-printable case for your Tiny Whoop, right in the browser.** Pick your drone, charger and batteries, look at the box in 3D, put your own logo on the lid and download the files for your printer.

### [▶ Open the configurator](https://heifu1.github.io/whoop-transportbox/)

Free, no account, nothing to install.

[![The configurator with an open box, holding an Air65, a charger and five batteries](bilder/konfigurator.jpg)](https://heifu1.github.io/whoop-transportbox/)

## What it can do

| Feature | What you get |
|---|---|
| **Fits your gear** | 2 drones, 2 chargers, 9 batteries and 4 screw sizes make 72 combinations. You only get batteries that match your drone. |
| **Live 3D preview** | Rotate, zoom, open and close the lid, and show or hide the contents. |
| **Your logo on the lid** | Upload an SVG, PNG or JPG, set its size and invert it if you like. |
| **Your colors** | See the box and its accent pieces in different filament colors before you print. |
| **Files ready to print** | Get everything as one ZIP or each part on its own, already turned the right way up for the print bed. |
| **Shareable setup** | Drone, charger, battery and screws are stored in the link. Copy it and others see the same box. |
| **Works on your phone** | In portrait and in landscape. |

## Your own logo

![A black box with an orange logo on the lid, next to the logo settings](bilder/logo.jpg)

- **Recessed:** one layer (0.2 mm) deep, prints with a single color. Comes as an STL.
- **Multicolor:** flush with the lid in a second color, 0.6 mm deep, for example with an AMS. Comes as a 3MF: filament 1 is the box, filament 2 is the logo.

Your image never leaves your device. The lid is put together in your browser.

## Four boxes

![The four boxes, open and filled](bilder/boxen.jpg)

| Drone | Charger | Batteries | Outside, with M3 × 30 screws | |
|---|---|---|---|---|
| BETAFPV Air65 | BETAFPV Charger | LAVA II 280, 320 · LAVA 260, 300 | 148 × 121 × 46 mm | [Open](https://heifu1.github.io/whoop-transportbox/#drohne=air65&ladegeraet=betafpv&akku=lava2-320&schraube=m3x30) |
| BETAFPV Air65 | VIFLY WhoopStor 3 | LAVA II 280, 320 · LAVA 260, 300 | 157 × 150 × 57 mm | [Open](https://heifu1.github.io/whoop-transportbox/#drohne=air65&ladegeraet=vifly&akku=lava2-320&schraube=m3x30) |
| BETAFPV Air75 | BETAFPV Charger | LAVA II 480, 580, 680 · LAVA 450, 550 | 165 × 138 × 49 mm | [Open](https://heifu1.github.io/whoop-transportbox/#drohne=air75&ladegeraet=betafpv&akku=lava2-580&schraube=m3x30) |
| BETAFPV Air75 | VIFLY WhoopStor 3 | LAVA II 480, 580, 680 · LAVA 450, 550 | 174 × 150 × 60 mm | [Open](https://heifu1.github.io/whoop-transportbox/#drohne=air75&ladegeraet=vifly&akku=lava2-580&schraube=m3x30) |

**Inside every box**

- A recess shaped for the drone, with room for its canopy in the lid
- Four clips that hold the charger, and an open front so you can reach its ports
- A removable battery holder with six slots for five batteries. The free slot lets you sort out the empty ones
- A spare parts compartment in the lid. The Air65 + VIFLY box has a second one behind the drone. To open it, put a finger under the handle, slide towards the springs and lift

## From browser to box

1. **[Configure your box](https://heifu1.github.io/whoop-transportbox/)** and press *Download all files*.
2. **Print the parts** in PETG with a 0.4 mm nozzle. No supports needed. Walls and infill for each part are in `print-settings.txt` inside the ZIP.
3. **Screw it together** with three identical socket head cap screws (ISO 4762), M3 or M4, 20 or 30 mm long. Two go into the hinges, one into the latch.

The hinge and latch blocks sit 1 mm deep in the wall. Your slicer merges them by itself.

## Good to know

> [!IMPORTANT]
> No complete box has been printed yet, only a small test piece for the screw holes and the battery holder. Strength and collisions are calculated, not tested. If you print one, please [tell me how it went](https://github.com/heifu1/whoop-transportbox/issues).

- Measure your gear before you print. Only the Air65 and the LAVA II 320 were measured by hand. The other batteries, the Air75 ducts and canopy and the VIFLY charger are based on manufacturer data, photos or assumptions.
- Never charge batteries inside the closed box.

<details>
<summary><b>For developers</b></summary>

The site is plain HTML, CSS and JavaScript with a WebGL2 viewer. No libraries, no build step. It runs on any static host. To run it on your own computer you need Node.js:

```
node werkzeuge/server.cjs
```

Then open http://localhost:8123. The repository contains no finished STL files, because the page builds them from GLB blocks when you download.

| Path | Contents |
|---|---|
| `index.html`, `konfigurator/` | The website |
| `webseite/` | Building blocks (GLB), pictures and `daten.json` |
| `webseite/PARAMETER.md` | All inputs, ranges, device sizes and formulas (German) |
| `modell/` | Source of the parametric model (Partdown 3, for 3D Builds). Sizes are in `masse.part.txt`, devices in `geraete.part.txt` |
| `werkzeuge/` | Local server, plus export and collision scripts for reference. Those two need the 3D Builds kernel, which is not included |
| `CLAUDE.md` | Rules and workflow for working on this with Claude (German) |

</details>

## License

© 2026 heifu1. The box, its source files and the website are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The full text is in [`LICENSE`](LICENSE).

- You may print, share and remix it.
- Credit "heifu1", link this repository and state your changes.
- No commercial use, so don't sell the files or prints.
- Share your own versions under the same license.

The fonts in `konfigurator/schrift/` keep their own licenses: Roboto Light (Apache 2.0) and Liberation Sans Bold Italic (SIL OFL). Brand and product names belong to their owners.

If you like it, you can [buy me a coffee](https://ko-fi.com/U5F62BH6KA).
