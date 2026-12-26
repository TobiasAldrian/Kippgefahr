import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { levels, vehicleById } from '../code/daten/katalog';
import { inputAt, type Recording } from '../code/physik/aufzeichnung';
import { Simulation } from '../code/physik/simulation';
import { DriveWatcher, type DriveEvent } from '../code/spiel/ereignisse';
import { renderTones } from '../code/ton/klang';
import { OVERLAP, positionAfter, songTimes, type SongData } from '../code/ton/lied';
import { readMidi, type Note } from '../code/werkzeuge/midi';
import { checkNotes, renderSong, TRACKS, type Track } from '../code/werkzeuge/platzhalter';
import { EFFECTS } from '../soundeffekte/effekte';

const RATE = 22050;
const recordings = import.meta.glob<Recording>('./aufzeichnungen/*.json', { eager: true, import: 'default' });

const songs = readdirSync('musik', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name: folder }) => {
    const name = folder.replace(/^\d+-/, '');
    const data = JSON.parse(readFileSync(`musik/${folder}/lied.json`, 'utf8')) as SongData;
    return { name, data, recording: `musik/${folder}/${name}-spiel.mp3` };
  });

test.each(songs)('Song $name hat eine Spielfassung', ({ recording }) => {
  expect(existsSync(recording)).toBe(true);
});

describe('Platzhalter', () => {
  const song: SongData = { format: 1, title: 'Probe', bpm: 120, introBars: 1, loopBars: 2, themes: [] };
  const beats = (song.introBars + song.loopBars) * 4;
  // Tonleiter in Achteln, die sich im Loop nicht wiederholt.
  const scale: Note[] = Array.from({ length: beats * 2 }, (_, i) => ({ start: i / 2, length: 0.5, pitch: 48 + i, velocity: 0.8 }));
  const notes = Object.fromEntries(TRACKS.map((track) => [track, scale])) as Record<Track, Note[]>;

  test('geht nahtlos in die Schleife', () => {
    const samples = renderSong(song, notes, RATE);
    const { loopStart, loopEnd } = songTimes(song);
    expect(samples.length / RATE).toBeGreaterThan(loopEnd);
    // Nach dem Rücksprung muss genau das kommen, was ohne Sprung gekommen wäre.
    const length = Math.floor((OVERLAP - 0.13) * RATE);
    const start = Math.round(loopStart * RATE);
    const end = Math.round(loopEnd * RATE);
    let difference = 0;
    let level = 0;
    for (let i = 0; i < length; i++) {
      difference += (samples[start + i] - samples[end + i]) ** 2;
      level += samples[start + i] ** 2;
    }
    expect(level).toBeGreaterThan(0);
    expect(difference / level).toBeLessThan(0.05);
  });

  test('erkennt überlappende Töne und Töne nach dem Ende', () => {
    expect(() => checkNotes(song, 'p1-lead', scale)).not.toThrow();
    expect(() => checkNotes(song, 'p1-lead', [{ ...scale[0], length: 1 }, scale[1]])).toThrow('zu lang');
    expect(() => checkNotes(song, 'p1-lead', [{ ...scale[0], start: beats }])).toThrow('zu lang');
  });

  test('liest Noten aus einer MIDI-Datei', () => {
    // Zwei Viertel C4 und D4, das zweite ohne neues Statusbyte und mit Anschlag 0 beendet.
    const track = [0, 0x90, 60, 127, 96, 60, 0, 0, 62, 127, 96, 62, 0, 0, 0xff, 0x2f, 0];
    const bytes = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, track.length, ...track];
    expect(readMidi(new Uint8Array(bytes))).toEqual([
      { start: 0, length: 1, pitch: 60, velocity: 1 },
      { start: 1, length: 1, pitch: 62, velocity: 1 },
    ]);
  });
});

test('jede Umgebung hat genau einen Song', () => {
  const themes = songs.flatMap((song) => song.data.themes);
  expect(new Set(themes).size).toBe(themes.length);
  for (const level of levels) expect(themes).toContain(level.theme);
});

test('nach einem Neuaufbau der Tonausgabe geht der Song an der richtigen Stelle weiter', () => {
  const times = songTimes(songs[0].data);
  expect(positionAfter(times, 10)).toBe(10);
  expect(positionAfter(times, times.loopEnd + 5)).toBeCloseTo(times.loopStart + 5, 6);
  expect(positionAfter(times, times.loopEnd + 3 * times.loop + 5)).toBeCloseTo(times.loopStart + 5, 6);
});

test.each(Object.entries(EFFECTS))('Effekt %s ist hörbar und übersteuert nicht', (_name, tones) => {
  const peak = renderTones(tones, RATE).reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  expect(peak).toBeGreaterThan(0.1);
  expect(peak).toBeLessThan(1.3);
});

describe('Ereignisse der Fahrt', () => {
  const events = new Map(
    levels.map((level) => {
      const recording = recordings[`./aufzeichnungen/${level.id}.json`];
      const vehicle = vehicleById(level.vehicle);
      const sim = new Simulation(level, vehicle, vehicle.drive, vehicleById);
      const found: (DriveEvent & { step: number })[] = [];
      const watcher = new DriveWatcher(sim, (event) => found.push({ ...event, step: sim.steps }));
      while (sim.status === 'faehrt' && sim.steps < 30000) {
        sim.step(inputAt(recording, sim.steps));
        watcher.afterStep();
      }
      return [level.id, { found, sim, recording }] as const;
    }),
  );
  const count = (id: string, kind: DriveEvent['kind']) => events.get(id)!.found.filter((e) => e.kind === kind).length;

  test('das Beobachten ändert die Fahrt nicht', () => {
    for (const { sim, recording } of events.values()) expect(sim.time).toBeCloseTo(recording.time, 2);
  });

  test('jede Spielerei ist zu hören', () => {
    expect(count('level-01-lueckenbuesser', 'plumps')).toBe(3);
    expect(count('level-02-platz-da', 'klappe')).toBe(1);
    expect(count('level-03-melonen-express', 'spender')).toBe(3);
    expect(count('level-04-raupenbus', 'platte')).toBeGreaterThan(0);
    expect(count('level-06-kanonenclown', 'kanone')).toBe(3);
    expect(count('level-07-dominotag', 'gong')).toBeGreaterThan(0);
    expect(count('level-07-dominotag', 'tor')).toBe(1);
    expect(count('level-07-dominotag', 'domino')).toBeGreaterThan(3);
    expect(count('level-08-eine-kugel-zu-viel', 'grollen')).toBe(1);
    expect(count('level-08-eine-kugel-zu-viel', 'riss')).toBeGreaterThan(0);
    expect(count('level-08-eine-kugel-zu-viel', 'einsturz')).toBeGreaterThan(0);
    // Zwei Kisten, zweimal der untere Deckel, vier Kisten unter der Brücke und der letzte Deckel.
    expect(count('level-09-kurze-lunte', 'explosion')).toBeGreaterThanOrEqual(9);
    expect(count('level-10-alles-auf-einmal', 'sprung')).toBe(4);
    expect(count('level-10-alles-auf-einmal', 'looping')).toBe(2);
    expect(count('level-10-alles-auf-einmal', 'wechsel')).toBe(2);
  });

  test('Rollen und Rutschen rattert nicht: höchstens acht Stöße pro Sekunde', () => {
    for (const [id, { found }] of events) {
      const bumps = found.filter(({ kind }) => kind === 'landung' || kind === 'aufprall');
      bumps.forEach((event, i) => {
        const later = bumps[i + 8];
        if (later) expect(later.step - event.step, id).toBeGreaterThan(120);
      });
    }
  });
});
