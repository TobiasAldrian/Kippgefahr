import { createCargo } from './objekt-ladung';
import type { Part } from './objekte';
import { Vec2, type World } from './planck';
import type { LevelObject } from './typen';

/** Automat über der Strecke, der ein Stück Ladung fallen lässt. Man muss es mit der Ladefläche fangen. */
export function buildDispenser(world: World, o: Extract<LevelObject, { type: 'spender' }>): Part[] {
  const cargo = createCargo(world, o, false);
  const housing: Part = { body: world.createBody({ position: new Vec2(o.x, o.y) }), kind: 'spender', w: o.w, h: o.h, signal: 0 };
  housing.update = (_step, sim) => {
    if (housing.signal || sim.vehicle.chassis.getPosition().x < o.trigger) return;
    housing.signal = 1;
    cargo.body.setDynamic();
  };
  return [housing, cargo];
}
