# Whoop-Transportbox

Parametrische, 3D-druckbare Transportbox für Tiny Whoops mit Platz für Ladegerät, Akkus und Ersatzteile. PETG, 0,4-mm-Düse, ohne Stützen, drei gleiche Schrauben (M3 oder M4, 20 oder 30 mm).

![Air65 mit BETAFPV-Ladegerät](webseite/boxen/air65-betafpv/offen.png)

| Version | Außenmaß mit M3 × 30 (mm) |
|---|---|
| Air65 + BETAFPV | 148 × 121 × 46 |
| Air65 + VIFLY WhoopStor 3 | 157 × 150 × 57 |
| Air75 + BETAFPV | 165 × 138 × 49 |
| Air75 + VIFLY WhoopStor 3 | 174 × 150 × 60 |

## Konfigurator

Die Webseite heißt „Whoop-box-configurator“ und ist auf Englisch. Drohne, Ladegerät, Akku und Schrauben wählen, die Box in 3D ansehen und die Druckdateien als ZIP laden. Die STL-Dateien setzt die Seite beim Download aus Bausteinen zusammen, darum liegen hier keine fertigen STL. Zum Ansehen auf dem eigenen Rechner braucht es Node.js:

```
node werkzeuge/server.cjs
```

Danach http://localhost:8123 öffnen. Die Seite besteht nur aus statischen Dateien und läuft auf jedem Webspace.

### Eigenes Logo

Unter „Your logo“ lässt sich ein SVG, PNG oder JPG hochladen, das außen in den Deckel gedruckt wird. Das Bild bleibt im Browser. Zwei Arten:

- **Recessed**: eine Schicht (0,2 mm) vertieft, mit einer Farbe druckbar. Kommt als STL.
- **Multicolor**: bündig in zweiter Farbe, 0,6 mm tief, zum Beispiel mit AMS. Kommt als 3MF, Filament 1 ist die Box und Filament 2 das Logo.

## Inhalt

- `index.html`, `konfigurator/`: die Webseite. Schriften: Roboto Light (Apache 2.0) und Liberation Sans Bold Italic (SIL OFL), Lizenztexte in `konfigurator/schrift/`
- `webseite/`: Bausteine (GLB), Vorschaubilder und `daten.json`. Daraus entstehen alle 72 Kombinationen aus 4 Boxen, den passenden Akkus und 4 Schrauben
- `webseite/PARAMETER.md`: alle Eingaben, Bereiche, Gerätemaße und Formeln
- `modell/`: Quelldateien des parametrischen Modells (Partdown 3, für 3D Builds). Maße stehen in `masse.part.txt`, Geräte in `geraete.part.txt`
- `CLAUDE.md`: Vorgaben und Ablauf für die Weiterarbeit mit Claude
- `werkzeuge/`: `server.cjs` für die lokale Ansicht, dazu Skripte für Export und Kollisionsprüfung zum Nachlesen. Diese brauchen den Kernel von 3D Builds, der nicht in diesem Repo liegt

## Ersatzteilfächer

Jede Box hat ein Fach im Deckel, Air65 mit VIFLY dazu ein zweites hinter der Drohne. Zum Öffnen einen Finger unter die Haube des Griffs legen, zur Federseite schieben und anheben.

## Akkus

Die Halterung hat sechs Plätze für fünf Akkus. Ein Platz bleibt frei, damit man leere Akkus umsetzen kann.

## Drucken

Die STL-Dateien liegen schon in Druckrichtung.

Beim Zusammensetzen stecken die Scharnier- und Verschlussblöcke 1 mm tief in der Wand. Der Slicer verschmilzt das von selbst.

## Offene Punkte

- Gedruckt und getestet ist noch nichts. Festigkeit und Kollisionen sind nur gerechnet.
- Nicht nachgemessen: Ringe und Canopy des Air75, das VIFLY-Ladegerät (Herstellermaße, Buchsenlage aus Foto geschätzt) und alle Akkus außer dem LAVA II 320.
- Akkus nie in der geschlossenen Box laden.

## Lizenz

© 2026 heifu1. Box, Quelldateien und Webseite stehen unter [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de), der volle Text liegt in `LICENSE`.

- Drucken, weitergeben und umbauen ist erlaubt.
- Dabei „heifu1“ und dieses Repository nennen und Änderungen angeben.
- Nicht kommerziell nutzen, also auch keine Drucke oder Dateien verkaufen.
- Eigene Versionen nur unter derselben Lizenz weitergeben.

Ausgenommen sind die Schriften in `konfigurator/schrift/`, sie haben eigene Lizenzen. Marken- und Produktnamen gehören ihren Herstellern.
