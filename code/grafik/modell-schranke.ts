import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

/** Rolltor und die rote Druckplatte, die es öffnet. */
export function plateGateGeometry({ w, h, look }: Part): BufferGeometry {
  if (look === 'platte') {
    return buildModel([
      [0, -0.02, 0, w + 0.5, 0.08, 3, '#4c5563'],
      [0, 0.05, 0, w, 0.12, 2.6, '#ff3b30'],
      [0, 0.11, 0, w * 0.4, 0.04, 1, '#ffffff'],
    ]);
  }
  const boxes: ModelBox[] = [[0, 0, 0, w * 0.7, h, 3.2, '#8fa0b3']];
  const slats = Math.round(h / 0.5);
  for (let i = 0; i < slats; i++) boxes.push([0, -h / 2 + (h / slats) * (i + 0.5), 0, w, (h / slats) * 0.7, 3.3, i === 0 ? '#ff3b30' : i % 2 ? '#a9b8c8' : '#9aabbd']);
  return buildModel(boxes);
}
