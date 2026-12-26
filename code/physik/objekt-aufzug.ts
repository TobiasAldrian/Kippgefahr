import { isLoaded, type Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import { STEPS_PER_SECOND } from './simulation';
import type { LevelObject } from './typen';

export const LIFT_THICKNESS = 0.4;
/** Pause, bevor ein belasteter Aufzug losfährt oder ein leerer zurückkehrt, in Schritten. */
const START_PAUSE = 48;
const RETURN_PAUSE = 240;

/** Plattform, die zwischen zwei Punkten fährt: von allein im festen Takt oder sobald jemand darauf steht. */
export function buildLift(world: World, o: Extract<LevelObject, { type: 'aufzug' }>): Part {
  const [tx, ty] = o.to;
  const distance = Math.sqrt((tx - o.x) * (tx - o.x) + (ty - o.y) * (ty - o.y));
  const travel = Math.max(1, Math.round((distance / o.speed) * STEPS_PER_SECOND));
  const body = world.createBody({ type: 'kinematic', position: new Vec2(o.x, o.y), allowSleep: false });
  body.createFixture({ shape: new Box(o.w / 2, LIFT_THICKNESS / 2), friction: 1 });

  const steer = (progress: number) => {
    // Sanft anfahren und sanft halten.
    const s = progress * progress * (3 - 2 * progress);
    const p = body.getPosition();
    // Als Geschwindigkeit statt als Sprung, damit Räder darauf mitgenommen werden.
    body.setLinearVelocity(
      new Vec2((o.x + (tx - o.x) * s - p.x) * STEPS_PER_SECOND, (o.y + (ty - o.y) * s - p.y) * STEPS_PER_SECOND),
    );
  };

  let update: (step: number) => void;
  if (o.period !== undefined) {
    const half = Math.max(travel, Math.round((o.period / 2) * STEPS_PER_SECOND));
    const offset = Math.round((o.phase ?? 0) * 2 * half);
    update = (step) => {
      const t = (step + 1 + offset) % (2 * half);
      const progress = Math.min(1, (t % half) / travel);
      steer(t < half ? progress : 1 - progress);
    };
  } else {
    let position = 0;
    let direction = 0;
    let waited = 0;
    update = () => {
      if (direction === 0) {
        const atStart = position === 0;
        waited = isLoaded(body) === atStart ? waited + 1 : 0;
        if (waited >= (atStart ? START_PAUSE : RETURN_PAUSE)) {
          direction = atStart ? 1 : -1;
          waited = 0;
        }
      } else {
        position = Math.max(0, Math.min(travel, position + direction));
        if (position === 0 || position === travel) direction = 0;
      }
      steer(position / travel);
    };
  }
  return { body, kind: 'aufzug', w: o.w, h: LIFT_THICKNESS, look: o.period === undefined ? 'ruf' : 'pendel', update };
}
