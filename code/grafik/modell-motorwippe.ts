import { CylinderGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

/** Gelb-schwarze Wippe mit großer Nabe, damit man den Motor erkennt. */
export function motorSeesawGeometry({ w, h }: Part): BufferGeometry {
  const boxes: ModelBox[] = [];
  const n = Math.max(2, Math.round(w / 0.9));
  for (let i = 0; i < n; i++) {
    boxes.push([-w / 2 + (w / n) * (i + 0.5), 0, 0, w / n, h, 3, i % 2 ? '#39404d' : '#ffc928']);
  }
  boxes.push([0, 0, 1.56, 0.7, 0.16, 0.3, '#ffffff'], [0, 0, 1.56, 0.16, 0.7, 0.3, '#ffffff']);
  const hub = paint(new CylinderGeometry(0.5, 0.5, 3.2, 12).rotateX(Math.PI / 2), '#e8413b');
  return buildModel(boxes, [hub]);
}
