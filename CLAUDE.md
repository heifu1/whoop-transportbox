# Whoop-Transportbox: Hinweise für Claude

Mit dem Nutzer Deutsch sprechen, per du. Die Webseite selbst ist auf Englisch und heißt genau „Whoop-box-configurator“.

## Aufbau
- `index.html`, `konfigurator/`: Konfigurator ohne Bibliotheken und ohne Bauschritt. `app.js` ist die Auswahl, `bausteine.js` setzt die Box aus ihren Netzen zusammen und schreibt die STL, `betrachter.js` der WebGL2-Betrachter und die drehenden Symbole der Druckteile, `logo.js` setzt ein hochgeladenes Logo in die Außenseite des Deckels. Welche Akkus zu welcher Drohne passen, steht in `PASST` in `app.js`.
- Aussehen der Webseite: Apple-Stil, nur dunkel, Akzentfarbe Blau, Standardfarben Box Grau und Accent pieces Blau, Box auf Blaupausen-Boden mit Verlauf ins Schwarze, Knopfleiste im Liquid-Glass-Look, Auswahlfeld schwebt über der Vorschau (am Computer und im Handy-Querformat rechts, im Hochformat darunter), „Your logo“ steht über der Akkuauswahl, Schriftmix aus fett-kursiv in Großbuchstaben (Liberation Sans) und schlank (Roboto Light), beide frei, Lizenzen in `konfigurator/schrift/`, keine beschreibenden Texte bei Akkus, Farben und Einzelteilen.
- Eigenes Logo: `relief` ist 0,2 mm (eine Schicht) vertieft, als durchgehende Fläche ohne Querstreben (Wunsch des Nutzers, Stege gegen lange Brücken gab es und sie sind wieder raus). `farbe` ist eine bündige, 0,6 mm tiefe Einlage und kommt als 3MF statt STL. Beides in Bambu Studio geslict, noch nicht gedruckt.
- `webseite/`: erzeugte Bausteine als GLB, dazu Bilder und `daten.json`. Es gibt absichtlich keine STL-Dateien: Der Nutzer will möglichst wenige Dateien, darum entsteht die STL erst beim Download im Browser. Nicht von Hand ändern, außer `PARAMETER.md`.
- Baukasten: Jeder Boxkörper liegt einmal ohne Scharnier- und Verschlussblöcke vor. Die Blöcke kommen je Schraube aus `webseite/schrauben/` und stecken 1 mm tief in der flachen Wand. Die STL besteht deshalb aus mehreren geschlossenen, überlappenden Körpern, der Slicer vereint sie (in Bambu Studio geprüft).
- `modell/`: Quelldateien (Partdown 3). Das Original ist das 3D-Builds-Artefakt „Whoop-Transportbox“, der Ordner ist eine Kopie.
- Statistik: `konfigurator/statistik.js` lädt Google Analytics erst nach Zustimmung (Abfrage und Datenschutztext in `index.html`). Die Mess-ID steht dort in `ID`, ohne sie ist alles aus und unsichtbar. Gemeldet wird `box_download` mit Drohne, Ladegerät, Akku, Schraube, Teil und Logo-Art, nie Name oder Inhalt eines Logos.
- `README.md` ist die Startseite auf GitHub: auf Englisch, zeigt vor allem, was der Konfigurator kann. Die Bilder in `bilder/` sind Aufnahmen aus dem Konfigurator und müssen nach sichtbaren Änderungen neu gemacht werden.
- Lizenz: CC BY-NC-SA 4.0 (`LICENSE`), Rechteinhaber „heifu1“. Hinweis steht in der README, unten im Auswahlfeld (`index.html`) und in der `print-settings.txt` im ZIP (`LIZENZ` in `app.js`).
- `werkzeuge/`: `server.cjs` startet die Seite lokal. `web_export.cjs` und `kollisionen.cjs` brauchen den Kernel von 3D Builds und die Ordner der ursprünglichen Sitzung.

