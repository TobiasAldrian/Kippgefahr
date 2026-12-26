import { CylinderGeometry, type BufferGeometry } from 'three';
import type { Part } from '../physik/objekte';
import type { ModelBox, WheelData } from '../physik/typen';
import { buildModel, paint } from './kloetzchen';
import { liftGeometry } from './modell-aufzug';
import { breakingPlateGeometry } from './modell-bruchbruecke';
import { cargoGeometry } from './modell-ladung';
import { gateGeometry } from './modell-durchfahrt';
import { dynamiteGeometry, rockGeometry } from './modell-dynamit';
import { cannonGeometry } from './modell-kanone';
import { crateGeometry } from './modell-kiste';
import { flapGeometry } from './modell-klappe';
import { ballGeometry } from './modell-kugel';
import { loopGeometry } from './modell-looping';
import { plateGateGeometry } from './modell-schranke';
import { dispenserGeometry } from './modell-spender';
import { trampolineGeometry } from './modell-trampolin';
import { overhangGeometry } from './modell-ueberhang';
import { motorSeesawGeometry } from './modell-motorwippe';
import { scrapGeometry, tireGeometry } from './modell-schrott';
import { gongGateGeometry } from './modell-tor';
import { garageGeometry } from './modell-wechsel';

export function wheelGeometry(wheel: WheelData): BufferGeometry {
  const { radius: r, width: w } = wheel;
  const tire = paint(new CylinderGeometry(r, r, w, 16).rotateX(Math.PI / 2), '#2b2f3a');
  const rim = paint(new CylinderGeometry(r * 0.62, r * 0.62, w + 0.04, 8).rotateX(Math.PI / 2), '#eef2f6');
  // Kreuz und bunte Kappe, damit man die Drehung sieht.
  const cross: ModelBox[] = [
    [0, 0, 0, r * 1.1, r * 0.22, w + 0.1, '#8b97a6'],
    [0, 0, 0, r * 0.22, r * 1.1, w + 0.1, '#8b97a6'],
    [0, 0, 0, r * 0.34, r * 0.34, w + 0.16, '#ffd23f'],
  ];
  return buildModel(cross, [tire, rim]);
}

/** null heißt: Dieses Teil ist unsichtbar. */
export function partGeometry(part: Part): BufferGeometry | null {
  const { w, h } = part;
  switch (part.kind) {
    case 'kiste':
      return crateGeometry(part);
    case 'wippe': {
      const boxes: ModelBox[] = [];
      const n = Math.max(2, Math.round(w));
      for (let i = 0; i < n; i++) {
        boxes.push([-w / 2 + (w / n) * (i + 0.5), 0, 0, w / n, h, 3, i % 2 ? '#ffffff' : '#e8413b']);
      }
      boxes.push([0, -h * 0.6, 0, 0.9, 0.35, 2.4, '#5c6675']);
      return buildModel(boxes);
    }
    case 'bruecke':
      return buildModel([
        [0, 0, 0, w - 0.05, h, 3, '#c98d4a'],
        [0, h * 0.6, 1.38, w, 0.1, 0.12, '#7a4a22'],
        [0, h * 0.6, -1.38, w, 0.1, 0.12, '#7a4a22'],
      ]);
    case 'block':
      if (part.look) return overhangGeometry(part);
      return buildModel([[0, 0, 0, w, h, 3, '#aeb9c6']]);
    case 'schrott':
      return scrapGeometry(part);
    case 'durchfahrt':
      return gateGeometry(part);
    case 'reifen':
      return tireGeometry(part);
    case 'motorwippe':
      return motorSeesawGeometry(part);
    case 'ladung':
      return cargoGeometry(part);
    case 'bruchbruecke':
      return breakingPlateGeometry(part);
    case 'aufzug':
      return liftGeometry(part);
    case 'tor':
      return gongGateGeometry(part);
    case 'wechsel':
      return garageGeometry();
    case 'grube':
      return null;
    case 'kugel':
      return ballGeometry(part);
    case 'klappe':
      return flapGeometry(part);
    case 'trampolin':
      return trampolineGeometry(part);
    case 'kanone':
      return cannonGeometry(part);
    case 'spender':
      return dispenserGeometry(part);
    case 'dynamit':
      return dynamiteGeometry(part);
    case 'brocken':
      return rockGeometry(part);
    case 'schranke':
      return plateGateGeometry(part);
    case 'looping':
      return loopGeometry(part);
  }
}
