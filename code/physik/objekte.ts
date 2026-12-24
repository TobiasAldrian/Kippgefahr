import { Box, Chain, RevoluteJoint, Vec2, type Body, type World } from './planck';
import { smoothGround } from './bodenform';
import { buildCargo } from './objekt-ladung';
import { buildLift } from './objekt-aufzug';
import { buildBreakingBridge } from './objekt-bruchbruecke';
import { buildGate } from './objekt-durchfahrt';
import { buildMotorSeesaw } from './objekt-motorwippe';
import { buildScrap, buildTire } from './objekt-schrott';
import { buildGongGate } from './objekt-tor';
import type { GroundPiece, LevelData, LevelObject, SurfaceType, Vec } from './typen';

export const GROUND_DEPTH = 14;
export const PLANK_THICKNESS = 0.22;
export const SEESAW_THICKNESS = 0.3;

/** Kollisionsgruppen: Brückenbretter berühren nur Loses, also Fahrzeuge und Kisten. */
export const CATEGORY_PLANK = 0x0002;
export const CATEGORY_LOOSE = 0x0004;

/** Reibung der Böden. Am Reifen wirkt die Wurzel aus Boden mal Reifenwert. */
export const SURFACE_FRICTION: Record<SurfaceType, number> = {
  gras: 1,
  erde: 1,
  beton: 1,
  asphalt: 1,
  sand: 1,
  eis: 0.03,
  schnee: 0.5,
  manege: 1,
  fels: 1,
};

/** Ein sichtbarer Körper: was die Grafik zeichnen muss und wo er sich gerade befindet. */
export interface Part {
  body: Body;
  kind: LevelObject['type'];
  w: number;
  h: number;
  /** Farbe oder Variante, falls es die Objektart in mehreren Ausführungen gibt. */
  look?: string;
  /** Bewegt angetriebene Teile. Wird vor jedem Physikschritt mit der Schrittnummer aufgerufen. */
  update?(step: number): void;
  /** Bricht gleich ab. Die Grafik lässt das Teil dann zittern. */
  cracked?: boolean;
}

/** Liegt oder steht gerade etwas Bewegliches auf diesem Körper? */
export function isLoaded(body: Body): boolean {
  for (let edge = body.getContactList(); edge; edge = edge.next ?? null) {
    if (edge.contact.isTouching() && edge.other?.isDynamic()) return true;
  }
  return false;
}

export const rad = (deg: number) => (deg * Math.PI) / 180;

export function buildGround(world: World, piece: GroundPiece): Vec[] {
  const line = smoothGround(piece.points);
  const first = line[0];
  const last = line[line.length - 1];
  const outline: Vec[] = [[first[0], first[1] - GROUND_DEPTH], ...line, [last[0], last[1] - GROUND_DEPTH]];
  world.createBody().createFixture({
    shape: new Chain(outline.map(([x, y]) => new Vec2(x, y))),
    friction: SURFACE_FRICTION[piece.surface],
  });
  return line;
}

export function buildObjects(world: World, level: LevelData): Part[] {
  return level.objects.flatMap((o) => buildObject(world, o, level));
}

function buildObject(world: World, o: LevelObject, level: LevelData): Part[] {
  switch (o.type) {
    case 'block': {
      const body = world.createBody({ position: new Vec2(o.x, o.y), angle: rad(o.angle ?? 0) });
      body.createFixture({ shape: new Box(o.w / 2, o.h / 2), friction: 1 });
      return [{ body, kind: 'block', w: o.w, h: o.h, look: o.look }];
    }
    case 'kiste': {
      const body = world.createBody({ type: 'dynamic', position: new Vec2(o.x, o.y), angle: rad(o.angle ?? 0) });
      body.createFixture({
        shape: new Box(o.w / 2, o.h / 2),
        density: (o.mass ?? 1) / (o.w * o.h),
        friction: 0.6,
        filterCategoryBits: CATEGORY_LOOSE,
      });
      return [{ body, kind: 'kiste', w: o.w, h: o.h }];
    }
    case 'wippe': {
      const pivot = new Vec2(o.x, o.y);
      const base = world.createBody({ position: pivot });
      const body = world.createBody({
        type: 'dynamic',
        position: pivot,
        angle: rad(o.startAngle ?? 0),
        angularDamping: 0.8,
      });
      body.createFixture({
        shape: new Box(o.length / 2, SEESAW_THICKNESS / 2),
        density: 5 / (o.length * SEESAW_THICKNESS),
        friction: 1,
      });
      world.createJoint(
        new RevoluteJoint({
          bodyA: base,
          bodyB: body,
          localAnchorA: new Vec2(0, 0),
          localAnchorB: new Vec2(0, 0),
          referenceAngle: 0,
          enableLimit: true,
          lowerAngle: -rad(o.maxAngle),
          upperAngle: rad(o.maxAngle),
        }),
      );
      return [{ body, kind: 'wippe', w: o.length, h: SEESAW_THICKNESS }];
    }
    case 'bruecke':
      return buildBridge(world, o);
    case 'schrott':
      return [buildScrap(world, o)];
    case 'durchfahrt':
      return [buildGate(world, o)];
    case 'reifen':
      return [buildTire(world, o)];
    case 'motorwippe':
      return [buildMotorSeesaw(world, o)];
    case 'ladung':
      return [buildCargo(world, o, level.start)];
    case 'bruchbruecke':
      return buildBreakingBridge(world, o);
    case 'aufzug':
      return [buildLift(world, o)];
    case 'tor':
      return buildGongGate(world, o);
    case 'wechsel':
      return [{ body: world.createBody({ position: new Vec2(o.x, o.y) }), kind: 'wechsel', w: 5, h: 4, look: o.vehicle }];
  }
}

function buildBridge(world: World, o: Extract<LevelObject, { type: 'bruecke' }>): Part[] {
  const [x0, y0] = o.from;
  const [x1, y1] = o.to;
  const dx = (x1 - x0) / o.planks;
  const dy = (y1 - y0) / o.planks;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  // Die Oberkante der Bretter schließt mit dem Boden ab.
  const drop = PLANK_THICKNESS / 2;
  const parts: Part[] = [];
  let previous = world.createBody({ position: new Vec2(x0, y0 - drop) });
  const end = world.createBody({ position: new Vec2(x1, y1 - drop) });
  for (let i = 0; i < o.planks; i++) {
    const body = world.createBody({
      type: 'dynamic',
      position: new Vec2(x0 + dx * (i + 0.5), y0 + dy * (i + 0.5) - drop),
      angle,
      angularDamping: 1.5,
      linearDamping: 0.2,
    });
    body.createFixture({
      shape: new Box(length / 2, PLANK_THICKNESS / 2),
      density: 1.2 / (length * PLANK_THICKNESS),
      friction: 1,
      // Bretter stoßen nicht aneinander und nicht an die Bodenkante.
      filterCategoryBits: CATEGORY_PLANK,
      filterMaskBits: CATEGORY_LOOSE,
    });
    world.createJoint(new RevoluteJoint({}, previous, body, new Vec2(x0 + dx * i, y0 + dy * i - drop)));
    parts.push({ body, kind: 'bruecke', w: length, h: PLANK_THICKNESS });
    previous = body;
  }
  world.createJoint(new RevoluteJoint({}, previous, end, new Vec2(x1, y1 - drop)));
  return parts;
}
