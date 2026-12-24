# Datenformat

Längen in Metern, Winkel in Grad gegen den Uhrzeigersinn, x nach rechts, y nach oben. Die genauen Typen stehen in `code/physik/typen.ts`.

## Level (`levels/*.json`)

| Feld | Bedeutung |
|---|---|
| `id` | wie der Dateiname ohne `.json` |
| `name`, `hint` | Anzeigename und Tipp beim Start |
| `vehicle` | `id` des Fahrzeugs |
| `theme` | Aussehen: `wiese`, `baustelle`, `schrottplatz`, `stadt`, `wueste` (je eine Datei `code/grafik/deko-*.ts`) |
| `start`, `goal` | Startpunkt des Fahrzeugs, Ziel auf Bodenhöhe |
| `killY` | darunter gilt das Fahrzeug als abgestürzt |
| `ground` | Bodenstücke mit `surface` (`gras`, `erde`, `beton`, `asphalt`, `sand`) und `points` |
| `objects` | siehe unten |
| `checkpoints`, `stars` | ab Phase 3 |

Bodenpunkte `[x, y]` werden zu einer glatten Bahn verbunden. `[x, y, "ecke"]` bleibt eine scharfe Kante. Zwischen zwei Bodenstücken ist ein Loch.

Objekte (`x`, `y` ist immer die Mitte):

- `block`: feste Rampe oder Mauer mit `w`, `h`, `angle`
- `kiste`: lose Kiste mit `w`, `h`, `mass`
- `wippe`: `length`, `maxAngle`, `startAngle`
- `bruecke`: Hängebrücke `from` bis `to` mit Anzahl `planks`
- `motorwippe`: schwingt von selbst, mit `length`, `maxAngle`, `period` (Sekunden je Schwingung) und `phase` (0 bis 1)
- `schrott`: Autowrack mit `w`, `h`, `angle`, `color`. Fest, mit `mass` lose, mit `hanging` am Kranmagneten
- `reifen`: loser Altreifen mit `radius`, `mass`
- `durchfahrt`: niedriges Tor, `y` ist die Unterkante des Balkens, `ground` die Höhe der Straße
- `ladung`: loses Frachtstück mit `w`, `h`, `mass`, `look` (`kiste`, `fass`, `melone`). `x`, `y` zählen ab dem Startpunkt. Fällt ein Stück herunter, ist das Level verloren

Feste Pfeiler unter Wippen sind eigene Objekte vom Typ `block`.

## Fahrzeug (`fahrzeuge/*.json`)

- `body`: konvexe Umrisse für die Kollision, gegen den Uhrzeigersinn
- `wheels`: Position, Größe, Masse und `drive` (Anteil am Antrieb, 0 = rollt nur mit)
- `drive`: die Fahrwerte, die auch die Regler im Spiel ändern
- `crashSpeed`: Aufprall in m/s, ab dem das Fahrzeug zerbricht
- `track`: Abstand der Räder von der Fahrzeugmitte in der Tiefe, sonst 0,72. Bei 0 gibt es nur ein Rad
- `view`: so viele Meter Strecke sind mindestens zu sehen, sonst 23
- `model`: Klötzchen als `[x, y, z, Breite, Höhe, Tiefe, Farbe]`
