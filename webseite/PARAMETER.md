# Whoop-Transportbox: Daten für den Web-Konfigurator

Alle Maße in mm. Die Webseite setzt jede Box aus Bausteinen zusammen, sowohl die Vorschau als auch die STL.

## Bausteine

| Ordner | Inhalt |
|---|---|
| `boxen/<box>/` | Unterteil, Deckel und tieferer Deckel für zwei Etagen Akkus (`deckel-doppelt`) ohne Scharnier- und Verschlussblöcke, Fachdeckel, bei Air65 mit VIFLY, E625, W63 oder HexaCharger Pro und bei Air75 und Meteor65 Pro II mit W63 auch `fachdeckel_unten`, zwei Bilder. Bei den O4-Versionen der Meteors nur ein Bild, die Box ist die der analogen Version |
| `schrauben/` | je Schraube eine Datei mit Verschluss, Schrauben und allen Blöcken |
| `halter/` | Akkueinsatz je Akkudicke, `-7` am Ende heißt sieben statt sechs Fächer. `doppelt-…` ist der Halter mit zwei Etagen je Dicke × Höhe des Akkus |
| `einsatz/` | Einsätze, die den Air65 in der Box von Air75 oder Meteor75 Pro II halten, für alle Ladegeräte gleich |
| `drohnen/`, `ladegeraete/`, `akkus/` | Vorschau der Geräte, Bilder nur bei Drohnen und Ladegeräten. Akkus im Fünferpack, `-6` am Ende sind sechs. Den Aufdruck der Akkus zeichnet `Etikett` in `konfigurator/betrachter.js` |

GLB in Millimetern, Z oben, in der Lage der geschlossenen Box. In `daten.json` steht je Box:
- `anker`: Mitte des linken Scharniers (x) und hintere Wand (y). Scharnierstücke werden dorthin geschoben und für rechts an x = 0 gespiegelt, Verschlussstücke kommen an die vordere Wand (−y).
- `tief`, `hoch`: Höhe von Unterteil und Deckel, wählt das passende Stück, etwa `unterteil-hinten-23`.
- `vorrat`: nur bei den Boxen ohne Ladegerät. Anzahl der Akkus im Akkufach, `ort` ist ihre Mitte und der Fachboden, `wand` die linke Innenwand. `fachdeckel_unten` ist dort der Deckel des Akkufachs.
- `plaetze`: Akkufächer im Halter, eines bleibt frei.
- `etagen`: tieferer Deckel für zwei Etagen Akkus. `deckel` ist die Datei, `hoch` seine Höhe und `mehr` der Unterschied zum normalen Deckel. Die hinteren Akkus und der Halter rücken um `mehr` nach oben, die vorderen stehen um `etage` (beim Akku, Höhe + 0,1) davor. Hinten sind alle Fächer belegt, vorn bleibt eins frei.
- `platz`: Lage von Geräten und Akkus, deren Nullpunkt in der unteren Ecke liegt. Beim Akkueinsatz ist die Höhe seine Oberseite, denn er reicht je nach Akkudicke verschieden tief.
- `einsatz`: nur bei den Boxen von Air75 und Meteor75, Datei und Lage des Einsatzes und Lage des Air65 darin. `aufrecht` heißt, er druckt so, wie er in der Box steht, sonst kopfüber.
- `aussen`: Außenmaß der geschlossenen Box je Schraube.

## Auswahl auf der Webseite

| Auswahl | Parameter | Werte |
|---|---|---|
| Drohne | `whoop_typ` | 0 = Air65, 1 = Air75, 2 = Meteor75 Pro II analog, 3 = Meteor75 Pro II O4, 4 = Meteor65 Pro II analog, 5 = Meteor65 Pro II O4 |
| Einsatz für Air65 | `mit_einsatz` | 0 = ohne, 1 = mit, wirkt bei Air75 und Meteor75 |
| Zwei Etagen Akkus | `etagen` | 1 oder 2, im Link `etagen=2` |
| Ladegerät | `lader_typ` | 0 = BETAFPV, 1 = VIFLY WhoopStor 3, 2 = ISDT E625, 3 = GEPRC WooPower W63, 4 = BETAFPV HexaCharger Pro, 5 = ohne Ladegerät mit Akkufach |
| Akku | `akku_typ` | 0 bis 8, siehe Akkuliste |
| Schraube | `schraube_typ` | 0 = M3 × 30, 1 = M3 × 20, 2 = M4 × 20, 3 = M4 × 30, 4 = M3 × 35, 5 = M4 × 35, 6 = M3 × 40, 7 = M4 × 40 |

