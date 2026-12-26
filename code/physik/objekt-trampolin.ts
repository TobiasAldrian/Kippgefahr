import { rad, type Part } from './objekte';
import { Box, Vec2, type Body, type World } from './planck';
import type { LevelObject } from './typen';

export const TRAMPOLINE_THICKNESS = 0.3;
/** Kurze Pause, damit ein Sprung nur einmal zählt, in Schritten. */
const PAUSE = 30;

/** Sprungtuch: wirft immer gleich hoch, egal wie schnell man aufkommt. */
export function buildTrampoline(world: World, o: Extract<LevelObject, { type: 'trampolin' }>): Part {
  const angle = rad(o.angle ?? 0);
  const normal = new Vec2(-Math.sin(angle), Math.cos(angle));
  const half = TRAMPOLINE_THICKNESS / 2;
  const body = world.createBody({ position: new Vec2(o.x - normal.x * half, o.y - normal.y * half), angle });
  body.createFixture({ shape: new Box(o.w / 2, half), friction: 1 });
  let quietUntil = 0;

  const bounce = (target: Body) => {
    const v = target.getLinearVelocity();
    const lift = o.kick - (v.x * normal.x + v.y * normal.y);
    target.setLinearVelocity(new Vec2(v.x + normal.x * lift, v.y + normal.y * lift));
  };

  const part: Part = { body, kind: 'trampolin', w: o.w, h: TRAMPOLINE_THICKNESS, signal: 0 };
  part.update = (step, sim) => {
    if (step < quietUntil) return;
    for (let edge = body.getContactList(); edge; edge = edge.next ?? null) {
      if (!edge.contact.isTouching() || !edge.other?.isDynamic()) continue;
      const bodies = sim.vehicle.bodies;
      if (bodies.includes(edge.other)) {
        // Das ganze Fahrzeug springt gemeinsam, sonst reißt es die Räder ab.
        bodies.forEach(bounce);
        sim.vehicle.chassis.setAngularVelocity(sim.vehicle.chassis.getAngularVelocity() * 0.3);
      } else {
        bounce(edge.other);
      }
      part.signal!++;
      quietUntil = step + PAUSE;
      return;
    }
  };
  return part;
}
