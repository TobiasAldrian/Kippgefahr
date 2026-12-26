import type { Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import { STEPS_PER_SECOND, type Simulation } from './simulation';
import type { LevelObject } from './typen';

export const PLATE_WIDTH = 2.4;
/** So lange braucht das Tor nach oben und wieder herunter, in Sekunden. */
const OPEN_SECONDS = 2.2;
const CLOSE_SECONDS = 0.7;

/** Rolltor mit Druckplatte: offen, solange ein Rad auf der Platte steht oder das Fahrzeug darunter ist. */
export function buildPlateGate(world: World, o: Extract<LevelObject, { type: 'schranke' }>): Part[] {
  const [px, py] = o.plate;
  const gate = world.createBody({ type: 'kinematic', position: new Vec2(o.x, o.y) });
  gate.createFixture({ shape: new Box(o.w / 2, o.h / 2), friction: 0.3 });
  const plate: Part = { body: world.createBody({ position: new Vec2(px, py) }), kind: 'schranke', w: PLATE_WIDTH, h: 0.14, look: 'platte', signal: 0 };
  const door: Part = { body: gate, kind: 'schranke', w: o.w, h: o.h, look: 'tor' };
  let open = 0;

  const pressed = ({ vehicle }: Simulation) =>
    vehicle.wheels.some(({ body, radius, grounded }) => {
      const p = body.getPosition();
      return grounded && Math.abs(p.x - px) < PLATE_WIDTH / 2 && Math.abs(p.y - radius - py) < 0.5;
    });
  const occupied = ({ vehicle }: Simulation) => {
    const xs = vehicle.bodies.map((body) => body.getPosition().x);
    return Math.min(...xs) - 2.5 < o.x && Math.max(...xs) + 2.5 > o.x;
  };

  door.update = (_step, sim) => {
    const down = pressed(sim);
    if (down && !plate.cracked) plate.signal!++;
    plate.cracked = down;
    const hold = open >= 1 && occupied(sim);
    const speed = down || hold ? 1 / OPEN_SECONDS : -1 / CLOSE_SECONDS;
    open = Math.max(0, Math.min(1, open + speed / STEPS_PER_SECOND));
    const target = o.y + (o.h + 0.2) * open;
    gate.setLinearVelocity(new Vec2(0, (target - gate.getPosition().y) * STEPS_PER_SECOND));
  };
  return [door, plate];
}
