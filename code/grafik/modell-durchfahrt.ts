import type { BufferGeometry } from 'three';
import { BEAM_HEIGHT } from '../physik/objekt-durchfahrt';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

/** Brückenbalken mit rot-weißer Warnkante und schlanken Stützen vorn und hinten. */
export function gateGeometry({ w, h }: Part): BufferGeometry {
  const post = h - BEAM_HEIGHT;
  const postY = -BEAM_HEIGHT / 2 - post / 2;
  const boxes: ModelBox[] = [
    [0, 0.12, 0, w, BEAM_HEIGHT - 0.24, 3.7, '#8b97a6'],
    [0, BEAM_HEIGHT / 2 + 0.08, 0, w + 0.3, 0.18, 3.9, '#c9d2dc'],
    [0, postY, -1.6, 0.5, post, 0.4, '#8b97a6'],
    [0, postY, 1.62, 0.26, post, 0.14, '#8b97a6'],
  ];
  const n = 8;
  for (let i = 0; i < n; i++) {
    boxes.push([0, -BEAM_HEIGHT / 2 + 0.13, -1.85 + (3.7 / n) * (i + 0.5), w + 0.04, 0.26, 3.7 / n, i % 2 ? '#ffffff' : '#e8413b']);
  }
  return buildModel(boxes);
}
