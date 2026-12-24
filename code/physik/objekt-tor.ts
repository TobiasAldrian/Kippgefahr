import { CATEGORY_WRECKING_BALL } from './fahrzeug-zubehoer';
import { isLoaded, type Part } from './objekte';
import { Box, Circle, RevoluteJoint, Vec2, type World } from './planck';
import { STEPS_PER_SECOND } from './simulation';
import type { LevelObject } from './typen';

export const GONG_RADIUS = 0.75;
export const GONG_ROPE = 1.1;
const OPEN_SECONDS = 1.1;

/** Gittertor, das im Boden versinkt, sobald die Abrissbirne den Gong trifft. */
export function buildGongGate(world: World, o: Extract<LevelObject, { type: 'tor' }>): Part[] {
  const gate = world.createBody({ type: 'kinematic', position: new Vec2(o.x, o.y) });
  gate.createFixture({ shape: new Box(o.w / 2, o.h / 2), friction: 0.3 });

  const [gx, gy] = o.gong;
  const hook = world.createBody({ position: new Vec2(gx, gy + GONG_ROPE) });
  const gong = world.createBody({ type: 'dynamic', position: new Vec2(gx, gy), angularDamping: 0.8 });
  gong.createFixture({
    shape: new Circle(GONG_RADIUS),
    density: 0.8,
    restitution: 0.3,
    filterMaskBits: CATEGORY_WRECKING_BALL,
  });
  world.createJoint(new RevoluteJoint({}, hook, gong, hook.getPosition()));

  let opened = -1;
  const drop = o.h + 0.3;
  return [
    {
      body: gate,
      kind: 'tor',
      w: o.w,
      h: o.h,
      look: 'gitter',
      update(step) {
        if (opened < 0 && isLoaded(gong)) opened = step;
        if (opened < 0) return;
        const t = Math.min(1, (step + 1 - opened) / (OPEN_SECONDS * STEPS_PER_SECOND));
        const target = o.y - drop * t * t * (3 - 2 * t);
        gate.setLinearVelocity(new Vec2(0, (target - gate.getPosition().y) * STEPS_PER_SECOND));
      },
    },
    { body: gong, kind: 'tor', w: 2 * GONG_RADIUS, h: 2 * GONG_RADIUS, look: 'gong' },
    { body: hook, kind: 'tor', w: 2.4, h: 0.3, look: 'galgen' },
  ];
}
