# Kippgefahr

Ein 2D-Physik-Fahrspiel im bunten Klötzchen-Look für PC, iPhone und iPad. Zwei Eingaben, viele Wege umzukippen.

**Stand:** Phase 3 (erster Teil), zehn Rätsel-Level mit elf Fahrzeugen, Menü mit Bestzeiten und Spielstand, Musik und Soundeffekte.

## Steuerung

| | Gas | Rückwärts / Bremse | Neustart |
|---|---|---|---|
| PC | Pfeil rechts oder D | Pfeil links oder A | R |
| iPhone, iPad | rechte Bildhälfte | linke Bildhälfte | Knopf oben rechts |

In der Luft hebt Gas die Nase und Rückwärts senkt sie. F schaltet am PC das Vollbild um.

## Level

Jedes Level hat eine eigene Idee. Dauer-Vollgas reicht nirgends.

| Nr. | Name | Fahrzeug | Idee |
|---|---|---|---|
| 1 | Lückenbüßer | Kleinwagen | Heuballen in die Löcher schieben |
| 2 | Platz da! | Monstertruck | Hindernisse umwerfen und als Brücke benutzen |
| 3 | Melonen-Express | LKW | Melonen aus der Luft fangen und heil abliefern |
| 4 | Raupenbus | Gelenkbus | Länge ausnutzen: vorn fahren, hinten auf dem Schalter stehen |
| 5 | Rabatt-Rakete | Einkaufswagen | mit der Rakete fliegen, aber nicht zu hoch |
| 6 | Kanonenclown | Einrad | in die Kanone steigen, zielen, abfeuern |
| 7 | Dominotag | Kran-Auto | Dominosteine mit der Abrissbirne umwerfen, der letzte wird zur Brücke |
| 8 | Eine Kugel zu viel | Eisauto | vor der Riesenkugel verstecken, sie räumt den Weg frei |
| 9 | Kurze Lunte | Grubenflitzer | Dynamit anzünden und weglaufen, oder sich hochsprengen lassen |
| 10 | Alles auf einmal | Buggy, Monstertruck, Raketenauto | Trampoline, Kanone, Loopings |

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
- `npm run aufzeichnen` fährt jedes Level nach dem Plan in `tests/werkzeuge/fahrplaene.ts` und speichert die Beweisfahrten neu, nötig nach Änderungen an Levels, Fahrwerten oder Physik
