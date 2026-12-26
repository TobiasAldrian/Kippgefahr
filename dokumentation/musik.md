# Musik

Jeder Song hat einen Ordner `musik/NN-name/`:

| Datei | Inhalt |
|---|---|
| `lied.json` | Titel, Tempo, Takte von Intro und Loop, Umgebungen (`themes`), in denen er läuft |
| `midi/name-p1-lead.mid`, `-p2-harmony`, `-tri-bass`, `-noise-drums` | Die vier Spuren im NES-Stil, nur auf dem eigenen Rechner |
| `name-intro.ogg`, `name-loop.ogg` | Fertige Aufnahme aus FL Studio, auch als WAV möglich |
| `name-spiel.mp3` | Spielfassung, entsteht mit `npm run musik`. Nur sie kommt ins Spiel |

Die MIDI-Spuren sind nicht öffentlich. Sie liegen in den Projektdateien, `.gitignore` hält sie aus dem Repo heraus. Solange es keine Aufnahme gibt, rechnet `npm run musik` aus ihnen einen Platzhalter als MP3. Dafür die Spuren vorher in den Unterordner `midi` legen.

Der erste Song ist das Hauptthema und läuft auch im Menü. Jede Umgebung gehört zu genau einem Song.

## Songs

| Song | Tonart, Tempo | Level | Stand |
|---|---|---|---|
| Lantern Peak | C-Dur, 140 | Menü, 1, 4 | fertig |
| Rust Rumble | e-Moll, 128 | 2, 5 | Platzhalter |
| Tilting Tent | G-Dur, 150 | 3, 6, 7 | Platzhalter |
| Cold Shaft | a-Moll, 112 | 8, 9 | Platzhalter |
| Last Ridge | D-Dur, 160 | 10 | Platzhalter |

Alle sind gebaut wie Lantern Peak: 2 Takte Intro, dann 24 Takte Loop (A, A', B zu je 8 Takten), 4/4. Drums: C3 Bassdrum, E4 Snare, C6 Hi-Hat.

## Vom Platzhalter zum fertigen Song

1. MIDIs in FL Studio fertig machen. Tempo und Taktzahl behalten oder in `lied.json` anpassen.
2. Intro und Loop einzeln exportieren, genau auf die Taktlänge geschnitten.
3. Beide als `name-intro` und `name-loop` in den Ordner des Songs legen, dann `npm run musik`. Stimmt die Länge nicht, meldet das der Befehl.

Die neue Spielfassung ersetzt den Platzhalter.

## Nahtloser Loop

Die Spielfassung enthält Intro, Loop und noch einmal den Anfang des Loops in einer Datei. Die Schleife beginnt kurz nach dem Loop-Anfang und ist exakt einen Loop lang. Dadurch bleibt der Übergang auch dann nahtlos, wenn ein Browser beim Dekodieren Stille vorne anfügt, wie es ältere Safari-Versionen tun.

## iPhone

- Ton startet erst nach der ersten Berührung.
- Im Stumm-Modus bleibt das Spiel stumm, das ist bei Web-Spielen die Vorgabe von iOS.
- Nach App-Wechsel oder Sperren weckt die nächste Eingabe den Ton. Reagiert er nicht, wird die Tonausgabe neu aufgebaut, und der Song geht an derselben Stelle weiter.
