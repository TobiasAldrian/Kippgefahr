import type { BufferGeometry } from 'three';
import type { ModelBox } from '../physik/typen';
import { buildModel } from './kloetzchen';

/** Offene Garage zum Durchfahren, vorne frei, damit man das neue Fahrzeug sofort sieht. */
export function garageGeometry(): BufferGeometry {
  const boxes: ModelBox[] = [
    [0, 1.7, -2, 5, 3.6, 0.3, '#3fb6c9'],
    [0, 3.55, -0.6, 5.4, 0.3, 3.4, '#ffffff'],
    [0, 3.55, 1.14, 5.5, 0.44, 0.2, '#ff5a36'],
    [0, 4.25, -0.6, 2.6, 1.1, 0.4, '#2b2f3a'],
  ];
  for (const x of [-2.5, 2.5]) boxes.push([x, 1.7, -1.9, 0.34, 3.6, 0.34, '#ffffff']);
  // Zwei Pfeile im Kreis: hier wird getauscht.
  for (const s of [-1, 1]) {
    boxes.push([0, 4.25 + s * 0.22, -0.36, 1.4, 0.14, 0.08, '#ffd23f']);
    boxes.push([s * 0.62, 4.25 + s * 0.22 + 0.12, -0.36, 0.16, 0.16, 0.08, '#ffd23f'], [s * 0.62, 4.25 + s * 0.22 - 0.12, -0.36, 0.16, 0.16, 0.08, '#ffd23f']);
  }
  for (let i = 0; i < 5; i++) boxes.push([-1.8 + i * 0.9, 1.9, -1.82, 0.5, 0.5, 0.06, i % 2 ? '#ffffff' : '#2f9fb2']);
  return buildModel(boxes);
}
