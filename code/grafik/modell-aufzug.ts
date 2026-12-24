import type { BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { LevelObject, ModelBox } from '../physik/typen';
import { buildModel, type BoxBatch } from './kloetzchen';

/** Plattform mit Warnstreifen und Antriebskasten darunter. */
export function liftGeometry({ w, h }: Part): BufferGeometry {
  const boxes: ModelBox[] = [[0, 0, 0, w, h, 3, '#5c6675'], [0, h / 2 - 0.02, 0, w - 0.3, 0.08, 2.7, '#8b97a6']];
  const n = Math.max(4, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) boxes.push([-w / 2 + (w / n) * (i + 0.5), 0, 1.5, w / n, h * 0.8, 0.12, i % 2 ? '#39404d' : '#ffc928']);
  boxes.push([0, -h, 0, w * 0.4, h, 1.6, '#39404d'], [0, -h, 0.82, 0.3, 0.2, 0.1, '#ff5a36']);
  return buildModel(boxes);
}

/** Feste Schiene hinter der Plattform, damit man den Weg schon vorher sieht. */
export function addLiftRail(batch: BoxBatch, o: Extract<LevelObject, { type: 'aufzug' }>): void {
  const [tx, ty] = o.to;
  const length = Math.hypot(tx - o.x, ty - o.y);
  const angle = Math.atan2(ty - o.y, tx - o.x);
  const z = -1.9;
  batch.add((o.x + tx) / 2, (o.y + ty) / 2, z, length + 0.8, 0.24, 0.24, '#8b97a6', angle);
  for (const [x, y] of [[o.x, o.y], [tx, ty]]) batch.add(x, y, z, 0.7, 0.7, 0.36, '#e8413b');
  const teeth = Math.floor(length / 0.8);
  for (let i = 1; i < teeth; i++) {
    const t = i / teeth;
    batch.add(o.x + (tx - o.x) * t, o.y + (ty - o.y) * t, z + 0.14, 0.14, 0.4, 0.1, '#ffc928', angle);
  }
}
