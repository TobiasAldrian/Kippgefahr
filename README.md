# Kippgefahr

Ein 2D-Physik-Fahrspiel im bunten Klötzchen-Look für PC, iPhone und iPad. Zwei Eingaben, viele Wege umzukippen.

**Stand:** Phase 3 (erster Teil), zehn Level mit zehn Fahrzeugen, Menü mit Bestzeiten und Spielstand, Musik und Soundeffekte.

## Steuerung

| | Gas | Rückwärts / Bremse | Neustart |
|---|---|---|---|
| PC | Pfeil rechts oder D | Pfeil links oder A | R |
| iPhone, iPad | rechte Bildhälfte | linke Bildhälfte | Knopf oben rechts |

In der Luft hebt Gas die Nase und Rückwärts senkt sie. F schaltet am PC das Vollbild um.

## Ordner

| Ordner | Inhalt |
|---|---|
| `code/` | Programm: `physik`, `grafik`, `spiel` (Ablauf, Eingabe), `oberflaeche` (Menü, Knöpfe, Regler), `spielstand` (Fortschritt, Export und Import), `ton` (Musik, Effekte, Motorklang), `werkzeuge` (Musik umwandeln), `daten` (lädt Level und Fahrzeuge) |
| `levels/` | Level als JSON |
| `fahrzeuge/` | Fahrzeuge als JSON: Form, Räder, Fahrwerte, 3D-Modell |
| `musik/` | Ein Ordner pro Song mit `lied.json` und Spielfassung als MP3. Die MIDI-Spuren sind nicht im Repo, siehe `dokumentation/musik.md` |
| `soundeffekte/` | Alle Soundeffekte als Bauanleitung für den eingebauten 8-Bit-Klangchip |
| `tests/` | Automatische Tests und die Aufzeichnungen, die beweisen, dass jedes Level schaffbar ist |
| `dokumentation/` | Beschreibung des Level- und Fahrzeugformats, des Spielstands und der Musik |

## Befehle

- `npm install` einmalig, danach `npm run dev` zum Entwickeln
- `npm run build` baut das ganze Spiel in eine Datei: `dist/kippgefahr.html`
- `npm test` prüft Physik und Schaffbarkeit aller Level
- `npm run musik` macht aus Intro und Loop die Spielfassung als MP3, nötig nach neuen Aufnahmen (braucht ffmpeg)
- `npm run aufzeichnen` sucht neue Beweisfahrten, nötig nach Änderungen an Levels, Fahrwerten oder Physik
