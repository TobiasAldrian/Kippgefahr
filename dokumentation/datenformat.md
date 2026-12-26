# Datenformat

Längen in Metern, Winkel in Grad gegen den Uhrzeigersinn, x nach rechts, y nach oben. Die genauen Typen stehen in `code/physik/typen.ts`.

## Level (`levels/*.json`)

| Feld | Bedeutung |
|---|---|
| `id` | wie der Dateiname ohne `.json` |
| `name`, `hint` | Anzeigename und Tipp beim Start |
| `vehicle` | `id` des Fahrzeugs |
| `theme` | Aussehen, siehe `Theme` in `typen.ts` (je eine Datei `code/grafik/deko-*.ts`) |
| `start`, `goal` | Startpunkt des Fahrzeugs, Ziel auf Bodenhöhe |
| `killY` | darunter gilt das Fahrzeug als abgestürzt |
| `ground` | Bodenstücke mit `surface` (siehe `SurfaceType` in `typen.ts`) und `points` |
| `objects` | siehe unten |
| `checkpoints`, `stars` | ab Phase 3 |

Bodenpunkte `[x, y]` werden zu einer glatten Bahn verbunden. `[x, y, "ecke"]` bleibt eine scharfe Kante. Zwischen zwei Bodenstücken ist ein Loch.

Objekte (`x`, `y` ist immer die Mitte):

- `block`: feste Rampe oder Mauer mit `w`, `h`, `angle`
- `kiste`: lose Kiste mit `w`, `h`, `mass`. `look`: `kiste`, `heu` (Ballen, rutscht gut), `ziegel` und `eis` (Mauersteine, die nach dem Zerschlagen nicht mehr stören), `domino` (steht hinter der Fahrbahn, nur die Abrissbirne trifft ihn)
- `wippe`: `length`, `maxAngle`, `startAngle`
- `bruecke`: Hängebrücke `from` bis `to` mit Anzahl `planks`
- `bruchbruecke`: Platten `from` bis `to`, die `delay` Sekunden nach der Berührung abstürzen. Mit `chase` läuft der Einsturz ab der ersten Berührung mit so vielen m/s über die ganze Brücke. `look`: `eis` (rutschig), `holz`, `stein`
- `aufzug`: Plattform der Breite `w`, fährt mit `speed` nach `to`. Startet bei Berührung oder pendelt mit `period` Sekunden je Runde von allein
- `tor`: versinkt, sobald die Abrissbirne den Gong bei `gong` trifft
- `wechsel`: Garage auf Bodenhöhe, danach fährt man das Fahrzeug `vehicle`
- `block` mit `look` (`eisblock`, `mauer`, `sandstein`): Überhang mit Warnkante
- `motorwippe`: schwingt von selbst, mit `length`, `maxAngle`, `period` (Sekunden je Schwingung) und `phase` (0 bis 1)
- `schrott`: Autowrack mit `w`, `h`, `angle`, `color`. Fest, mit `mass` lose, mit `hanging` am Kranmagneten
- `reifen`: loser Altreifen mit `radius`, `mass`
- `durchfahrt`: niedriges Tor, `y` ist die Unterkante des Balkens, `ground` die Höhe der Straße
- `ladung`: loses Frachtstück mit `w`, `h`, `mass`, `look` (`kiste`, `fass`, `melone`). `x`, `y` zählen ab dem Startpunkt. Fällt ein Stück herunter, ist das Level verloren
- `grube`: Loch, in das Heuballen und Autowracks genau hineinrutschen, `layers` Stück übereinander. `x`, `y` ist die Mitte der Öffnung
- `klappe`: hochgeklappte Platte mit Scharnier bei `x`, `y`, fällt beim Anstoßen nach rechts und bleibt als Brücke liegen. `length`, `angle` (über 90 lehnt sie sich dem Fahrzeug entgegen), `mass`, `look`: `stahl` oder `domino` (wird von Dominosteinen umgeworfen)
- `trampolin`: Sprungtuch der Breite `w`, wirft alles mit `kick` m/s zurück. `x`, `y` ist die Mitte der Oberkante
- `kanone`: schluckt das Fahrzeug, schwenkt zwischen `from` und `to` Grad (`period` Sekunden je Runde) und feuert beim nächsten Druck auf Gas mit `speed` m/s
- `spender`: Greifer, der ein Stück Ladung fallen lässt, sobald das Fahrzeug die Stelle `trigger` erreicht. `w`, `h`, `mass`, `look` wie bei `ladung`
- `kugel`: Riesenkugel mit `radius`, `mass`. Rollt mit `push` m/s los, sobald das Fahrzeug die Stelle `trigger` erreicht
- `dynamit`: explodiert `fuse` Sekunden nach der Berührung oder nach der Stelle `trigger`, im Umkreis `radius`. Mit `throw` `[x, y]` liegt es unter einem Stahldeckel, wirft das Fahrzeug mit genau diesem Tempo hoch und lädt nach. Dafür eine 1,6 m tiefe und 4 m breite Mulde in den Boden zeichnen
- `brocken`: Fels mit `w`, `h`, den nur Dynamit wegräumt
- `schranke`: Rolltor mit `w`, `h`, offen, solange ein Rad auf der Druckplatte `plate` steht
- `looping`: `x`, `y` ist der tiefste Punkt, dazu `radius`. Braucht etwa 16 m/s bei 4 m Radius

Feste Pfeiler unter Wippen sind eigene Objekte vom Typ `block`.

Die Reibung der Böden steht in `SURFACE_FRICTION` in `code/physik/objekte.ts`. `eis` ist fast glatt, `schnee` etwas rutschig, alle anderen sind griffig.

## Fahrzeug (`fahrzeuge/*.json`)

- `body`: konvexe Umrisse für die Kollision, gegen den Uhrzeigersinn
- `wheels`: Position, Größe, Masse und `drive` (Anteil am Antrieb, 0 = rollt nur mit)
- `drive`: die Fahrwerte, die auch die Regler im Spiel ändern
- `crashSpeed`: Aufprall in m/s, ab dem das Fahrzeug zerbricht
- `track`: Abstand der Räder von der Fahrzeugmitte in der Tiefe, sonst 0,72. Bei 0 gibt es nur ein Rad
- `view`: so viele Meter Strecke sind mindestens zu sehen, sonst 23
- `tippedAngle`: Seitenlage in Grad, ab der es als umgekippt gilt (optional)
- `balance`: Aufricht-Hilfe für das Einrad (optional)
- `crane`: Abrissbirne am Ausleger (optional)
- `rocket`: Raketenantrieb, wirkt auch in der Luft (optional)
- `flight`: Fluglage für die Rakete: Nase bei Gas auf `climb` Grad, `turn` Drehkraft, `drag` Luftwiderstand (optional)
- `trailers`: Anhänger mit eigener Form und eigenen Rädern. `at` ist ihre Mitte, `joint` das Gelenk, beides ab der Mitte des Zugfahrzeugs. `bend` und `sag` begrenzen das Knicken in Grad (optional)
- `model`: Klötzchen als `[x, y, z, Breite, Höhe, Tiefe, Farbe]`
