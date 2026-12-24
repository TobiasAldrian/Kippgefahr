import { CATEGORY_LOOSE, CATEGORY_PLANK, isLoaded, SURFACE_FRICTION, type Part } from './objekte';
import { Box, Vec2, type World } from './planck';
import { STEPS_PER_SECOND } from './simulation';
import type { BreakLook, LevelObject } from './typen';

const THICKNESS: Record<BreakLook, number> = { eis: 0.3, holz: 0.24, stein: 0.55 };
/** So weit fallen die Teile, bevor sie aus der Rechnung genommen werden. */
const FALL_DEPTH = 30;

/**
 * Brücke aus festen Platten, die nacheinander abstürzen.
 * Ohne "chase" bricht jede Platte für sich, "delay" Sekunden nachdem sie berührt wurde.
 * Mit "chase" löst die erste Berührung alles aus: Der Einsturz läuft dem Fahrzeug mit diesem Tempo hinterher.
 */
export function buildBreakingBridge(world: World, o: Extract<LevelObject, { type: 'bruchbruecke' }>): Part[] {
  const [x0, y0] = o.from;
  const [x1, y1] = o.to;
  const dx = (x1 - x0) / o.planks;
  const dy = (y1 - y0) / o.planks;
  const length = Math.sqrt(dx * dx + dy * dy);
  const height = THICKNESS[o.look];
  const angle = Math.atan2(dy, dx);
  const delaySteps = Math.round(o.delay * STEPS_PER_SECOND);
  let firstTouch = -1;

  return Array.from({ length: o.planks }, (_, i) => {
    // Die Oberkante schließt mit dem Boden ab.
    const center = new Vec2(x0 + dx * (i + 0.5), y0 + dy * (i + 0.5) - height / 2);
    const body = world.createBody({ position: center, angle });
    body.createFixture({
      shape: new Box(length / 2, height / 2),
      density: 2 / (length * height),
      friction: o.look === 'eis' ? SURFACE_FRICTION.eis : 1,
      filterCategoryBits: CATEGORY_PLANK,
      filterMaskBits: CATEGORY_LOOSE,
    });
    const chaseSteps = o.chase ? Math.round(((i * length) / o.chase) * STEPS_PER_SECOND) : 0;
    let touched = -1;
    const part: Part = {
      body,
      kind: 'bruchbruecke',
      w: length,
      h: height,
      look: o.look,
      update(step) {
        if (body.isDynamic()) {
          if (body.isActive() && body.getPosition().y < center.y - FALL_DEPTH) body.setActive(false);
          return;
        }
        if (firstTouch < 0 || touched < 0) {
          if (isLoaded(body)) {
            touched = step;
            if (firstTouch < 0) firstTouch = step;
          }
        }
        const begin = o.chase ? (firstTouch < 0 ? -1 : firstTouch + chaseSteps) : touched;
        if (begin < 0 || step < begin) return;
        part.cracked = true;
        if (step < begin + delaySteps) return;
        body.setDynamic();
        // Abwechselnd leicht verdreht, damit der Einsturz nicht wie ein Vorhang aussieht.
        body.setAngularVelocity(i % 2 ? 0.7 : -0.9);
      },
    };
    return part;
  });
}
