import type { DriveValues, VehicleData } from '../physik/typen';
import type { TextStore } from '../spielstand/speicher';

interface Knob {
  key: keyof DriveValues;
  label: string;
  hint: string;
  step: number;
  min: number;
  max: number;
}

const KNOBS: Knob[] = [
  { key: 'acceleration', label: 'Motorkraft', hint: 'Anfahren und Bergauf', step: 0.5, min: 2, max: 20 },
  { key: 'topSpeed', label: 'Höchsttempo', hint: 'vorwärts', step: 1, min: 5, max: 30 },
  { key: 'reverseSpeed', label: 'Rückwärtstempo', hint: '', step: 1, min: 3, max: 20 },
  { key: 'braking', label: 'Bremskraft', hint: '', step: 1, min: 4, max: 30 },
  { key: 'coasting', label: 'Ausrollen', hint: 'höher = stoppt früher', step: 0.4, min: 0, max: 8 },
  { key: 'grip', label: 'Reifenhaftung', hint: '', step: 0.1, min: 0.2, max: 3 },
  { key: 'springHz', label: 'Federhärte', hint: 'höher = härter', step: 0.2, min: 1, max: 5 },
  { key: 'springDamping', label: 'Dämpfung', hint: 'höher = wippt weniger nach', step: 0.05, min: 0.05, max: 1.2 },
  { key: 'airSpin', label: 'Kippkraft in der Luft', hint: '', step: 0.5, min: 0, max: 16 },
  { key: 'airSpinMax', label: 'Drehtempo in der Luft', hint: 'höchstens', step: 0.5, min: 1, max: 12 },
  { key: 'gravity', label: 'Schwerkraft', hint: 'höher = kürzere Sprünge', step: 1, min: 5, max: 25 },
];

const STORAGE_KEY = 'kippgefahr-fahrwerte';

type Stored = Record<string, Partial<DriveValues>>;

/** Regler für das Fahrgefühl, getrennt für jedes Fahrzeug. Knöpfe statt Schieber, damit es auch im gedrehten Spiel sicher klappt. */
export class TuningPanel {
  private stored: Stored = {};

  constructor(
    private readonly root: HTMLElement,
    private vehicle: VehicleData,
    private readonly store: TextStore,
    private readonly onChange: () => void,
  ) {
    this.build();
    this.show(vehicle);
  }

  /** Einmal beim Start aufrufen. */
  async load(): Promise<void> {
    this.stored = parseStored((await this.store.read(STORAGE_KEY))[0] ?? '{}');
    this.refresh();
  }

  /** Zeigt die Regler für ein anderes Fahrzeug. */
  show(vehicle: VehicleData): void {
    this.vehicle = vehicle;
    this.root.querySelector('h2')!.textContent = `Fahrgefühl: ${vehicle.name}`;
    this.refresh();
  }

  /** Fahrwerte für ein Fahrzeug. Ohne Änderung ist das genau vehicle.drive. */
  driveFor(vehicle: VehicleData): DriveValues {
    const own = this.stored[vehicle.id];
    return own ? { ...vehicle.drive, ...own } : vehicle.drive;
  }

  get changed(): boolean {
    return this.vehicle.id in this.stored;
  }

  toggle(open = this.root.hidden): void {
    this.root.hidden = !open;
  }

  private build(): void {
    const rows = KNOBS.map(
      (k) => `
      <div class="regler" data-key="${k.key}">
        <span class="regler-name">${k.label}${k.hint ? `<small>${k.hint}</small>` : ''}</span>
        <button type="button" data-dir="-1" aria-label="${k.label} verringern">−</button>
        <output></output>
        <button type="button" data-dir="1" aria-label="${k.label} erhöhen">+</button>
      </div>`,
    ).join('');
    this.root.innerHTML = `
      <header><h2></h2><button type="button" id="regler-zu" aria-label="Regler schließen">✕</button></header>
      <div class="regler-liste">${rows}</div>
      <footer>
        <button type="button" id="regler-standard">Zurücksetzen</button>
        <button type="button" id="regler-kopieren" class="haupt">Werte kopieren</button>
      </footer>
      <textarea id="regler-text" readonly hidden></textarea>`;
    this.root.addEventListener('click', (e) => this.click(e.target as HTMLElement));
  }

