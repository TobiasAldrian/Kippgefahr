export interface Note {
  /** Beginn und Länge in Viertelnoten. */
  start: number;
  length: number;
  pitch: number;
  /** 0 bis 1 */
  velocity: number;
}

/** Liest alle Noten einer Standard-MIDI-Datei. Tempo und Takte stehen in der lied.json. */
export function readMidi(bytes: Uint8Array): Note[] {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.getUint32(0) !== 0x4d546864) throw new Error('Keine MIDI-Datei');
  const ticksPerBeat = data.getUint16(12);
  const notes: Note[] = [];
  let at = 8 + data.getUint32(4);
  while (at + 8 <= bytes.length) {
    const end = at + 8 + data.getUint32(at + 4);
    if (data.getUint32(at) === 0x4d54726b) readTrack(bytes.subarray(at + 8, end), ticksPerBeat, notes);
    at = end;
  }
  return notes.sort((a, b) => a.start - b.start);
}

function readTrack(bytes: Uint8Array, ticksPerBeat: number, notes: Note[]): void {
  const held = new Map<number, { tick: number; velocity: number }>();
  let at = 0;
  let tick = 0;
  let status = 0;
  const number = () => {
    let value = 0;
    let byte: number;
    do {
      byte = bytes[at++];
      value = value * 128 + (byte & 127);
    } while (byte & 128);
    return value;
  };
  while (at < bytes.length) {
    tick += number();
    // Ohne neues Statusbyte gilt das vorherige weiter.
    if (bytes[at] & 128) status = bytes[at++];
    if (status === 0xff) at++;
    if (status >= 0xf0) {
      const length = number();
      at += length;
      continue;
    }
    const kind = status >> 4;
    const pitch = bytes[at++];
    const velocity = kind === 0xc || kind === 0xd ? 0 : bytes[at++];
    if (kind !== 0x8 && kind !== 0x9) continue;
    const key = (status & 15) * 128 + pitch;
    const open = held.get(key);
    if (open) {
      notes.push({
        start: open.tick / ticksPerBeat,
        length: (tick - open.tick) / ticksPerBeat,
        pitch,
        velocity: open.velocity / 127,
      });
      held.delete(key);
    }
    if (kind === 0x9 && velocity > 0) held.set(key, { tick, velocity });
  }
}
