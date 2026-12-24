import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { levels, vehicleById } from '../code/daten/katalog';
import { inputAt, type Recording } from '../code/physik/aufzeichnung';
import { Simulation } from '../code/physik/simulation';
import { DriveWatcher, type DriveEvent } from '../code/spiel/ereignisse';
import { renderTones } from '../code/ton/klang';
import { OVERLAP, positionAfter, renderSong, songTimes, TRACKS, type SongData, type Track } from '../code/ton/lied';
import { readMidi } from '../code/ton/midi';
import { EFFECTS } from '../soundeffekte/effekte';

const RATE = 22050;
const recordings = import.meta.glob<Recording>('./aufzeichnungen/*.json', { eager: true, import: 'default' });

const songs = readdirSync('musik', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name: folder }) => {
    const name = folder.replace(/^\d+-/, '');
    const midi = Object.fromEntries(
      TRACKS.map((track) => [track, new Uint8Array(readFileSync(`musik/${folder}/midi/${name}-${track}.mid`))]),
    ) as Record<Track, Uint8Array>;
    return { name, data: JSON.parse(readFileSync(`musik/${folder}/lied.json`, 'utf8')) as SongData, midi };
  });

describe.each(songs)('Song $name', ({ data, midi }) => {
  const beats = (data.introBars + data.loopBars) * 4;

  test('hat vier einstimmige Spuren, die genau in die Takte passen', () => {
    for (const track of TRACKS) {
      const notes = readMidi(midi[track]);
      expect(notes.length).toBeGreaterThan(50);
      // Die letzte Snare eines Wirbels darf in den nächsten Takt klingen, so ist es in Lantern Peak.
      const spill = track === 'noise-drums' ? 0.25 : 0;
      notes.forEach((note, i) => {
        expect(note.start + note.length).toBeLessThanOrEqual((notes[i + 1]?.start ?? beats) + spill);
      });
    }
  });

  test('geht als Platzhalter nahtlos in die Schleife', async () => {
    const samples = await renderSong(data, midi, RATE);
    const { loopStart, loopEnd } = songTimes(data);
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

  test('Gong, Tor, Eis, Aufzug und Garage werden gemeldet', () => {
    expect(count('level-07-abrissbirne', 'gong')).toBeGreaterThanOrEqual(3);
    expect(count('level-07-abrissbirne', 'tor')).toBe(3);
    expect(count('level-08-duennes-eis', 'riss')).toBeGreaterThan(0);
    expect(count('level-08-duennes-eis', 'einsturz')).toBeGreaterThan(0);
    expect(count('level-09-tief-im-stollen', 'aufzug')).toBeGreaterThan(0);
    expect(count('level-10-das-grosse-finale', 'wechsel')).toBe(4);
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
