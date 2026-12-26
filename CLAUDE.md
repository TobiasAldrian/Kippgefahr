# Kippgefahr: Regeln für die Arbeit am Projekt

Mit Tobi Deutsch sprechen, kurz halten. Code-Kommentare, Dateinamen und Commits auf Deutsch, Bezeichner im Code auf Englisch.

## Ordner und Namen

- Struktur steht in der README.md. Im Hauptordner liegt nur, was dort liegen muss.
- Dateinamen: klein, Bindestriche statt Leerzeichen, keine Umlaute, sprechend, Nummern zweistellig. Beispiel: `level-03-lkw-ladung.json`
- Unklar benannte Dateien selbst umbenennen, Verweise anpassen, Tobi eine Liste "alt -> neu" zeigen.
- Tobis Originaldateien nie löschen oder überschreiben. Keine doppelten oder ungenutzten Dateien liegen lassen.

## Technik

- `code/physik` läuft ohne Browser und Grafik. Die Grafik liest die Simulation nur, verändert sie nie.
- Fester Zeitschritt von 1/120 s. Die Fahrt darf nie von der Bildrate abhängen.
- Gleiche Eingaben ergeben auf jedem Gerät dieselbe Fahrt. Deshalb in `code/physik`:
  - Planck nur über `./planck` einbinden, nie direkt (lädt zuerst `mathe.ts`)
  - kein `Math.random`, `Math.exp`, `Math.pow`, `Math.hypot`, `Math.tan`, keine Uhrzeit
- Level und Fahrzeuge sind reine JSON-Daten, siehe `dokumentation/datenformat.md`. Neue Dateien werden automatisch gefunden.
- Jedes Level hat eine eigene Rätsel-Idee, ist mit Dauer-Vollgas nicht zu schaffen und braucht einen Fahrplan in `tests/werkzeuge/fahrplaene.ts` und eine Aufzeichnung in `tests/aufzeichnungen`. Nach Änderungen an Levels, Fahrwerten oder Physik: `npm run aufzeichnen`, dann `npm test`.
- Der Build ist eine einzige HTML-Datei ohne externe Zugriffe, mit klassischem Skript statt Modul.
- Auf Touch-Geräten ist das Spiel immer im Querformat, hochkant dreht `buehne.ts` die ganze Bühne. Bildschirmpositionen deshalb über `Stage.toStageX` umrechnen und keine Schieberegler verwenden.
- Ton nur über `code/ton/ton.ts`. Neues Ereignis: in `code/spiel/ereignisse.ts` melden und in `soundeffekte/effekte.ts` einen Effekt mit gleichem Namen anlegen.
- Neue Songs siehe `dokumentation/musik.md`. Ins Spiel kommt nur `*-spiel.mp3`, das läuft überall. Das Repo ist öffentlich: MIDI-Spuren und private Links nie einchecken.
- Dauerhaft speichern nur über `code/spielstand/speicher.ts`, nie direkt in localStorage: Bei lokal geöffneter Datei liest Chromium es manchmal leer.
- iPhones erlauben Webseiten kein Vollbild, der Knopf im Menü erklärt dort das Einklappen der Browserleisten. Dafür ist die Seite höher als der Bildschirm (`.wischen` in `stil.css`), die Bühne steht fest.

## Ablauf

- Phasen und Umfang stehen in den Projektanweisungen. Nach jeder Phase auf Tobis Feedback warten.
- Nichts in `main` zusammenführen, bevor Tobi getestet hat.
