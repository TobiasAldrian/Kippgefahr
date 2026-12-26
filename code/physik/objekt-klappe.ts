import { CATEGORY_DOMINO, CATEGORY_LOOSE, CATEGORY_PLANK, DOMINO_DEPTH, rad, type Part } from './objekte';
import { Box, RevoluteJoint, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

export const FLAP_THICKNESS = 0.4;

/** Hochgeklappte Platte: einmal umgestoßen, liegt sie für immer als Brücke. */
export function buildFlap(world: World, o: Extract<LevelObject, { type: 'klappe' }>): Part {
  const hinge = new Vec2(o.x, o.y);
  const base = world.createBody({ position: hinge });
  const body = world.createBody({ type: 'dynamic', position: hinge, angle: rad(o.angle), bullet: true });
  // Der Körper sitzt im Scharnier. Liegt die Platte, schließt ihre Oberkante mit dem Boden ab.
  const domino = o.look === 'domino';
  const fixture = body.createFixture({
    shape: new Box(o.length / 2, FLAP_THICKNESS / 2, new Vec2(o.length / 2, -FLAP_THICKNESS / 2), 0),
    density: o.mass / (o.length * FLAP_THICKNESS),
    friction: 1,
    filterCategoryBits: CATEGORY_PLANK,
    // Der Riesen-Domino steht hinter der Fahrbahn und trägt erst, wenn er liegt.
    filterMaskBits: domino ? CATEGORY_DOMINO : CATEGORY_LOOSE,
  });
  world.createJoint(
    new RevoluteJoint({
      bodyA: base,
      bodyB: body,
      localAnchorA: new Vec2(0, 0),
      localAnchorB: new Vec2(0, 0),
      referenceAngle: 0,
      enableLimit: true,
      lowerAngle: 0,
      upperAngle: rad(o.angle),
    }),
  );
  const part: Part = { body, kind: 'klappe', w: o.length, h: FLAP_THICKNESS, look: o.look, signal: 0 };
  if (domino) part.depth = DOMINO_DEPTH;
  part.update = () => {
    if (part.signal) return;
    if (domino) part.depth = DOMINO_DEPTH * Math.min(1, body.getAngle() / rad(80));
    if (body.getAngle() > 0.02) return;
    part.signal = 1;
    fixture.setFilterData({ groupIndex: 0, categoryBits: CATEGORY_PLANK, maskBits: CATEGORY_LOOSE });
    // Liegt fest, damit auch schwere Fahrzeuge sie nicht mehr durchbiegen.
    body.setStatic();
    body.setTransform(hinge, 0);
  };
  return part;
}
