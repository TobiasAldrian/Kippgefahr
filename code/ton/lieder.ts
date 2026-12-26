import type { Theme } from '../physik/typen';
import type { SongData } from './lied';

const songFiles = import.meta.glob<SongData>('../../musik/*/lied.json', { eager: true, import: 'default' });
const recordings = import.meta.glob<string>('../../musik/*/*-spiel.mp3', { eager: true, query: '?inline', import: 'default' });

export interface SongFiles {
  data: SongData;
  /** Spielfassung als data-URL. */
  recording: string;
}

/** Alle Songs in der Reihenfolge ihrer Ordner. Der erste ist das Hauptthema. */
export const songs: SongFiles[] = Object.keys(songFiles)
  .sort()
  .map((path) => {
    const folder = path.slice(0, path.lastIndexOf('/') + 1);
    const recording = Object.entries(recordings).find(([name]) => name.startsWith(folder))?.[1];
    if (!recording) throw new Error(`${folder} hat keine Spielfassung, siehe dokumentation/musik.md`);
    return { data: songFiles[path], recording };
  });

export const mainSong = songs[0];

export function songFor(theme: Theme): SongFiles {
  return songs.find((song) => song.data.themes.includes(theme)) ?? mainSong;
}

/** Nicht über fetch, das ist bei lokal geöffneten Dateien je nach Browser gesperrt. */
export function decodeDataUrl(url: string): Uint8Array<ArrayBuffer> {
  const text = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
