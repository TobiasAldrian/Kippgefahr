import { CylinderGeometry, SphereGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

export function cargoGeometry({ w, h, look }: Part): BufferGeometry {
  if (look === 'melone') return melon(w / 2);
  if (look === 'fass') return barrel(w / 2);
  return parcel(w, h);
}

/** Holzkiste mit Zettel, etwas schmaler als die Ladefläche. */
function parcel(w: number, h: number): BufferGeometry {
  const d = 1.2;
  const t = 0.1;
  const boxes: ModelBox[] = [[0, 0, 0, w - 0.05, h - 0.05, d - 0.05, '#f0b768']];
  for (const s of [-1, 1]) {
    boxes.push([0, (s * (h - t)) / 2, 0, w, t, d, '#c07a35'], [(s * (w - t)) / 2, 0, 0, t, h, d, '#c07a35']);
  }
  boxes.push([0, 0, d / 2, w * 0.4, h * 0.3, 0.06, '#ffffff'], [0, 0, d / 2 + 0.02, w * 0.24, h * 0.1, 0.06, '#e8413b']);
  return buildModel(boxes);
}

function barrel(r: number): BufferGeometry {
  const body = paint(new CylinderGeometry(r, r, 1.2, 12).rotateX(Math.PI / 2), '#2f7de1');
  const lid = paint(new CylinderGeometry(r * 0.8, r * 0.8, 1.24, 12).rotateX(Math.PI / 2), '#8fc0f7');
  return buildModel([[0, r * 0.3, 0, r * 0.4, r * 0.4, 1.28, '#ffffff']], [body, lid]);
}

function melon(r: number): BufferGeometry {
  const boxes: ModelBox[] = [];
  const ball = paint(new SphereGeometry(r, 10, 7).rotateX(Math.PI / 2), '#3fae49');
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    boxes.push([Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.8, r * 0.18, r * 0.18, 0.08, '#1f7a35']);
    boxes.push([-Math.cos(a) * r * 0.5, -Math.sin(a) * r * 0.5, r * 0.8, r * 0.18, r * 0.18, 0.08, '#1f7a35']);
  }
  boxes.push([0, 0, r * 0.98, r * 0.24, r * 0.24, 0.1, '#8a5a34']);
  return buildModel(boxes, [ball]);
}
