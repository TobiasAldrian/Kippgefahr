import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

export function crateGeometry(part: Part): BufferGeometry {
  if (part.look === 'heu') return hayBale(part);
  if (part.look === 'ziegel') return brick(part);
  if (part.look === 'eis') return iceBlock(part);
  if (part.look === 'domino') return domino(part);
  return woodenCrate(part);
}

function woodenCrate({ w, h }: Part): BufferGeometry {
  const d = 1.2;
  const t = 0.13;
  const boxes: ModelBox[] = [[0, 0, 0, w - 0.06, h - 0.06, d - 0.06, '#d99a52']];
  for (const s of [-1, 1]) {
    boxes.push([0, (s * (h - t)) / 2, 0, w, t, d, '#a96a30'], [(s * (w - t)) / 2, 0, 0, t, h, d, '#a96a30']);
  }
  boxes.push([0, 0, 0, w - t, t, d - 0.01, '#bd7c3c']);
  return buildModel(boxes);
}

/** Heuballen, so breit wie die Straße, damit er ein Loch ganz schließt. */
function hayBale({ w, h }: Part): BufferGeometry {
  const d = 3.3;
  const boxes: ModelBox[] = [
    [0, 0, 0, w - 0.04, h - 0.04, d, '#f2c94f'],
    [0, h / 2 - 0.05, 0, w - 0.2, 0.12, d - 0.2, '#ffdf7a'],
  ];
  // Halme in zwei Tönen auf der Vorderseite.
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + 0.3 + (i * (w - 0.6)) / 8;
    boxes.push([x, ((i * 7) % 5) * 0.14 - 0.28, d / 2, 0.42, 0.07, 0.06, i % 2 ? '#d9a62f' : '#ffe89a']);
  }
  for (const s of [-1, 1]) boxes.push([s * w * 0.24, 0, 0, 0.12, h + 0.04, d + 0.06, '#e8413b']);
  return buildModel(boxes);
}

function brick({ w, h }: Part): BufferGeometry {
  return buildModel([
    [0, 0, 0, w - 0.05, h - 0.05, 3, '#d8613f'],
    [0, h / 2 - 0.06, 0, w - 0.1, 0.1, 2.9, '#ea7f5a'],
    [-w * 0.18, -h * 0.1, 1.5, w * 0.34, h * 0.3, 0.05, '#c24f30'],
  ]);
}

function iceBlock({ w, h }: Part): BufferGeometry {
  return buildModel([
    [0, 0, 0, w - 0.05, h - 0.05, 3, '#a5e4f7'],
    [0, h / 2 - 0.08, 0, w - 0.12, 0.14, 2.9, '#e0f8ff'],
    [-w * 0.2, h * 0.14, 1.5, 0.12, h * 0.42, 0.05, '#ffffff'],
    [-w * 0.05, h * 0.22, 1.5, 0.08, h * 0.24, 0.05, '#ffffff'],
  ]);
}

/** Weißer Dominostein mit Punkten auf der langen, dem Bild zugewandten Seite. */
function domino({ w, h }: Part): BufferGeometry {
  const d = 1.9;
  const boxes: ModelBox[] = [[0, 0, 0, w, h, d, '#fdf8ee'], ...dominoDots(w, h, d / 2, '#2b2f3a')];
  boxes.push([0, 0, d / 2, w * 0.8, 0.08, 0.05, '#e8413b']);
  return buildModel(boxes);
}

/** Oben drei, unten zwei Punkte. */
function dominoDots(w: number, h: number, z: number, color: string): ModelBox[] {
  const size = Math.min(w * 0.4, 0.34);
  return [0.38, 0.25, 0.12, -0.16, -0.34].map((y): ModelBox => [0, y * h, z, size, size, 0.06, color]);
}
