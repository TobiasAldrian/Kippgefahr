import { decodeDataUrl, type SongFiles } from './lieder';
import { positionAfter, renderSong, songTimes, TRACKS, type Track } from './lied';

const FADE_SECONDS = 0.35;

interface Playing {
  song: SongFiles;
  source: AudioBufferSourceNode;
  volume: GainNode;
  startedAt: number;
}

/** Spielt immer genau einen Song: das Intro einmal, danach den Loop endlos, beides aus einem Puffer. */
export class MusicPlayer {
  private wanted: SongFiles | null = null;
  private playing: Playing | null = null;
  private readonly buffers = new Map<SongFiles, Promise<AudioBuffer>>();
  private context: AudioContext | null = null;
  private target: AudioNode | null = null;

  /** Bindet die Musik an eine (neue) Tonausgabe. Ein laufender Song geht an derselben Stelle weiter. */
  attach(context: AudioContext, target: AudioNode): void {
    const before = this.playing;
    const position = before && this.context ? this.position(before, this.context) : 0;
    before?.source.disconnect();
    this.playing = null;
    this.context = context;
    this.target = target;
    if (this.wanted) void this.start(this.wanted, before?.song === this.wanted ? position : 0);
  }

  /** Läuft der Song schon, spielt er einfach weiter. */
  play(song: SongFiles): void {
    if (song === this.wanted) return;
    this.wanted = song;
    void this.start(song, 0);
  }

  private async start(song: SongFiles, offset: number): Promise<void> {
    const { context, target } = this;
    if (!context || !target) return;
    let buffer: AudioBuffer;
    try {
      buffer = await this.load(song, context);
    } catch (error) {
      this.buffers.delete(song);
      console.warn(`${song.data.title} lässt sich nicht abspielen`, error);
      return;
    }
    // Inzwischen kann ein anderer Song gewünscht oder die Tonausgabe neu sein.
    if (song !== this.wanted || context !== this.context || this.playing?.song === song) return;
    const now = context.currentTime;
    const old = this.playing;
    if (old) {
      old.volume.gain.setValueAtTime(1, now);
      old.volume.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
      old.source.stop(now + FADE_SECONDS);
    }
    const { loopStart, loopEnd } = songTimes(song.data);
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart, loopEnd });
    const volume = new GainNode(context);
    source.connect(volume).connect(target);
    const startedAt = old ? now + FADE_SECONDS : now + 0.02;
    source.start(startedAt, offset);
    this.playing = { song, source, volume, startedAt: startedAt - offset };
  }

  private position(playing: Playing, context: AudioContext): number {
    return positionAfter(songTimes(playing.song.data), Math.max(0, context.currentTime - playing.startedAt));
  }

  private load(song: SongFiles, context: AudioContext): Promise<AudioBuffer> {
    let buffer = this.buffers.get(song);
    if (!buffer) {
      buffer = song.recording ? context.decodeAudioData(decodeDataUrl(song.recording).buffer) : renderPlaceholder(song, context);
      this.buffers.set(song, buffer);
    }
    return buffer;
  }
}

async function renderPlaceholder(song: SongFiles, context: AudioContext): Promise<AudioBuffer> {
  const midi = Object.fromEntries(TRACKS.map((track) => [track, decodeDataUrl(song.midi[track])])) as Record<Track, Uint8Array>;
  const samples = await renderSong(song.data, midi, context.sampleRate, () => new Promise((resolve) => setTimeout(resolve)));
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}
