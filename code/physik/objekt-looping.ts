import type { Part } from './objekte';
import { Chain, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

const SEGMENTS = 40;

/**
 * Looping aus zwei Halbkreisen. Von der Seite gesehen kreuzt die Ausfahrt die Einfahrt, deshalb ist immer nur
 * die Hälfte fest, die das Fahrzeug gerade braucht: erst die rechte, ab der Höhe auch die linke, zum Schluss keine von beiden im Weg.
 */
export function buildLoop(world: World, o: Extract<LevelObject, { type: 'looping' }>): Part {
  const arc = (side: 1 | -1) => {
    const body = world.createBody({ position: new Vec2(o.x, o.y + o.radius) });
    const points = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const a = (Math.PI * i) / SEGMENTS;
      return new Vec2(side * Math.sin(a) * o.radius, -Math.cos(a) * o.radius);
    });
    body.createFixture({ shape: new Chain(points), friction: 1 });
    return body;
  };
  const right = arc(1);
  const left = arc(-1);
  left.setActive(false);
  const part: Part = { body: right, kind: 'looping', w: 2 * o.radius, h: 2 * o.radius, signal: 0 };
  const show = (rightOn: boolean, leftOn: boolean) => {
    if (right.isActive() !== rightOn) right.setActive(rightOn);
    if (left.isActive() !== leftOn) left.setActive(leftOn);
  };
  part.update = (_step, sim) => {
    const p = sim.vehicle.chassis.getPosition();
    const dx = p.x - o.x;
    const dy = p.y - (o.y + o.radius);
    // Wieder vor dem Looping: alles auf Anfang.
    if (dx < -o.radius - 1) return show(true, false);
    if (dx > o.radius + 1) return;
    if (dx > 0 && dy > 0.2 * o.radius) show(true, true);
    if (dx < 0 && dy < 0.3 * o.radius && left.isActive()) {
      if (right.isActive()) part.signal!++;
      show(false, true);
    }
  };
  return part;
}
