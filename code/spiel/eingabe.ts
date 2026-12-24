import type { Input } from '../physik/fahrzeug';

const GAS_KEYS = new Set(['ArrowRight', 'KeyD', 'ArrowUp', 'KeyW']);
const BACK_KEYS = new Set(['ArrowLeft', 'KeyA', 'ArrowDown', 'KeyS']);

/** Tastatur und Touch. Rechte Bildhälfte = Gas, linke Bildhälfte = rückwärts. */
export class Controls {
  private readonly keys = new Set<string>();
  private readonly fingers = new Map<number, 'gas' | 'back'>();

  constructor(
    surface: HTMLElement,
    /** Rechnet eine Bildschirmposition in einen Anteil der Spielbreite um (0 = links, 1 = rechts). */
    private readonly toStageX: (clientX: number, clientY: number) => number,
    private readonly onChange: (input: Input) => void,
  ) {
    window.addEventListener('keydown', (e) => {
      if (!GAS_KEYS.has(e.code) && !BACK_KEYS.has(e.code)) return;
      e.preventDefault();
      this.keys.add(e.code);
      this.changed();
    });
    window.addEventListener('keyup', (e) => {
      if (this.keys.delete(e.code)) this.changed();
    });
    surface.addEventListener('pointerdown', (e) => this.press(e));
    surface.addEventListener('pointermove', (e) => {
      if (this.fingers.has(e.pointerId)) this.press(e);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, (e) => {
        if (this.fingers.delete(e.pointerId)) this.changed();
      });
    }
    // iOS: kein Zoomen, Markieren oder Scrollen beim Spielen.
    surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => this.release());
  }

  get state(): Input {
    const held = [...this.fingers.values()];
    return {
      gas: held.includes('gas') || [...this.keys].some((k) => GAS_KEYS.has(k)),
      back: held.includes('back') || [...this.keys].some((k) => BACK_KEYS.has(k)),
    };
  }

  release(): void {
    this.keys.clear();
    this.fingers.clear();
    this.changed();
  }

  private press(e: PointerEvent): void {
    this.fingers.set(e.pointerId, this.toStageX(e.clientX, e.clientY) >= 0.5 ? 'gas' : 'back');
    this.changed();
  }

  private changed(): void {
    this.onChange(this.state);
  }
}
