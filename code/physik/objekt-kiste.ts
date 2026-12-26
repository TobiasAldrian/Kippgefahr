import { CATEGORY_WRECKING_BALL } from './fahrzeug-zubehoer';
import { CATEGORY_BALL, CATEGORY_DOMINO, CATEGORY_LOOSE, CATEGORY_PLANK, DOMINO_DEPTH, rad, type Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

/** So lange nach dem Zerschlagen stören Mauersteine Fahrzeuge und Kugeln noch, in Schritten. */
const RUBBLE_STEPS = 50;
const RUBBLE_DISTANCE = 0.5;
/** Boden und alles Feste. */
const CATEGORY_GROUND = 0x0001;
/** Fahrzeugteile haben diese Gruppe, gleiche negative Gruppen stoßen nie aneinander. */
const VEHICLE_GROUP = -1;

/** Lose Kiste, Heuballen, Dominostein oder ein Stein aus einer Mauer. */
export function buildCrate(world: World, o: Extract<LevelObject, { type: 'kiste' }>): Part {
  const look = o.look ?? 'kiste';
  const body = world.createBody({ type: 'dynamic', position: new Vec2(o.x, o.y), angle: rad(o.angle ?? 0) });
  const fixture = body.createFixture({
    shape: new Box(o.w / 2, o.h / 2),
    density: (o.mass ?? 1) / (o.w * o.h),
    // Heu rutscht, damit es sich gut schieben lässt.
    friction: look === 'heu' ? 0.15 : 0.6,
    filterCategoryBits: look === 'domino' ? CATEGORY_DOMINO : CATEGORY_LOOSE,
    filterMaskBits: look === 'domino' ? CATEGORY_GROUND | CATEGORY_DOMINO | CATEGORY_PLANK | CATEGORY_WRECKING_BALL : 0xffff,
  });
  const part: Part = { body, kind: 'kiste', w: o.w, h: o.h, look };
  if (look === 'domino') part.depth = DOMINO_DEPTH;
  if (look !== 'ziegel' && look !== 'eis') return part;

  // Lose Steine sollen fliegen, aber danach nicht die Räder verkeilen.
  let broken = -1;
  part.update = (step) => {
    if (broken < 0 && Vec2.distance(body.getPosition(), new Vec2(o.x, o.y)) > RUBBLE_DISTANCE) broken = step;
    if (broken < 0 || step !== broken + RUBBLE_STEPS) return;
    fixture.setFilterData({ groupIndex: VEHICLE_GROUP, categoryBits: CATEGORY_LOOSE, maskBits: 0xffff & ~CATEGORY_BALL });
  };
  return part;
}
