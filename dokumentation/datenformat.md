# Datenformat

Längen in Metern, Winkel in Grad gegen den Uhrzeigersinn, x nach rechts, y nach oben. Die genauen Typen stehen in `code/physik/typen.ts`.

## Level (`levels/*.json`)

| Feld | Bedeutung |
|---|---|
| `id` | wie der Dateiname ohne `.json` |
| `name`, `hint` | Anzeigename und Tipp beim Start |
| `vehicle` | `id` des Fahrzeugs |
| `theme` | Aussehen, siehe `Theme` in `typen.ts` |
| `start`, `goal` | Startpunkt des Fahrzeugs, Ziel auf Bodenhöhe |
| `killY` | darunter gilt das Fahrzeug als abgestürzt |
| `ground` | Bodenstücke mit `surface` (siehe `SurfaceType` in `typen.ts`) und `points` |
| `objects` | siehe unten |
| `checkpoints`, `stars` | ab Phase 3 |

Bodenpunkte `[x, y]` werden zu einer glatten Bahn verbunden. `[x, y, "ecke"]` bleibt eine scharfe Kante. Zwischen zwei Bodenstücken ist ein Loch.

Objekte (`x`, `y` ist immer die Mitte):

- `block`: feste Rampe oder Mauer mit `w`, `h`, `angle`
- `kiste`: lose Kiste mit `w`, `h`, `mass`
- `wippe`: `length`, `maxAngle`, `startAngle`
- `bruecke`: Hängebrücke `from` bis `to` mit Anzahl `planks`
- `bruchbruecke`: Platten `from` bis `to`, die `delay` Sekunden nach der Berührung abstürzen. Mit `chase` läuft der Einsturz ab der ersten Berührung mit so vielen m/s über die ganze Brücke. `look`: `eis` (rutschig), `holz`, `stein`
- `aufzug`: Plattform der Breite `w`, fährt mit `speed` nach `to`. Startet bei Berührung oder pendelt mit `period` Sekunden je Runde von allein
- `tor`: versinkt, sobald die Abrissbirne den Gong bei `gong` trifft
- `wechsel`: Garage auf Bodenhöhe, danach fährt man das Fahrzeug `vehicle`
- `block` mit `look` (`eisblock`, `mauer`): Überhang mit Warnkante

Die Reibung der Böden steht in `SURFACE_FRICTION` in `code/physik/objekte.ts`. `eis` ist fast glatt, `schnee` etwas rutschig, alle anderen sind griffig.

## Fahrzeug (`fahrzeuge/*.json`)

- `body`: konvexe Umrisse für die Kollision, gegen den Uhrzeigersinn
- `wheels`: Position, Größe, Masse und `drive` (Anteil am Antrieb, 0 = rollt nur mit)
- `drive`: die Fahrwerte, die auch die Regler im Spiel ändern
- `crashSpeed`: Aufprall in m/s, ab dem das Fahrzeug zerbricht
- `tippedAngle`: Seitenlage in Grad, ab der es als umgekippt gilt (optional)
- `balance`: Aufricht-Hilfe für das Einrad (optional)
- `crane`: Abrissbirne am Ausleger (optional)
- `rocket`: Raketenantrieb, wirkt auch in der Luft (optional)
- `model`: Klötzchen als `[x, y, z, Breite, Höhe, Tiefe, Farbe]`
