# Whoop-Transportbox

Parametrische, 3D-druckbare Transportbox für Tiny Whoops mit Platz für Ladegerät, Akkus und Ersatzteile. PETG, 0,4-mm-Düse, ohne Stützen, drei M3 × 30 Schrauben.

![Air65 mit BETAFPV-Ladegerät](webseite/boxen/air65-betafpv/offen.png)

| Version | Außenmaß mit LAVA II 320 (mm) |
|---|---|
| Air65 + BETAFPV | 148 × 118 × 46 |
| Air65 + VIFLY WhoopStor 3 | 157 × 147 × 57 |
| Air75 + BETAFPV | 164 × 135 × 46 |
| Air75 + VIFLY WhoopStor 3 | 173 × 147 × 57 |

## Inhalt

- `webseite/`: Vorschaubilder, 3D-Modelle (GLB), Druckdateien (STL) und `daten.json` für alle 36 Kombinationen
- `webseite/PARAMETER.md`: alle Eingaben, Bereiche, Gerätemaße und Formeln
- `modell/`: Quelldateien des parametrischen Modells (Partdown 3, für 3D Builds). Maße stehen in `masse.part.txt`, Geräte in `geraete.part.txt`
- `werkzeuge/`: Skripte für Export und Kollisionsprüfung, zum Nachlesen. Sie brauchen den Kernel von 3D Builds, der nicht in diesem Repo liegt

## Drucken

Zuerst das Teststück aus `webseite/teststueck/` drucken und Gewinde und Akkuhalt prüfen. Die STL-Dateien liegen schon in Druckrichtung.

## Offene Punkte

- Gedruckt und getestet ist noch nichts. Festigkeit und Kollisionen sind nur gerechnet.
- Nicht nachgemessen: Ringe und Canopy des Air75, Buchsenlage des VIFLY und alle Akkus außer dem LAVA II 320.
- Akkus nie in der geschlossenen Box laden.