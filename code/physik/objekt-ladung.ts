import { CATEGORY_LOOSE, type Part } from './objekte';
import { Box, Circle, Vec2, type Body, type World } from './planck';
import type { CargoLook, LevelObject, Vec } from './typen';

/** So weit darf sich ein Stück vom Fahrzeug entfernen, bevor es als verloren gilt. */
const LOST_DISTANCE = 18;

/** Lose Ladung, die beim Start auf dem Fahrzeug liegt. */
export function buildCargo(world: World, o: Extract<LevelObject, { type: 'ladung' }>, start: Vec): Part {
  return createCargo(world, { ...o, x: start[0] + o.x, y: start[1] + o.y }, true);
}

/** Ein Frachtstück an einer festen Stelle im Level. */
export function createCargo(world: World, o: { x: number; y: number; w: number; h: number; mass: number; look?: CargoLook }, loose: boolean): Part {
  const round = o.look === 'fass' || o.look === 'melone';
  const body = world.createBody({
    type: loose ? 'dynamic' : 'static',
    position: new Vec2(o.x, o.y),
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
  // Hängt noch im Automaten.
  if (!cargo.body.isDynamic()) return false;
  if (Vec2.distance(chassis.getPosition(), cargo.body.getPosition()) > LOST_DISTANCE) return true;
  for (let edge = cargo.body.getContactList(); edge; edge = edge.next ?? null) {
    if (edge.contact.isTouching() && edge.other && !edge.other.isDynamic()) return true;
  }
  return false;
}
