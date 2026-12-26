import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import { buildModel } from './kloetzchen';

/** Obst-Greifer am Mast hinter der Straße, der ein Stück Ladung festhält. Der Nullpunkt ist die Mitte der Ladung. */
export function dispenserGeometry({ w, h }: Part): BufferGeometry {
  const reach = w / 2 + 0.12;
  const top = h / 2 + 0.2;
  return buildModel([
    [0, top + 0.35, -0.2, w + 0.9, 0.7, 1.8, '#3fae49'],
    [0, top + 0.35, 0.72, w * 0.7, 0.36, 0.08, '#ffffff'],
    [0, top + 0.35, 0.76, w * 0.3, 0.2, 0.08, '#e8413b'],
    [0, top + 0.78, -0.2, w + 1.2, 0.18, 2.1, '#2b7d38'],
    [-reach, 0.1, 0, 0.14, h * 0.7, 0.5, '#5c6675'],
    [reach, 0.1, 0, 0.14, h * 0.7, 0.5, '#5c6675'],
    [0, top + 0.2, -2.4, 0.4, 0.4, 3, '#5c6675'],
    [0, top - 9.6, -3.8, 0.44, 20, 0.44, '#5c6675'],
  ]);
}