## Feste Vorgaben für die Box
- Alles ohne Stützen druckbar, PETG, 0,4-mm-Düse.
- Genau drei gleiche Zylinderkopfschrauben (ISO 4762), Kopf versenkt, Gewinde im Kunststoff. Wählbar M3 oder M4 in 20 oder 30 mm, Standard M3 × 30.
- Der Rand läuft an Scharnieren und Verschluss glatt durch, ohne Rücksprung nach innen (Wunsch des Nutzers). Der glatte Platz für die Blöcke ist für alle Schrauben gleich breit (passend zu M4 × 30), damit es jeden Körper nur einmal gibt.
- Ein Deckel je Box für alle passenden Akkus. Raster fest 12,5 mm, der Halter sitzt mittig zwischen dem kürzesten und dem längsten Akku.
- Keine Dichtung. Nut und Feder an der Trennfuge für den Formschluss: Feder am Unterteil, Nut im Deckel, 0,2 mm Luft je Seite (`nut_luft`), vor der offenen Front unterbrochen. Noch nicht gedruckt.
- Vier Clips im Unterteil halten das Ladegerät an der Oberkante (`finger_*` in `masse.part.txt`, `clip_*` und `nase_*` in `unterteil.part.txt`), Fingermulde in der Trennwand. Es sind liegende Blattfedern, die seitlich ohne Fuge in die Fachwand übergehen, denn aufrechte Clips hielten nur über Schichtlinien (Wunsch des Nutzers). Auf beiden Seiten zeigen die Spitzen zur Mitte, links steht zwischen ihnen keine Erhebung. Beim VIFLY sitzen die linken enger und weiter hinten, damit die Schlitze des Ladegeräts frei bleiben. Gerechnet ist nur der hintere rechte Clip bei Air65 + BETAFPV: geschätzte Sicherheit 3,1 bei Ziel 2, häufiges Einrasten nicht. Noch nicht gedruckt.
- VIFLY hat hinten einen Lüfter: fünf Luftkanäle zwischen den Scharniersäulen, 3 mm Luftkammer, Schlitze links bis fast zum oberen Rand.
- Klassisches Rugged-Case-Design, Ober- und Unterseite flach, Verschluss und Scharniere symmetrisch. Rundungen außen.
- Scharnierblöcke nur an den Augen, nicht über die ganze Breite.
- Felder außen glatt, keine senkrechten Zwischenrippen. Die Front vor dem Ladegerät ist bei allen Versionen offen, von 7 mm über dem Fachboden bis zur Trennfuge, untere Ecken rund.
- Kräftige 45-Grad-Fase ringsum am Druckbett, zur Seitenwand hin abgerundet.
- Deckel der Ersatzteilfächer: federnde Haken auf einer Seite, dort keine festen Erhebungen. Die Deckelchen liegen 0,6 mm unter der Trennfuge (`fach_tief`). Muschelgriff wie an Schubladen: hinten größtmöglicher Radius, oben 6 mm Rundung (vom Nutzer selbst eingestellt), Platte flach ohne Mulde, vorn gerade und ohne Verrundung, druckt ohne Stützen (Innenseite aufs Bett). Nur der Griff steht 3,9 mm vor und taucht in die andere Boxhälfte. Der obere sitzt immer in der Deckelmitte nah an der Trennwand (`griff_oben`, `griff_rand`), damit er ins Drohnenfach taucht und das Unterteil keine Aussparung braucht (Wunsch des Nutzers). Nach Änderungen dort Kollisionen prüfen.
- Flugrichtung der Drohne zeigt zum Verschluss, bei allen Versionen. Kleiner Pfeil mit runden Ecken auf der Fläche vor der Drohne.
- Zweites Ersatzteilfach im Unterteil nur bei Air65 mit VIFLY (`fach2` in `masse.part.txt`), die Drohne sitzt dort ganz vorn. Bei den anderen Boxen ist kein Platz, dann liegt `fachdeckel_unten` im Modell als Ersatz neben der Box und wird nicht exportiert.
- Akkueinsatz getrennt und austauschbar. Rippe und Federbogen enden oben in einer gemeinsamen runden Kuppe ohne Kerbe. Sechs Plätze, aber nur fünf Akkus: Ein Platz bleibt frei, damit man leere Akkus umsetzen kann.
- Die Webseite zeigt keine Testteile (Wunsch des Nutzers). Teststück und kurzer Halter gibt es nur noch im 3D-Modell.

## Ablauf bei Änderungen am Modell
1. Artefakt ändern, Kollisionen prüfen (zu, Deckel öffnet, Verschluss rastet), Druck ohne Stützen und Festigkeit prüfen.
2. `web_export.cjs` laufen lassen und die Ausgabe nach `webseite/` übernehmen. `PARAMETER.md` erzeugt das Skript nicht. Es trennt Unterteil und Deckel an den Kommentaren `// Scharnier:` und bricht ab, wenn ein Stück nicht in jeder Box gleich ist. Alles ab dieser Stelle muss auf die Wand aufgesetzt sein und darf nicht in den Körper schneiden.
3. Quelldateien nach `modell/` kopieren.
4. Konfigurator im Browser ansehen. Committen und auf GitHub hochladen erst, wenn der Nutzer es ausdrücklich sagt.

## Offen
- Gedruckt ist bisher nur das Teststück (28.12.2026): Kernloch −0,1 passt, Halter rastet gut ein, Akkufächer waren etwas locker. Darum `kern_plus` −0,1 und `klemmung` 0,6. Der neue Halter mit runder Kuppe ist noch nicht gedruckt, seine Federarme sind dadurch steifer. Festigkeit ist nicht neu gerechnet.
- Gemessen ist nur der LAVA II 320 (70 × 12 × 6,8 mm mit Stecker). Die anderen Akkus sind Herstellermaß plus 6 / 2 / 0,8 mm.
- Air75: Ringe und Canopy angenommen. VIFLY: Gerätemaße vom Hersteller, Buchsenlage aus einem Foto geschätzt.
