import type { TextStore } from '../spielstand/speicher';
import type { Channel } from '../ton/ton';

const STORAGE_KEY = 'kippgefahr-lautstaerke';
const STEPS = 10;
const CHANNELS: Record<Channel, { label: string; standard: number }> = {
  music: { label: 'Musik', standard: 7 },
  effects: { label: 'Effekte', standard: 8 },
};
const NAMES = Object.keys(CHANNELS) as Channel[];

/** Lautstärke von Musik und Effekten, in Stufen von 0 bis 10. Knöpfe statt Schieber wie bei den Fahrwerten. */
export class VolumePanel {
  private readonly steps = Object.fromEntries(NAMES.map((name) => [name, CHANNELS[name].standard])) as Record<Channel, number>;

  constructor(
    private readonly root: HTMLElement,
    private readonly store: TextStore,
    /** value: 0 bis 1 */
    private readonly onVolume: (channel: Channel, value: number) => void,
    /** Nach jedem Tippen, zum Beispiel für einen Probeton. */
    private readonly onTap: (channel: Channel) => void,
  ) {
    const rows = NAMES.map(
      (name) => `
      <div class="regler" data-kanal="${name}">
        <span class="regler-name">${CHANNELS[name].label}</span>
        <button type="button" data-dir="-1" aria-label="${CHANNELS[name].label} leiser">−</button>
        <span class="stufen" role="img">${'<i></i>'.repeat(STEPS)}</span>
        <button type="button" data-dir="1" aria-label="${CHANNELS[name].label} lauter">+</button>
      </div>`,
    ).join('');
    root.innerHTML = `
      <header><h2>Lautstärke</h2><button type="button" id="ton-zu" aria-label="Lautstärke schließen">✕</button></header>
      ${rows}`;
    root.addEventListener('click', (e) => this.click(e.target as HTMLElement));
    this.refresh();
  }

  /** Einmal beim Start aufrufen. */
  async load(): Promise<void> {
    try {
      const stored: unknown = JSON.parse((await this.store.read(STORAGE_KEY))[0] ?? '{}');
      for (const name of NAMES) {
        const value = (stored as Partial<Record<Channel, unknown>> | null)?.[name];
        if (Number.isInteger(value)) this.steps[name] = Math.max(0, Math.min(STEPS, value as number));
      }
    } catch {
      // Unlesbar: Es bleibt bei den Standardwerten.
    }
    this.refresh();
  }

  get muted(): boolean {
    return NAMES.every((name) => this.steps[name] === 0);
  }

  toggle(open = this.root.hidden): void {
    this.root.hidden = !open;
  }

  private click(target: HTMLElement): void {
    if (target.id === 'ton-zu') return this.toggle(false);
    const dir = Number(target.dataset.dir);
    if (!dir) return;
    const name = target.parentElement!.dataset.kanal as Channel;
    this.steps[name] = Math.max(0, Math.min(STEPS, this.steps[name] + dir));
    void this.store.write(STORAGE_KEY, JSON.stringify(this.steps));
    this.refresh();
    this.onTap(name);
  }

  private refresh(): void {
    for (const name of NAMES) {
      const bar = this.root.querySelector(`[data-kanal="${name}"] .stufen`)!;
      bar.setAttribute('aria-label', `Stufe ${this.steps[name]} von ${STEPS}`);
      [...bar.children].forEach((step, i) => step.classList.toggle('an', i < this.steps[name]));
      this.onVolume(name, this.steps[name] / STEPS);
    }
  }
}
