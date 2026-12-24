import { CylinderGeometry, type BufferGeometry } from 'three';
import { GONG_ROPE } from '../physik/objekt-tor';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

export function gongGateGeometry(part: Part): BufferGeometry {
  if (part.look === 'gong') return gong(part.w / 2);
  if (part.look === 'galgen') return gallows(part);
  return portcullis(part);
}

function portcullis({ w, h }: Part): BufferGeometry {
  const boxes: ModelBox[] = [];
  for (let i = 0; i < 6; i++) boxes.push([0, 0, -1.4 + i * 0.56, w * 0.7, h, 0.2, '#5c6675']);
  const bars = Math.max(2, Math.round(h / 0.9));
  for (let i = 0; i <= bars; i++) boxes.push([0, -h / 2 + 0.1 + (i * (h - 0.2)) / bars, 0, w, 0.2, 3.1, i % 2 ? '#ffc928' : '#e8413b']);
  return buildModel(boxes);
}

/** Zielscheibe am Seil. */
function gong(r: number): BufferGeometry {
  const disc = (radius: number, depth: number, color: string) => paint(new CylinderGeometry(radius, radius, depth, 20).rotateX(Math.PI / 2), color);
  return buildModel(
    [[0, r + (GONG_ROPE - r) / 2, 0, 0.1, GONG_ROPE - r, 0.1, '#4c5563']],
    [disc(r, 0.4, '#ffffff'), disc(r * 0.78, 0.46, '#e8413b'), disc(r * 0.52, 0.52, '#ffffff'), disc(r * 0.26, 0.58, '#e8413b')],
  );
}

/** Aufhängung, die hinter der Fahrbahn aus dem Boden kommt. */
function gallows({ h }: Part): BufferGeometry {
  return buildModel([
    [0, 0, -1, h, h, 2.4, '#ffc928'],
    [0, -5, -2.2, 0.36, 10.3, 0.36, '#ffc928'],
    [0, -0.5, -1.8, 0.22, 0.9, 0.22, '#39404d'],
  ]);
}
