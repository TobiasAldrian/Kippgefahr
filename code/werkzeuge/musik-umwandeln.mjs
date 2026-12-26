/**
 * Macht aus Intro und Loop (OGG oder WAV aus FL Studio) die Spielfassung "<song>-spiel.mp3".
 * Fehlen sie, entsteht aus den MIDI-Spuren ein Platzhalter. Die MIDIs liegen nur auf dem eigenen Rechner, nie im Repo.
 * MP3 läuft in jedem Browser, auch auf älteren iPhones. Aufruf: npm run musik (braucht ffmpeg).
 *
 * Aufbau der Spielfassung: Intro, Loop, dann noch einmal der Anfang des Loops. So klingt der Übergang
 * auch dann nahtlos, wenn ein Browser beim Dekodieren etwas Stille vorne anfügt, siehe code/ton/lied.ts.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const HERE = dirname(fileURLToPath(import.meta.url));
const MUSIC = join(HERE, '../../musik');
const OVERLAP_SECONDS = 0.25;
const TOLERANCE_SECONDS = 0.002;
const SAMPLE_RATE = 44100;

const load = async (file) => (await runnerImport(join(HERE, file), { configFile: false })).module;
const { TRACKS, checkNotes, renderSong } = await load('platzhalter.ts');
const { readMidi } = await load('midi.ts');

for (const folder of readdirSync(MUSIC, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const name = folder.name.replace(/^\d+-/, '');
  const base = join(MUSIC, folder.name, name);
  const find = (part) => ['wav', 'ogg'].map((type) => `${base}-${part}.${type}`).find((path) => existsSync(path));
  const intro = find('intro');
  const loop = find('loop');
  const song = JSON.parse(readFileSync(join(MUSIC, folder.name, 'lied.json'), 'utf8'));
  const target = `${base}-spiel.mp3`;
  if (!intro || !loop) {
    writePlaceholder(song, join(MUSIC, folder.name, 'midi', name), target);
    continue;
  }
  const bar = (4 * 60) / song.bpm;
  checkLength(intro, song.introBars * bar);
  checkLength(loop, song.loopBars * bar);
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', intro, '-i', loop,
    '-filter_complex', `[1:a]asplit[a][b];[b]atrim=0:${OVERLAP_SECONDS}[c];[0:a][a][c]concat=n=3:v=0:a=1[out]`,
    '-map', '[out]', '-map_metadata', '1:s:a:0', '-c:a', 'libmp3lame', '-b:a', '160k', '-ar', String(SAMPLE_RATE), target,
  ]);
  console.log(`${name}: ${target} geschrieben`);
}

function writePlaceholder(song, midiBase, target) {
  const files = TRACKS.map((track) => `${midiBase}-${track}.mid`);
  if (!files.every((file) => existsSync(file))) {
    console.log(`${song.title}: weder Intro und Loop noch MIDI-Spuren da, die vorhandene Spielfassung bleibt`);
    return;
  }
  const notes = Object.fromEntries(TRACKS.map((track, i) => [track, readMidi(readFileSync(files[i]))]));
  for (const track of TRACKS) checkNotes(song, track, notes[track]);
  const samples = renderSong(song, notes, SAMPLE_RATE);
  execFileSync(
    'ffmpeg',
    [
      '-v', 'error', '-y', '-f', 'f32le', '-ar', String(SAMPLE_RATE), '-ac', '1', '-i', 'pipe:0',
      // Browser schneiden beim Dekodieren alles über Vollausschlag ab, deshalb Spitzen vorher sanft begrenzen.
      '-af', 'alimiter=limit=0.8:attack=5:release=50:level=false:latency=true',
      '-metadata', `title=${song.title} (Platzhalter)`, '-c:a', 'libmp3lame', '-b:a', '96k', target,
    ],
    { input: Buffer.from(samples.buffer) },
  );
  console.log(`${song.title}: Platzhalter ${target} geschrieben`);
}

function checkLength(path, expected) {
  const args = ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', path];
  const seconds = Number(execFileSync('ffprobe', args, { encoding: 'utf8' }));
  if (Math.abs(seconds - expected) > TOLERANCE_SECONDS) {
    throw new Error(`${path} ist ${seconds} s lang, laut lied.json müssten es ${expected} s sein. Tempo und Takte prüfen.`);
  }
}
