import { rad, SEESAW_THICKNESS, type Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import { STEPS_PER_SECOND } from './simulation';
import type { LevelObject } from './typen';

/** Wippe, die ein Motor gleichmäßig auf und ab schwenkt. Ihre Lage hängt nur von der Schrittnummer ab. */
export function buildMotorSeesaw(world: World, o: Extract<LevelObject, { type: 'motorwippe' }>): Part {
  const angleAt = (step: number) =>
    rad(o.maxAngle) * Math.sin(2 * Math.PI * (step / (o.period * STEPS_PER_SECOND) + (o.phase ?? 0)));
  const body = world.createBody({ type: 'kinematic', position: new Vec2(o.x, o.y), angle: angleAt(0) });
  body.createFixture({ shape: new Box(o.length / 2, SEESAW_THICKNESS / 2), friction: 1 });
  return {
    body,
    kind: 'motorwippe',
    w: o.length,
    h: SEESAW_THICKNESS,
    // Als Geschwindigkeit statt als Sprung, damit Räder darauf mitgenommen werden.
    update: (step) => body.setAngularVelocity((angleAt(step + 1) - body.getAngle()) * STEPS_PER_SECOND),
  };
}