Drohne und Ladegerät (oder keins) ergeben 24 Boxversionen, analog und O4 teilen sich bei Meteor65 und Meteor75 Pro II jeweils eine. Der Akku ändert nur den Akkueinsatz, jede Box hat einen Deckel für alle passenden Akkus. Die Schraube ändert Scharniere und Verschluss.

## Eingaben

| Parameter | Bedeutung | Standard | Bereich |
|---|---|---|---|
| `akku_anzahl` | Akkufächer mindestens, eines bleibt frei (5 Akkus) | 6 | 4 bis 10 |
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
| Meteor75 Pro II, analog und O4 | 56,57 | 53 | 30 | 30 × 17 | Rahmen 108,5 × 108,5 × 16,2 laut Hersteller, Hauben aus Fotos (analog rund 43 hoch, O4 rund 46,5) |
| Meteor65 Pro II, analog und O4 | 49,5 | 43 | 30 | 30 × 17 | Rahmen 91,4 × 91,4 × 15,4 und Radstand 70 laut Hersteller, Hauben aus Fotos (analog rund 42 hoch, O4 rund 46). Am Heck 150 statt 22 Übergangsradius (`whoop_uebergang_heck`) |

| Ladegerät | Fach L × B × T | Herkunft |
|---|---|---|
| BETAFPV | 80 × 47 × 20 | gemessen |
| VIFLY WhoopStor 3 | 109 × 56 × 31 | Gerät 108 × 55 × 30 laut Hersteller |
| ISDT E625 | 109 × 59,5 × 26,2 | Gerät 108 × 58,5 × 25,2 laut Handel |
| GEPRC WooPower W63 | 126 × 62 × 29, dazu 4 Luftspalt darunter | Gerät 125 × 61 × 28 laut Hersteller |
| BETAFPV HexaCharger Pro | 107 × 57 × 26,5, dazu vorn 4 Luftspalt darunter | Gerät 106 × 56 × 25,5 laut Hersteller |
| keins, Akkufach | 84 / 100,8 / 110,3 / 93,2 × 48,2 × 18 / 25,5 / 25,5 / 25,5 (Air65 / Air75 / Meteor75 / Meteor65) | sechs Akkus nebeneinander, unter dem Fachdeckel 15 oder 20,5 hoch |

Bei BETAFPV, VIFLY und HexaCharger Pro ist die Front vor dem Ladegerät offen, von 7 mm über dem Fachboden bis zur Trennfuge. Die Buchsen beginnen beim VIFLY bei etwa 8,5 mm (aus dem Produktfoto geschätzt). An beiden Seiten bleiben mindestens 3 mm Wand vor dem Ladegerät stehen.

Anschlüsse und Luft bei E625, W63 und HexaCharger Pro, alles aus Produktfotos geschätzt. E625 und W63 liegen so, dass ihre Eingänge zur linken Wand zeigen, beim HexaCharger Pro zeigt der Eingang nach vorn:

| Ladegerät | Eingang | Lüfter und Schlitze | In der Box |
|---|---|---|---|
| E625 | XT60 und USB-C mitten an der langen Seite, etwa 3 bis 13 mm über dem Geräteboden | Lüfter an einer kurzen Seite, Schlitze an der anderen | Lüfter zur Scharnierseite mit Luftkammer und Kanälen, Schlitze zur Front, die ist geschlossen und hat schräge Lüftungsschlitze mit 2 mm Luft dahinter. Kabelöffnung links 34 mm breit |
| W63 | XT60 und USB-C (hinter einem Schieber) an der langen Seite neben dem Display | Lüfter am Boden, Schlitze an beiden kurzen Seiten | 4 mm Luftspalt unter dem Gerät, Schlitze unten in der linken Wand, Kanäle hinten. Front geschlossen mit schrägen Lüftungsschlitzen, die bis in den Luftspalt reichen. Kabelöffnung links 45 mm breit |
| HexaCharger Pro | USB-C an der kurzen Seite beim Display, etwa 18 mm über dem Boden | Lüfter am Boden unter dem Display, Auslass an der anderen kurzen Seite | USB-C zur offenen Front. 4 mm Luftspalt nur vorn unter dem Lüfter, gespeist durch fünf Schlitze unter der Front und sieben unten in der linken Wand. Auslass zur Scharnierseite mit Luftkammer und Kanälen |

