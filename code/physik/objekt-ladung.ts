import { CATEGORY_LOOSE, type Part } from './objekte';
import { Box, Circle, Vec2, type Body, type World } from './planck';
import type { LevelObject, Vec } from './typen';

/** So weit darf sich ein Stück vom Fahrzeug entfernen, bevor es als verloren gilt. */
const LOST_DISTANCE = 9;

/** Lose Ladung, die beim Start auf dem Fahrzeug liegt. */
export function buildCargo(world: World, o: Extract<LevelObject, { type: 'ladung' }>, start: Vec): Part {
  const round = o.look === 'fass' || o.look === 'melone';
  const body = world.createBody({
    type: 'dynamic',
    position: new Vec2(start[0] + o.x, start[1] + o.y),
    angularDamping: round ? 1.5 : 0.3,
    bullet: true,
  });
  body.createFixture({
    shape: round ? new Circle(o.w / 2) : new Box(o.w / 2, o.h / 2),
    density: o.mass / (round ? (Math.PI * o.w * o.w) / 4 : o.w * o.h),
    friction: 0.7,
    filterCategoryBits: CATEGORY_LOOSE,
  });
  return { body, kind: 'ladung', w: o.w, h: o.h, look: o.look ?? 'kiste' };
}

/** Verloren ist ein Stück, sobald es etwas Festes berührt, das nicht zum Fahrzeug gehört. */
export function cargoLost(cargo: Part, chassis: Body): boolean {
  if (Vec2.distance(chassis.getPosition(), cargo.body.getPosition()) > LOST_DISTANCE) return true;
  for (let edge = cargo.body.getContactList(); edge; edge = edge.next ?? null) {
    if (edge.contact.isTouching() && edge.other && !edge.other.isDynamic()) return true;
  }
  return false;
}
