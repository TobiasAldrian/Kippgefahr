# Kippgefahr

Ein 2D-Physik-Fahrspiel im bunten Klötzchen-Look für PC, iPhone und iPad. Zwei Eingaben, viele Wege umzukippen.

**Stand:** Phase 2, zehn Level mit zehn Fahrzeugen, Menü mit Bestzeiten und Spielstand.

## Steuerung

| | Gas | Rückwärts / Bremse | Neustart |
|---|---|---|---|
| PC | Pfeil rechts oder D | Pfeil links oder A | R |
| iPhone, iPad | rechte Bildhälfte | linke Bildhälfte | Knopf oben rechts |

In der Luft hebt Gas die Nase und Rückwärts senkt sie. F schaltet am PC das Vollbild um.

## Ordner

| Ordner | Inhalt |
|---|---|
| `code/` | Programm: `physik`, `grafik`, `spiel` (Ablauf, Eingabe), `oberflaeche` (Menü, Knöpfe, Regler), `spielstand` (Fortschritt, Export und Import), `daten` (lädt Level und Fahrzeuge) |
| `levels/` | Level als JSON |
| `fahrzeuge/` | Fahrzeuge als JSON: Form, Räder, Fahrwerte, 3D-Modell |
| `musik/` | Ein Ordner pro Song, MIDI-Spuren im Unterordner `midi` |
| `soundeffekte/` | Soundeffekte, kommen in Phase 3 |
| `tests/` | Automatische Tests und die Aufzeichnungen, die beweisen, dass jedes Level schaffbar ist |
| `dokumentation/` | Beschreibung des Level- und Fahrzeugformats und des Spielstands |

## Befehle

- `npm install` einmalig, danach `npm run dev` zum Entwickeln
- `npm run build` baut das ganze Spiel in eine Datei: `dist/kippgefahr.html`
- `npm test` prüft Physik und Schaffbarkeit aller Level
- `npm run aufzeichnen` sucht neue Beweisfahrten, nötig nach Änderungen an Levels, Fahrwerten oder Physik
