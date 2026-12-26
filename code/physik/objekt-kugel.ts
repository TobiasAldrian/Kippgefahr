import { CATEGORY_BALL, type Part } from './objekte';
import { Circle, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

/** So lange muss eine Kugel in einem Loch ruhen, bis sie festklemmt, in Schritten. */
const STUCK_STEPS = 12;

/** Heuballen zum Schieben oder Riesenschneeball, der dem Fahrzeug hinterherrollt. */
export function buildBall(world: World, o: Extract<LevelObject, { type: 'kugel' }>): Part {
  const body = world.createBody({
    type: o.trigger === undefined ? 'dynamic' : 'static',
    position: new Vec2(o.x, o.y),
    angularDamping: 0.15,
    bullet: true,
  });
  body.createFixture({
    shape: new Circle(o.radius),
    density: o.mass / (Math.PI * o.radius * o.radius),
    friction: 0.7,
    restitution: 0.05,
    filterCategoryBits: CATEGORY_BALL,
  });
  const part: Part = { body, kind: 'kugel', w: 2 * o.radius, h: 2 * o.radius, look: o.look, signal: 0 };
  let calm = 0;
  part.update = (_step, sim) => {
    if (body.isStatic()) {
      if (part.stuck || sim.vehicle.chassis.getPosition().x < (o.trigger ?? 0)) return;
      body.setDynamic();
      body.setLinearVelocity(new Vec2(o.push ?? 0, 0));
      body.setAngularVelocity(-(o.push ?? 0) / o.radius);
      part.signal!++;
      return;
    }
    // In einem Loch gelandet: klemmt fest und trägt.
    const fallen = body.getPosition().y < o.y - o.radius;
    calm = fallen && body.getLinearVelocity().length() < 0.4 ? calm + 1 : 0;
    if (calm < STUCK_STEPS) return;
    body.setStatic();
    part.stuck = true;
    part.signal!++;
  };
  return part;
}
