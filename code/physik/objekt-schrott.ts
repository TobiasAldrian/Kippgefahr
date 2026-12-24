import { CATEGORY_LOOSE, rad, type Part } from './objekte';
import { Circle, Polygon, Vec2, type World } from './planck';
import type { LevelObject } from './typen';

/** Autowrack mit abgeschrägten Ecken, damit große Räder daran hochklettern können. */
export function buildScrap(world: World, o: Extract<LevelObject, { type: 'schrott' }>): Part {
  const loose = o.mass !== undefined;
  const body = world.createBody({
    type: loose ? 'dynamic' : 'static',
    position: new Vec2(o.x, o.y),
    angle: rad(o.angle ?? 0),
  });
  const x = o.w / 2;
  const y = o.h / 2;
  const cut = Math.min(0.18, o.h / 4);
  const outline = [
    [-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut],
    [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut],
  ];
  body.createFixture({
    shape: new Polygon(outline.map(([px, py]) => new Vec2(px, py))),
    density: (o.mass ?? 0) / (o.w * o.h),
    friction: 0.9,
    filterCategoryBits: loose ? CATEGORY_LOOSE : undefined,
  });
  return { body, kind: 'schrott', w: o.w, h: o.h, look: `${o.color ?? '#5b8fd6'}${o.hanging ? ' hanging' : ''}` };
}

export function buildTire(world: World, o: Extract<LevelObject, { type: 'reifen' }>): Part {
  const body = world.createBody({ type: 'dynamic', position: new Vec2(o.x, o.y), angularDamping: 0.6 });
  body.createFixture({
    shape: new Circle(o.radius),
    density: (o.mass ?? 0.6) / (Math.PI * o.radius * o.radius),
    friction: 0.9,
    restitution: 0.25,
    filterCategoryBits: CATEGORY_LOOSE,
  });
  return { body, kind: 'reifen', w: 2 * o.radius, h: 2 * o.radius };
}
