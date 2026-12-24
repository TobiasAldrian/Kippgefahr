/**
 * Macht aus Intro und Loop (OGG oder WAV aus FL Studio) die Spielfassung "<song>-spiel.mp3".
 * MP3 läuft in jedem Browser, auch auf älteren iPhones. Aufruf: npm run musik (braucht ffmpeg).
 *
 * Aufbau der Spielfassung: Intro, Loop, dann noch einmal der Anfang des Loops. So klingt der Übergang
 * auch dann nahtlos, wenn ein Browser beim Dekodieren etwas Stille vorne anfügt, siehe code/ton/lied.ts.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MUSIC = join(dirname(fileURLToPath(import.meta.url)), '../../musik');
const OVERLAP_SECONDS = 0.25;
const TOLERANCE_SECONDS = 0.002;

for (const folder of readdirSync(MUSIC, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const name = folder.name.replace(/^\d+-/, '');
  const base = join(MUSIC, folder.name, name);
  const find = (part) => ['wav', 'ogg'].map((type) => `${base}-${part}.${type}`).find((path) => existsSync(path));
  const intro = find('intro');
  const loop = find('loop');
  if (!intro || !loop) {
    console.log(`${name}: noch kein Intro und Loop, im Spiel läuft der Platzhalter aus den MIDIs`);
    continue;
  }
  const song = JSON.parse(readFileSync(join(MUSIC, folder.name, 'lied.json'), 'utf8'));
  const bar = (4 * 60) / song.bpm;
  checkLength(intro, song.introBars * bar);
  checkLength(loop, song.loopBars * bar);
  const target = `${base}-spiel.mp3`;
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', intro, '-i', loop,
    '-filter_complex', `[1:a]asplit[a][b];[b]atrim=0:${OVERLAP_SECONDS}[c];[0:a][a][c]concat=n=3:v=0:a=1[out]`,
    '-map', '[out]', '-map_metadata', '1:s:a:0', '-c:a', 'libmp3lame', '-b:a', '160k', '-ar', '44100', target,
  ]);
  console.log(`${name}: ${target} geschrieben`);
}

function checkLength(path, expected) {
  const args = ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', path];
  const seconds = Number(execFileSync('ffprobe', args, { encoding: 'utf8' }));
  if (Math.abs(seconds - expected) > TOLERANCE_SECONDS) {
    throw new Error(`${path} ist ${seconds} s lang, laut lied.json müssten es ${expected} s sein. Tempo und Takte prüfen.`);
  }
}
