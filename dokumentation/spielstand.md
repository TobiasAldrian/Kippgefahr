# Spielstand

Liegt im Browser unter dem Schlüssel `kippgefahr-spielstand`, doppelt in IndexedDB und localStorage: Bei einer lokal geöffneten Datei liest Chromium localStorage nach dem Laden manchmal leer. Beim Laden und vor jedem Speichern werden beide Stände zusammengeführt. Die exportierte Datei `kippgefahr-spielstand-JJJJ-MM-TT.json` hat genau denselben Inhalt.

```json
{
  "game": "kippgefahr",
  "format": 1,
  "levels": {
    "level-01-lueckenbuesser": { "done": true, "best": 20.76, "attempts": 5 }
  }
}
```

- Schlüssel ist die `id` des Levels. Wer eine `id` ändert, verliert den Fortschritt dieses Levels.
- `best` ist die Bestzeit in Sekunden, `null` ohne gewertete Fahrt.
- Ein Versuch zählt ab der ersten Eingabe.
- Fahrten mit verstellten Fahrwerten schalten das nächste Level frei, zählen aber nicht als Bestzeit.
- Offen sind das erste Level, jedes geschaffte und jedes direkt nach einem geschafften.
- Import: Pro Level bleibt das Bessere aus beiden Ständen (geschafft, schnellere Zeit, mehr Versuche).

Die Fahrgefühl-Regler liegen getrennt davon unter `kippgefahr-fahrwerte`, nach Fahrzeug sortiert und nur mit den geänderten Werten.

Die Lautstärke liegt ebenfalls getrennt unter `kippgefahr-lautstaerke`, zum Beispiel `{"music":7,"effects":8}`, in Stufen von 0 bis 10. Beides gehört nicht zum Export.
