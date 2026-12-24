import { SphereGeometry, type BufferGeometry } from 'three';
import type { VehicleData } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';

/** Kette und Kugel, aufgehängt im Ursprung. */
export function wreckingBallGeometry({ length, radius }: NonNullable<VehicleData['crane']>): BufferGeometry {
  const rope = length - radius;
  const links = Math.round(rope / 0.16);
  const ball = paint(new SphereGeometry(radius, 14, 10).translate(0, -length, 0), '#3a3f4b');
  return buildModel(
    [
      ...Array.from({ length: links }, (_, i): [number, number, number, number, number, number, string] => {
        const wide = i % 2 === 0;
        return [0, (-rope * (i + 0.5)) / links, 0, wide ? 0.16 : 0.07, rope / links + 0.05, wide ? 0.07 : 0.16, '#8b97a6'];
      }),
      [0, -rope - 0.02, 0, 0.3, 0.2, 0.3, '#ffb52e'],
      [0, -length, radius * 0.93, radius * 0.5, radius * 0.5, 0.1, '#5c6675'],
    ],
    [ball],
  );
}
