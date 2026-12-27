# Whoop-Transportbox: Hinweise für Claude

Mit dem Nutzer Deutsch sprechen, per du. Texte auf der Webseite sind ebenfalls Deutsch.

## Aufbau
- `index.html`, `konfigurator/`: Konfigurator ohne Bibliotheken und ohne Bauschritt. `app.js` ist die Auswahl, `betrachter.js` der WebGL2-Betrachter.
- `webseite/`: erzeugte Daten. `daten.json` listet alle 36 Kombinationen mit Maßen, STL-Dateien, 3D-Bauteilen (`szene`) und Drehachsen. Nicht von Hand ändern, außer `PARAMETER.md`.
- `modell/`: Quelldateien (Partdown 3). Das Original ist das 3D-Builds-Artefakt „Whoop-Transportbox“, der Ordner ist eine Kopie.
- `werkzeuge/`: `server.cjs` startet die Seite lokal. `web_export.cjs` und `kollisionen.cjs` brauchen den Kernel von 3D Builds und die Ordner der ursprünglichen Sitzung.

## Feste Vorgaben für die Box
- Alles ohne Stützen druckbar, PETG, 0,4-mm-Düse.
- Genau drei gleiche Senkkopfschrauben M3 × 30, Gewinde im Kunststoff.
- Keine Dichtung.
- Klassisches Rugged-Case-Design, Ober- und Unterseite flach, Verschluss und Scharniere symmetrisch. Rundungen außen.
- Scharnierblöcke nur an den Augen, nicht über die ganze Breite.
- Deckel des Ersatzteilfachs: federnde Haken auf einer Seite, dort keine festen Erhebungen.
- Akkueinsatz getrennt und austauschbar, sechs Akkus.

## Ablauf bei Änderungen am Modell
1. Artefakt ändern, Kollisionen prüfen (zu, Deckel öffnet, Verschluss rastet), Druck ohne Stützen und Festigkeit prüfen.
2. `web_export.cjs` laufen lassen und die Ausgabe nach `webseite/` übernehmen. `PARAMETER.md` und `teststueck/` erzeugt das Skript nicht, sie werden getrennt gepflegt.
3. Quelldateien nach `modell/` kopieren.
4. Konfigurator im Browser prüfen, dann committen und hochladen.

## Offen
- Noch nichts gedruckt. Festigkeit und Kollisionen sind nur gerechnet.
- Gemessen ist nur der LAVA II 320 (70 × 12 × 6,8 mm mit Stecker). Die anderen Akkus sind Herstellermaß plus 6 / 2 / 0,8 mm.
- Air75: Ringe und Canopy angenommen. VIFLY: Buchsenlage aus einem Foto geschätzt.
