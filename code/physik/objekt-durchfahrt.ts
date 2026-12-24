import type { Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

const BEAM_WIDTH = 1.2;
export const BEAM_HEIGHT = 1.3;

/** Niedriges Tor. Nur der Balken ist fest, die Stützen stehen neben der Fahrbahn. */
export function buildGate(world: World, o: Extract<LevelObject, { type: 'durchfahrt' }>): Part {
  const body = world.createBody({ position: new Vec2(o.x, o.y + BEAM_HEIGHT / 2) });
  body.createFixture({ shape: new Box(BEAM_WIDTH / 2, BEAM_HEIGHT / 2), friction: 0.3 });
  // h ist die Gesamthöhe vom Boden bis zur Oberkante, damit die Grafik die Stützen zeichnen kann.
  return { body, kind: 'durchfahrt', w: BEAM_WIDTH, h: o.y + BEAM_HEIGHT - o.ground };
}
