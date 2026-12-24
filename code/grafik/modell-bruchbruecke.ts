import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

/** Platten, denen man ansieht, dass sie nicht lange halten. */
export function breakingPlateGeometry({ w, h, look }: Part): BufferGeometry {
  if (look === 'eis') return icePlate(w, h);
  if (look === 'holz') return rottenPlank(w, h);
  return stoneSlab(w, h);
}

function icePlate(w: number, h: number): BufferGeometry {
  const top = h / 2;
  const boxes: ModelBox[] = [
    [0, 0, 0, w - 0.06, h, 3.2, '#9fe3f7'],
    [0, top - 0.03, 0, w - 0.16, 0.08, 3.1, '#d5f5ff'],
    [0, -h * 0.75, 0, w * 0.7, h * 0.6, 2.4, '#74c6e6'],
  ];
  // Risse
  for (const [x, z, length, side] of [[-0.2, 0.5, 0.5, 0], [0.1, -0.4, 0.42, 1], [0.24, 0.9, 0.34, 0], [-0.3, -1, 0.3, 1]]) {
    boxes.push([x * w, top + 0.012, z, side ? 0.05 : w * length, 0.02, side ? 1.1 : 0.05, '#5fb4d8']);
  }
  boxes.push([-w * 0.12, 0, 1.6, 0.06, h * 0.9, 0.04, '#5fb4d8'], [w * 0.2, 0, 1.6, 0.05, h * 0.7, 0.04, '#5fb4d8']);
  return buildModel(boxes);
}

function rottenPlank(w: number, h: number): BufferGeometry {
  return buildModel([
    [0, 0, 0.1, w - 0.1, h, 2.9, '#b98352'],
    [w * 0.1, 0, -0.1, w * 0.5, h * 0.9, 3.3, '#a06c40'],
    [-w * 0.2, h / 2, 1.1, 0.12, 0.05, 0.12, '#4c5563'],
    [-w * 0.2, h / 2, -1.1, 0.12, 0.05, 0.12, '#4c5563'],
    [0, -h * 0.8, 1.2, w, h * 0.6, 0.2, '#7a4a22'],
    [0, -h * 0.8, -1.2, w, h * 0.6, 0.2, '#7a4a22'],
  ]);
}

function stoneSlab(w: number, h: number): BufferGeometry {
  return buildModel([
    [0, 0, 0, w - 0.05, h, 3, '#b7a6c9'],
    [0, h / 2 - 0.04, 0, w - 0.2, 0.1, 2.8, '#cfc0dd'],
    [-w * 0.15, -h * 0.62, 0.3, w * 0.55, h * 0.5, 2, '#8f7fa6'],
    [w * 0.2, 0, 1.5, 0.07, h * 0.8, 0.05, '#6f6488'],
    [-w * 0.1, h * 0.1, 1.5, w * 0.35, 0.07, 0.05, '#6f6488'],
  ]);
}