Die PH2.0-Buchsen an den langen Seiten des W63 sind in der Box verdeckt, die BT2.0-Buchsen oben bleiben frei.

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

Die kleinen Akkus (280, 320, 260, 300) passen in jede Box, die großen in alle außer der des Air65, der 680 nicht beim Meteor65.

## Einsatz für den Air65

**Air75-Box:** Außen die Mulden des Air75 minus `druckspiel` je Seite, innen die gemessenen Mulden des Air65. Er steht auf dem Fachboden und endet 0,3 mm unter der Trennfuge, darum 19,7 mm hoch. Wände 1,6 mm, Oberseite 2 mm, Außenrand 8 mm hoch, vorn und hinten je 18 mm offen zum Greifen.

**Meteor75-Box:** Außen die Mulden des Meteor minus `druckspiel` je Seite, innen dieselben Mulden des Air65 mit Boden 20 mm unter der Trennfuge. 29,7 mm hoch, darunter ein Sockel. Er läuft außen schräg auf die große Mulde aus und druckt aufrecht ohne Stützen. Griffausschnitte vorn und hinten 18 mm breit.

## Ersatzteilfächer

Jede Box hat ein Fach im Deckel. Air65 mit VIFLY, E625, W63 oder HexaCharger Pro und Air75 und Meteor65 mit W63 haben ein zweites im Unterteil zwischen Drohne und Scharnierwand (`fach2` in `masse.part.txt`), bei Air65 mit VIFLY innen 83,3 × 26,9 mm und unter dem Fachdeckel 28 mm tief. Die Drohne rückt dafür nach vorn, dort um 14,5 mm. Beide Fachdeckel liegen 0,6 mm unter der Trennfuge, der Griff steht 3,9 mm darüber und taucht bei geschlossener Box in die andere Hälfte.

## Formeln

| Maß | Formel |
|---|---|
| Akkufach entspannt | `akku_dicke − klemmung` |
| Akkufächer `plaetze` | so viele, wie bis 1 mm vor die Haube der Drohne passen, ohne dass die Box wächst, mindestens `akku_anzahl`. Sieben bei Air65 und Meteor65 mit E625 und W63 und bei Air75 und Meteor75 mit allen Ladegeräten außer BETAFPV, sonst sechs |
| Raster der Akkufächer | `max(12,5; 2 + akku_dicke + 0,4 + feder + 1,5)` |
| Mitte der Rippen ab Scharnierwand | 32,5 (Air65), 34 (Meteor65) oder 38,25 (Air75 und Meteor75) |
| Ende des Akkueinsatzes ab linker Wand | `1,5 + druckspiel + plaetze × raster + 2 + 0,1 + 0,9 + druckspiel + 2` |
| Whoop-Mitte ab linker Wand | `max(0,42 + lader_breite + 3,9 + fach/2; einsatz_ende + 1 + canopy_breite/2)` |
| Whoop-Fach | `fach = mittenabstand + mulde` |
| Innenlänge | `max(whoop_mitte + fach/2 + 0,42; whoop_mitte + canopy_breite/2 + 1 + ersatz_breite)` |
| Innenbreite | `max(84; fach + 0,74; lader_länge + 4; 70, 76 oder 86 + 14)` |
| Tiefe Unterteil | `max(whoop_tiefe; lader_tiefe)` |
| Tiefe Deckel | `max(20; canopy_höhe + 3; 12 oder 17,5 + 5)`, mit zwei Etagen `+ 12,1 oder 17,6` |
| Gehäusemaß ohne Scharniere und Verschluss | `innen + 2 × 4,8 + 2 × 1,5` |
| Gesamthöhe | `tiefe_unterteil + tiefe_deckel + 2 × 3` |

Tiefe des Akkufachs: `12 oder 17,5 + 6`, bei Air75, Meteor75 und Meteor65 noch 2 mehr, um die sein Deckel tiefer liegt.

Die Werte mit „oder“ gelten für Air65 und für die anderen Drohnen, jeweils vom größten passenden Akku. Beim Meteor65 ist der längste 76, weil der LAVA II 680 laut Hersteller zu lang ist.

`lader_breite`, `lader_länge` und `lader_tiefe` sind die Fachmaße aus der Tabelle oben.
