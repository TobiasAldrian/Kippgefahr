import { CATEGORY_LOOSE, rad } from './objekte';
import { Circle, RevoluteJoint, Vec2, type Body, type World } from './planck';
import type { VehicleData } from './typen';

/** Zusätzliche Kollisionsgruppe der Abrissbirne, damit nur sie einen Gong auslösen kann. */
export const CATEGORY_WRECKING_BALL = 0x0008;

/**
 * Abrissbirne am Ausleger. Der Körper sitzt in der Auslegerspitze, die Kugel hängt starr darunter:
 * Das schwingt wie ein Seil, bleibt aber auch bei harten Schlägen stabil.
 */
export function buildWreckingBall(world: World, crane: NonNullable<VehicleData['crane']>, chassis: Body): Body {
  const tip = chassis.getWorldPoint(new Vec2(crane.x, crane.y));
  const body = world.createBody({ type: 'dynamic', position: tip, bullet: true, angularDamping: 0.12 });
  body.createFixture({
    shape: new Circle(new Vec2(0, -crane.length), crane.radius),
    density: crane.mass / (Math.PI * crane.radius * crane.radius),
    friction: 0.2,
    restitution: 0.1,
    filterGroupIndex: -1,
    filterCategoryBits: CATEGORY_LOOSE | CATEGORY_WRECKING_BALL,
  });
  world.createJoint(
    new RevoluteJoint(
      { enableLimit: true, lowerAngle: rad(crane.minAngle), upperAngle: rad(crane.maxAngle) },
      chassis,
      body,
      tip,
    ),
  );
  return body;
}

/** Hält ein Einrad ungefähr aufrecht. Jenseits von "limit" Grad wächst die Hilfe nicht mehr, dann gewinnt die Schwerkraft. */
export function balanceAcceleration(balance: NonNullable<VehicleData['balance']>, angle: number, spin: number): number {
  const limit = rad(balance.limit);
  const lean = Math.max(-limit, Math.min(limit, angle));
  return -balance.strength * lean - balance.damping * spin;
}