  private click(target: HTMLElement): void {
    const dir = Number(target.dataset.dir);
    if (dir) {
      const knob = KNOBS.find((k) => k.key === target.parentElement!.dataset.key)!;
      const now = this.driveFor(this.vehicle)[knob.key];
      // Fahrzeuge dürfen Werte außerhalb des Reglerbereichs haben, der Regler springt dann nicht zurück.
      const min = Math.min(knob.min, now);
      const max = Math.max(knob.max, now);
      this.change(knob.key, Math.round(Math.max(min, Math.min(max, now + dir * knob.step)) * 100) / 100);
    } else if (target.id === 'regler-zu') {
      this.toggle(false);
    } else if (target.id === 'regler-standard') {
      delete this.stored[this.vehicle.id];
      this.save();
    } else if (target.id === 'regler-kopieren') {
      void this.copy(target);
    }
  }

  /** Gespeichert wird nur, was vom Fahrzeug abweicht. */
  private change(key: keyof DriveValues, value: number): void {
    const own = { ...this.stored[this.vehicle.id], [key]: value };
    if (value === this.vehicle.drive[key]) delete own[key];
    if (Object.keys(own).length) this.stored[this.vehicle.id] = own;
    else delete this.stored[this.vehicle.id];
    this.save();
  }

  private save(): void {
    void this.store.write(STORAGE_KEY, JSON.stringify(this.stored));
    this.refresh();
    this.onChange();
  }

  private refresh(): void {
    const values = this.driveFor(this.vehicle);
    for (const { key } of KNOBS) {
      const row = this.root.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
      row.querySelector('output')!.textContent = values[key].toLocaleString('de-DE');
      row.classList.toggle('geaendert', values[key] !== this.vehicle.drive[key]);
    }
  }

  private async copy(button: HTMLElement): Promise<void> {
    const { name, drive } = this.vehicle;
    const values = this.driveFor(this.vehicle);
    const lines = KNOBS.map(({ key, label }) => {
      const value = values[key].toLocaleString('de-DE');
      return values[key] === drive[key] ? `${label}: ${value}` : `${label}: ${value} (vorher ${drive[key].toLocaleString('de-DE')})`;
    });
    const text = [`Fahrzeug: ${name}`, ...lines].join('\n');
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // Bei einer lokal geöffneten Datei ist die Zwischenablage oft gesperrt: Text zum Markieren zeigen.
      const field = this.root.querySelector<HTMLTextAreaElement>('#regler-text')!;
      field.hidden = false;
      field.value = text;
      field.select();
      ok = document.execCommand('copy');
    }
    button.textContent = ok ? 'Kopiert ✓' : 'Text unten markieren';
    setTimeout(() => (button.textContent = 'Werte kopieren'), 1800);
  }
}

function parseStored(text: string): Stored {
  try {
    const data: unknown = JSON.parse(text);
    if (!isRecord(data)) return {};
    // In Phase 1 gab es nur den Kleinwagen, seine Werte lagen ohne Fahrzeugnamen im Speicher.
    const byVehicle = KNOBS.some(({ key }) => key in data) ? { kleinwagen: data } : data;
    const result: Stored = {};
    for (const [id, values] of Object.entries(byVehicle)) {
      if (!isRecord(values)) continue;
      const valid = Object.entries(values).filter(([key, value]) => KNOBS.some((k) => k.key === key) && Number.isFinite(value));
      if (valid.length) result[id] = Object.fromEntries(valid);
    }
    return result;
  } catch {
    return {};
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
