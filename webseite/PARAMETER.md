# Whoop-Transportbox: Daten für den Web-Konfigurator

Alle Maße in mm. `daten.json` listet jede fertige Kombination mit Bildern, 3D-Modell, Außenmaß und STL-Dateien.

## Auswahl auf der Webseite

| Auswahl | Parameter | Werte |
|---|---|---|
| Drohne | `whoop_typ` | 0 = Air65, 1 = Air75 |
| Ladegerät | `lader_typ` | 0 = BETAFPV, 1 = VIFLY WhoopStor 3 |
| Akku | `akku_typ` | 0 bis 8, siehe Akkuliste |

Drohne und Ladegerät ergeben die vier Boxversionen. Der Akku ändert Akkueinsatz und Deckel, hohe Akkus auch die Boxhöhe und lange Akkus je nach Version die Boxbreite.

## Eingaben

| Parameter | Bedeutung | Standard | Bereich |
|---|---|---|---|
| `akku_anzahl` | Anzahl Akkufächer | 6 | 4 bis 10 |
| `ersatz_breite` | Ersatzteilfach, Mindestbreite | 31 | 22 bis 60 |
| `druckspiel` | Druckspiel je Seite | 0,2 | 0,1 bis 0,4 |
| `klemmung` | Akkufach enger als der Akku | 0,5 | 0 bis 1 |
| `feder` | Dicke der Federarme | 0,8 | 0,6 bis 1,2 |
| `schraube` | Länge der drei M3-Schrauben | 30 | 20 bis 35 |
| `kern` | Kernloch für M3 | 2,6 | 2,4 bis 2,9 |

Die STL-Dateien gelten für die Standardwerte. Andere Werte brauchen einen neuen Export aus dem 3D-Modell.

## Gerätedaten

| Drohne | Mittenabstand | Mulde Ø | Tiefe | Canopy B × H über Rand | Herkunft |
|---|---|---|---|---|---|
| Air65 | 45,26 | 38 | 20 | 20 × 15 | gemessen |
| Air75 | 53,03 | 47 | 20 | 20 × 15 | Radstand Hersteller, Rest angenommen |

| Ladegerät | Fach L × B × T | Kabelöffnung B × H | Unterkante | Versatz | Herkunft |
|---|---|---|---|---|---|
| BETAFPV | 80 × 47 × 20 | 12 × 7 | 9,5 | 0 | gemessen |
| VIFLY WhoopStor 3 | 109 × 56 × 31 | 32 × 22 | 6 | −6,5 | Gerät 108 × 55 × 30 laut Hersteller, Buchsenlage aus Foto geschätzt |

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
## Teststück

Im Ordner `teststueck/`, je ein Schienenstück und ein kurzer Einsatz nach Akkudicke: 6,8 mm (280, 320, 480, 260, 300, 450), 7,3 mm (580, 680) und 7,8 mm (550).

## Formeln

| Maß | Formel |
|---|---|
| Akkufach entspannt | `akku_dicke − klemmung` |
| Raster der Akkufächer | `max(12,4; 2 + akku_dicke + 0,4 + feder + 1,5)` |
| Mitte der Rippen ab Scharnierwand | `akku_länge / 2` |
| Ende des Akkueinsatzes ab linker Wand | `1,5 + druckspiel + akku_anzahl × raster + 2 + 0,1 + 0,9 + druckspiel + 2` |
| Whoop-Mitte ab linker Wand | `max(0,42 + lader_breite + 3,9 + fach/2; einsatz_ende + 1 + canopy_breite/2)` |
| Whoop-Fach | `fach = mittenabstand + mulde` |
| Innenlänge | `max(whoop_mitte + fach/2 + 0,42; whoop_mitte + canopy_breite/2 + 1 + ersatz_breite)` |
| Innenbreite | `max(84; fach + 0,74; lader_länge + 4; akku_länge + 14)` |
| Tiefe Unterteil | `max(whoop_tiefe; lader_tiefe)` |
| Tiefe Deckel | `max(20; canopy_höhe + 3; akku_höhe + 5)` |
| Gehäusemaß ohne Scharniere und Verschluss | `innen + 2 × 4,8 + 2 × 1,5` |
| Gesamthöhe | `tiefe_unterteil + tiefe_deckel + 2 × 3` |

`lader_breite`, `lader_länge` und `lader_tiefe` sind die Fachmaße aus der Tabelle oben.
