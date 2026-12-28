# Whoop-Transportbox: Daten für den Web-Konfigurator

Alle Maße in mm. Die Webseite setzt jede Box aus Bausteinen zusammen, sowohl die Vorschau als auch die STL.

## Bausteine

| Ordner | Inhalt |
|---|---|
| `boxen/<box>/` | Unterteil und Deckel ohne Scharnier- und Verschlussblöcke, Fachdeckel, bei Air65 mit VIFLY auch `fachdeckel_unten`, zwei Bilder |
| `schrauben/` | je Schraube eine Datei mit Verschluss, Schrauben und allen Blöcken |
| `halter/` | Akkueinsatz je Akkudicke |
| `drohnen/`, `ladegeraete/`, `akkus/` | Vorschau der Geräte, Bilder nur bei Drohnen und Ladegeräten. Den Aufdruck der Akkus zeichnet `Etikett` in `konfigurator/betrachter.js` |

GLB in Millimetern, Z oben, in der Lage der geschlossenen Box. In `daten.json` steht je Box:
- `anker`: Mitte des linken Scharniers (x) und hintere Wand (y). Scharnierstücke werden dorthin geschoben und für rechts an x = 0 gespiegelt, Verschlussstücke kommen an die vordere Wand (−y).
- `tief`, `hoch`: Höhe von Unterteil und Deckel, wählt das passende Stück, etwa `unterteil-hinten-23`.
- `platz`: Lage von Geräten und Akkueinsatz, deren Nullpunkt in der unteren Ecke liegt.
- `aussen`: Außenmaß der geschlossenen Box je Schraube.

## Auswahl auf der Webseite

| Auswahl | Parameter | Werte |
|---|---|---|
| Drohne | `whoop_typ` | 0 = Air65, 1 = Air75 |
| Ladegerät | `lader_typ` | 0 = BETAFPV, 1 = VIFLY WhoopStor 3 |
| Akku | `akku_typ` | 0 bis 8, siehe Akkuliste |
| Schraube | `schraube_typ` | 0 = M3 × 30, 1 = M3 × 20, 2 = M4 × 20, 3 = M4 × 30 |

Drohne und Ladegerät ergeben die vier Boxversionen. Der Akku ändert nur den Akkueinsatz, jede Box hat einen Deckel für alle passenden Akkus. Die Schraube ändert Scharniere und Verschluss.

## Eingaben

| Parameter | Bedeutung | Standard | Bereich |
|---|---|---|---|
| `akku_anzahl` | Anzahl Akkufächer, eines bleibt frei (5 Akkus) | 6 | 4 bis 10 |
| `ersatz_breite` | Ersatzteilfach, Mindestbreite | 31 | 22 bis 60 |
| `druckspiel` | Druckspiel je Seite | 0,2 | 0,1 bis 0,4 |
| `klemmung` | Akkufach enger als der Akku | 0,6 | 0 bis 1 |
| `feder` | Dicke der Federarme | 0,8 | 0,6 bis 1,2 |
| `kern_plus` | Kernloch größer oder kleiner als 2,6 (M3) oder 3,5 (M4) | −0,1 | −0,2 bis 0,3 |

Die Bausteine gelten für die Standardwerte. Andere Werte brauchen einen neuen Export aus dem 3D-Modell.

## Gerätedaten

| Drohne | Mittenabstand | Mulde Ø | Tiefe | Canopy B × H über Rand | Herkunft |
|---|---|---|---|---|---|
| Air65 | 45,26 | 38 | 20 | 20 × 15 | gemessen |
| Air75 | 53,03 | 47 | 20 | 20 × 15 | Radstand Hersteller, Rest angenommen |

| Ladegerät | Fach L × B × T | Herkunft |
|---|---|---|
| BETAFPV | 80 × 47 × 20 | gemessen |
| VIFLY WhoopStor 3 | 109 × 56 × 31 | Gerät 108 × 55 × 30 laut Hersteller |

Die Front vor dem Ladegerät ist offen, von 7 mm über dem Fachboden bis zur Trennfuge. Die Buchsen beginnen beim VIFLY bei etwa 8,5 mm (aus dem Produktfoto geschätzt). An beiden Seiten bleiben mindestens 3 mm Wand vor dem Ladegerät stehen.

| `akku_typ` | Akku | Länge mit Stecker | Höhe | Dicke | Herkunft |
|---|---|---|---|---|---|
| 0 | LAVA II 580 | 76 | 17 | 7,3 | hochgerechnet |
| 1 | LAVA II 280 | 60 | 12 | 6,8 | hochgerechnet |
| 2 | LAVA II 320 (Standard) | 70 | 12 | 6,8 | gemessen |
| 3 | LAVA II 480 | 67 | 17,5 | 6,8 | hochgerechnet |
| 4 | LAVA II 680 | 86 | 17 | 7,3 | hochgerechnet |
| 5 | LAVA 260 | 60,5 | 12 | 6,8 | hochgerechnet |
| 6 | LAVA 300 | 70 | 12 | 6,8 | hochgerechnet |
| 7 | LAVA 450 | 67 | 17,5 | 6,8 | hochgerechnet |
| 8 | LAVA 550 | 73,5 | 17 | 7,8 | hochgerechnet |

Hochgerechnet heißt: Herstellermaß plus der Unterschied, der beim 320er gemessen wurde (Länge + 6, Höhe + 2, Dicke + 0,8). Diese Akkus sind nicht nachgemessen.
## Ersatzteilfächer

Jede Box hat ein Fach im Deckel. Air65 mit VIFLY hat ein zweites im Unterteil zwischen Drohne und Scharnierwand, innen 83,3 × 26,9 mm und unter dem Fachdeckel 28 mm tief. Die Drohne rückt dafür 14,5 mm nach vorn. Beide Fachdeckel liegen 0,6 mm unter der Trennfuge, der Muschelgriff steht 3,9 mm darüber und taucht bei geschlossener Box in die andere Hälfte.

## Formeln

| Maß | Formel |
|---|---|
| Akkufach entspannt | `akku_dicke − klemmung` |
| Raster der Akkufächer | `max(12,5; 2 + akku_dicke + 0,4 + feder + 1,5)` |
| Mitte der Rippen ab Scharnierwand | 32,5 (Air65) oder 38,25 (Air75) |
| Ende des Akkueinsatzes ab linker Wand | `1,5 + druckspiel + akku_anzahl × raster + 2 + 0,1 + 0,9 + druckspiel + 2` |
| Whoop-Mitte ab linker Wand | `max(0,42 + lader_breite + 3,9 + fach/2; einsatz_ende + 1 + canopy_breite/2)` |
| Whoop-Fach | `fach = mittenabstand + mulde` |
| Innenlänge | `max(whoop_mitte + fach/2 + 0,42; whoop_mitte + canopy_breite/2 + 1 + ersatz_breite)` |
| Innenbreite | `max(84; fach + 0,74; lader_länge + 4; 70 oder 86 + 14)` |
| Tiefe Unterteil | `max(whoop_tiefe; lader_tiefe)` |
| Tiefe Deckel | `max(20; canopy_höhe + 3; 12 oder 17,5 + 5)` |
| Gehäusemaß ohne Scharniere und Verschluss | `innen + 2 × 4,8 + 2 × 1,5` |
| Gesamthöhe | `tiefe_unterteil + tiefe_deckel + 2 × 3` |

Die Werte mit „oder“ gelten für Air65 und Air75, jeweils vom größten passenden Akku.

`lader_breite`, `lader_länge` und `lader_tiefe` sind die Fachmaße aus der Tabelle oben.
