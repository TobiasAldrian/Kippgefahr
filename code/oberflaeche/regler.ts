import type { DriveValues } from '../physik/typen';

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

/** Regler für das Fahrgefühl. Knöpfe statt Schieber, damit es auch im gedrehten Spiel sicher klappt. */
export class TuningPanel {
  private values: DriveValues;

  constructor(
    private readonly root: HTMLElement,
    private readonly defaults: DriveValues,
    private readonly onChange: (values: DriveValues | null) => void,
  ) {
    this.values = { ...defaults, ...loadStored() };
    this.build();
    this.apply();
  }

  toggle(open = this.root.hidden): void {
    this.root.hidden = !open;
  }

  private get changed(): boolean {
    return KNOBS.some(({ key }) => this.values[key] !== this.defaults[key]);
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
      <header><h2>Fahrgefühl</h2><button type="button" id="regler-zu" aria-label="Regler schließen">✕</button></header>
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
      const next = this.values[knob.key] + dir * knob.step;
      this.values[knob.key] = Math.round(Math.max(knob.min, Math.min(knob.max, next)) * 100) / 100;
      this.apply();
    } else if (target.id === 'regler-zu') {
      this.toggle(false);
    } else if (target.id === 'regler-standard') {
      this.values = { ...this.defaults };
      this.apply();
    } else if (target.id === 'regler-kopieren') {
      void this.copy(target);
    }
  }

  private apply(): void {
    for (const { key } of KNOBS) {
      const row = this.root.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
      row.querySelector('output')!.textContent = this.values[key].toLocaleString('de-DE');
      row.classList.toggle('geaendert', this.values[key] !== this.defaults[key]);
    }
    try {
      if (this.changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ohne Speicher gelten die Werte nur bis zum Schließen.
    }
    this.onChange(this.changed ? { ...this.values } : null);
  }

  private async copy(button: HTMLElement): Promise<void> {
    const text = KNOBS.map(({ key, label }) => {
      const value = this.values[key].toLocaleString('de-DE');
      const before = this.defaults[key].toLocaleString('de-DE');
      return this.values[key] === this.defaults[key] ? `${label}: ${value}` : `${label}: ${value} (vorher ${before})`;
    }).join('\n');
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

function loadStored(): Partial<DriveValues> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof stored !== 'object' || stored === null) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(([key, value]) => KNOBS.some((k) => k.key === key) && Number.isFinite(value)),
    );
  } catch {
    return {};
  }
}
