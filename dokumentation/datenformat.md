# Datenformat

Längen in Metern, Winkel in Grad gegen den Uhrzeigersinn, x nach rechts, y nach oben. Die genauen Typen stehen in `code/physik/typen.ts`.

## Level (`levels/*.json`)

| Feld | Bedeutung |
|---|---|
| `id` | wie der Dateiname ohne `.json` |
| `name`, `hint` | Anzeigename und Tipp beim Start |
| `vehicle` | `id` des Fahrzeugs |
| `theme` | Aussehen: `wiese` oder `baustelle` |
| `start`, `goal` | Startpunkt des Fahrzeugs, Ziel auf Bodenhöhe |
| `killY` | darunter gilt das Fahrzeug als abgestürzt |
| `ground` | Bodenstücke mit `surface` (`gras`, `erde`, `beton`) und `points` |
| `objects` | siehe unten |
| `checkpoints`, `stars` | ab Phase 3 |

Bodenpunkte `[x, y]` werden zu einer glatten Bahn verbunden. `[x, y, "ecke"]` bleibt eine scharfe Kante. Zwischen zwei Bodenstücken ist ein Loch.

Objekte (`x`, `y` ist immer die Mitte):

- `block`: feste Rampe oder Mauer mit `w`, `h`, `angle`
- `kiste`: lose Kiste mit `w`, `h`, `mass`
- `wippe`: `length`, `maxAngle`, `startAngle`
- `bruecke`: Hängebrücke `from` bis `to` mit Anzahl `planks`

## Fahrzeug (`fahrzeuge/*.json`)

- `body`: konvexe Umrisse für die Kollision, gegen den Uhrzeigersinn
- `wheels`: Position, Größe, Masse und `drive` (Anteil am Antrieb, 0 = rollt nur mit)
- `drive`: die Fahrwerte, die auch die Regler im Spiel ändern
- `crashSpeed`: Aufprall in m/s, ab dem das Fahrzeug zerbricht
- `model`: Klötzchen als `[x, y, z, Breite, Höhe, Tiefe, Farbe]`
