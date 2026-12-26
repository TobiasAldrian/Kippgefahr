import { CATEGORY_LOOSE, isLoaded, type Part } from './objekte';
import { Box, Vec2, type Body, type World } from './planck';
import { STEPS_PER_SECOND, type Simulation } from './simulation';
import type { LevelObject, Vec } from './typen';

export const DYNAMITE_SIZE = { w: 0.9, h: 1.1 };
/** So schnell fliegen Brocken und Kisten direkt neben der Explosion. */
const DEBRIS_SPEED = 17;

/** Stahldeckel, auf dem man sich hochsprengen lässt. Er liegt bündig in der Fahrbahn, die Kiste steht im Schacht darunter. */
export const LID = { w: 4, h: 0.3 };
/** So lange dauert es, bis unter dem Deckel neues Dynamit bereitsteht, in Schritten. */
const RELOAD_STEPS = 240;

type DynamiteData = Extract<LevelObject, { type: 'dynamit' }>;

/** Dynamitkiste mit brennender Lunte, mit "throw" als Schleuder unter einem Stahldeckel. */
export function buildDynamite(world: World, o: DynamiteData): Part {
  return o.throw ? buildLauncher(world, o, o.throw) : buildCrateOfDynamite(world, o);
}

function buildCrateOfDynamite(world: World, o: DynamiteData): Part {
  const body = world.createBody({ position: new Vec2(o.x, o.y) });
  body.createFixture({ shape: new Box(DYNAMITE_SIZE.w / 2, DYNAMITE_SIZE.h / 2), friction: 0.5 });
  const part: Part = { body, kind: 'dynamit', ...DYNAMITE_SIZE, signal: 0 };
  let lit = -1;
  part.update = (step, sim) => {
    if (part.gone) return;
    if (lit < 0) {
      if (isLoaded(body) || (o.trigger !== undefined && sim.vehicle.chassis.getPosition().x >= o.trigger)) lit = step;
      if (lit < 0) return;
      part.cracked = true;
    }
    if (step < lit + Math.round(o.fuse * STEPS_PER_SECOND)) return;
    part.gone = true;
    part.signal = 1;
    body.setActive(false);
    explode(sim, o);
  };
  return part;
}

function buildLauncher(world: World, o: DynamiteData, throwing: Vec): Part {
  const body = world.createBody({ position: new Vec2(o.x, o.y - LID.h / 2) });
  body.createFixture({ shape: new Box(LID.w / 2, LID.h / 2), friction: 1 });
  const part: Part = { body, kind: 'dynamit', ...LID, look: 'deckel', signal: 0 };
  let lit = -1;
  let ready = 0;
  part.update = (step, sim) => {
    if (step < ready) return;
    const p = sim.vehicle.chassis.getPosition();
    const above = Math.abs(p.x - o.x) < LID.w / 2 && p.y > o.y && p.y < o.y + 2.5;
    if (lit < 0) {
      if (!above || !isLoaded(body)) return;
      lit = step;
      part.cracked = true;
    }
    if (step < lit + Math.round(o.fuse * STEPS_PER_SECOND)) return;
    lit = -1;
    ready = step + RELOAD_STEPS;
    part.cracked = false;
    part.signal!++;
    if (!above) return;
    for (const b of sim.vehicle.bodies) {
      b.setLinearVelocity(new Vec2(throwing[0], throwing[1]));
      b.setAngularVelocity(0);
    }
  };
  return part;
}

function explode(sim: Simulation, o: DynamiteData): void {
  const center = new Vec2(o.x, o.y);
  for (const { body, kind } of sim.parts) {
    if (kind !== 'brocken' && !(body.isDynamic() && ['kiste', 'schrott', 'reifen', 'kugel'].includes(kind))) continue;
    const away = Vec2.sub(body.getPosition(), center);
    const distance = away.length();
    if (distance > o.radius) continue;
    if (kind === 'brocken') loosen(body);
    const speed = DEBRIS_SPEED * (1 - (0.6 * distance) / o.radius);
    const scale = speed / Math.max(0.5, distance);
    body.setLinearVelocity(new Vec2(away.x * scale, Math.abs(away.y * scale) + 6));
    body.setAngularVelocity(away.x > 0 ? -7 : 7);
  }
  const { vehicle } = sim;
  if (Vec2.distance(vehicle.chassis.getPosition(), center) > o.radius) return;
  sim.blownUp = true;
}

/** Gesprengte Brocken fliegen durch alles hindurch, damit sie den Weg nicht wieder versperren. */
function loosen(body: Body): void {
  body.setDynamic();
  for (let f = body.getFixtureList(); f; f = f.getNext()) f.setFilterData({ groupIndex: 0, categoryBits: CATEGORY_LOOSE, maskBits: 0 });
}

export function buildRock(world: World, o: Extract<LevelObject, { type: 'brocken' }>): Part {
  const body = world.createBody({ position: new Vec2(o.x, o.y) });
  body.createFixture({ shape: new Box(o.w / 2, o.h / 2), density: 1, friction: 0.8 });
  const part: Part = { body, kind: 'brocken', w: o.w, h: o.h };
  part.update = () => {
    if (body.isDynamic() && body.isActive() && body.getPosition().y < o.y - 30) body.setActive(false);
  };
  return part;
}
