import type { Part } from './objekte';
import { Vec2, type World } from './planck';
import { STEPS_PER_SECOND } from './simulation';
import type { LevelObject } from './typen';

/** So weit darf ein Ballen neben seinem Platz liegen und so tief muss er gesackt sein, damit er hineinrutscht. */
const CATCH = { x: 1, sunk: 0.12 };
/** Autowracks fallen kreuz und quer, deshalb werden sie großzügiger eingefangen. */
const CATCH_SCRAP = 1.7;
const GLIDE_STEPS = 30;

/** Loch für Heuballen und Autowracks: Wer über die Kante kippt, rutscht genau an seinen Platz und trägt ab dann wie Boden. */
export function buildPit(world: World, o: Extract<LevelObject, { type: 'grube' }>): Part {
  const part: Part = { body: world.createBody({ position: new Vec2(o.x, o.y) }), kind: 'grube', w: 0, h: 0, signal: 0 };
  let sinking: { bale: Part; from: Vec2; angle: number; rest: number; to: Vec2; step: number } | null = null;

  part.update = (step, sim) => {
    if (sinking) {
      const { bale, from, angle, rest, to } = sinking;
      const t = Math.min(1, (step + 1 - sinking.step) / GLIDE_STEPS);
      const p = bale.body.getPosition();
      // Als Geschwindigkeit statt als Sprung, damit das Fahrzeug sauber weggedrückt wird.
      bale.body.setLinearVelocity(
        new Vec2((from.x + (to.x - from.x) * t - p.x) * STEPS_PER_SECOND, (from.y + (to.y - from.y) * t * t - p.y) * STEPS_PER_SECOND),
      );
      bale.body.setAngularVelocity((angle + (rest - angle) * t - bale.body.getAngle()) * STEPS_PER_SECOND);
      if (step < sinking.step + GLIDE_STEPS) return;
      bale.body.setStatic();
      bale.body.setTransform(to, rest);
      part.signal!++;
      sinking = null;
      return;
    }
    if (part.signal! >= o.layers) return;
    for (const bale of sim.parts) {
      const scrap = bale.kind === 'schrott';
      if ((bale.look !== 'heu' && !scrap) || !bale.body.isDynamic()) continue;
      const p = bale.body.getPosition();
      if (Math.abs(p.x - o.x) > (scrap ? CATCH_SCRAP : CATCH.x) || p.y > o.y + bale.h / 2 - CATCH.sunk) continue;
      const to = new Vec2(o.x, o.y - bale.h * (o.layers - part.signal! - 0.5));
      const angle = bale.body.getAngle();
      // Ein Wrack darf auch auf dem Dach landen, Hauptsache flach.
      sinking = { bale, from: p.clone(), angle, rest: Math.round(angle / Math.PI) * Math.PI, to, step };
      bale.body.setKinematic();
      return;
    }
  };
  return part;
}
