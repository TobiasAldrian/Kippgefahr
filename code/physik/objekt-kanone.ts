import { rad, type Part } from './objekte';
import { Vec2, type World } from './planck';
import { STEPS_PER_SECOND, type Simulation } from './simulation';
import type { LevelObject } from './typen';

export const CANNON_LENGTH = 3.4;
/** So weit sitzt das Fahrzeug vorn im Rohr: Der Kopf schaut heraus. */
const SEAT = 2.1;
const REACH = { back: 0.3, front: 2.5, height: 2.6 };

/** Zirkuskanone: schluckt das Fahrzeug, schwenkt und feuert auf Knopfdruck. */
export function buildCannon(world: World, o: Extract<LevelObject, { type: 'kanone' }>): Part[] {
  const pivot = new Vec2(o.x, o.y);
  const body = world.createBody({ type: 'kinematic', position: pivot, angle: rad(o.from) });
  const part: Part = { body, kind: 'kanone', w: CANNON_LENGTH, h: 1.9, signal: 0 };
  let loadedAt = -1;
  let released = false;

  /** Setzt das ganze Fahrzeug um, die Räder bleiben dabei an ihrem Platz. */
  const place = (sim: Simulation, distance: number, tilt: number, speed: number) => {
    const angle = body.getAngle();
    const dir = new Vec2(Math.cos(angle), Math.sin(angle));
    const { vehicle } = sim;
    const x = pivot.x + dir.x * distance;
    const y = pivot.y + dir.y * distance;
    vehicle.chassis.setTransform(new Vec2(x, y), tilt);
    vehicle.data.wheels.forEach((w, i) => {
      const cos = Math.cos(tilt);
      const sin = Math.sin(tilt);
      vehicle.wheels[i].body.setTransform(new Vec2(x + w.x * cos - w.y * sin, y + w.x * sin + w.y * cos), tilt);
    });
    for (const b of vehicle.bodies) {
      b.setLinearVelocity(new Vec2(dir.x * speed, dir.y * speed));
      b.setAngularVelocity(0);
    }
  };

  part.update = (step, sim, input) => {
    if (part.signal) return;
    const { vehicle } = sim;
    if (loadedAt < 0) {
      const p = vehicle.chassis.getPosition();
      if (sim.status !== 'faehrt' || p.x < o.x - REACH.back || p.x > o.x + REACH.front || Math.abs(p.y - o.y) > REACH.height) return;
      loadedAt = step;
      vehicle.loaded = true;
      for (const b of vehicle.bodies) b.setActive(false);
    }
    // Schwenkt erst, wenn jemand drin sitzt, damit die Bewegung immer gleich beginnt.
    const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * (step - loadedAt)) / (o.period * STEPS_PER_SECOND));
    body.setTransform(pivot, rad(o.from + (o.to - o.from) * wave));
    if (released && input.gas) {
      part.signal = 1;
      vehicle.loaded = false;
      for (const b of vehicle.bodies) b.setActive(true);
      place(sim, CANNON_LENGTH, 0, o.speed);
      return;
    }
    released ||= !input.gas;
    place(sim, SEAT, body.getAngle() - Math.PI / 2, 0);
  };
  const carriage: Part = { body: world.createBody({ position: pivot }), kind: 'kanone', w: part.w, h: part.h, look: 'gestell' };
  return [part, carriage];
}
