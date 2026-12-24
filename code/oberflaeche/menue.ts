import { vehicleById } from '../daten/katalog';
import type { LevelData } from '../physik/typen';
import { pickFile, saveFile, saveFileName } from '../spielstand/datei';
import type { Progress } from '../spielstand/spielstand';
import { isTouchDevice } from './buehne';
import { levelPicture } from './levelbild';
import { formatTimeWithUnit } from './zeit';

const LOCK = '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>';
const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>';

/** Startbild mit Levelübersicht, Export und Import. */
export class Menu {
  private readonly cards: HTMLButtonElement[];
  private readonly order: string[];
  private readonly list: HTMLElement;
  private readonly notice: HTMLElement;
  private noticeTimer = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly levels: LevelData[],
    private readonly progress: Progress,
    onPlay: (index: number) => void,
  ) {
    this.order = levels.map((level) => level.id);
    this.list = root.querySelector('#levelwahl')!;
    this.notice = root.querySelector('#menue-hinweis')!;
    this.cards = levels.map((level, i) => createCard(level, i, () => onPlay(i)));
    root.querySelector('#export')!.addEventListener('click', () => void this.export());
    root.querySelector('#import')!.addEventListener('click', () => pickFile((text) => this.import(text)));
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  show(): void {
    // Erst jetzt, damit vor dem Laden des Spielstands kein leerer Stand aufblitzt.
    if (!this.list.childElementCount) this.list.append(...this.cards);
    this.refresh();
    this.root.hidden = false;
    this.scrollToNext();
  }

  hide(): void {
    this.root.hidden = true;
  }

  /** Das nächste Level ist auf kleinen Bildschirmen sofort zu sehen. */
  private scrollToNext(): void {
    const card = this.cards[this.progress.nextIndex(this.order)];
    // Nicht scrollIntoView: Das würde im gedrehten Spiel auch die Seite verschieben.
    this.list.scrollTop = card.offsetTop - (this.list.clientHeight - card.offsetHeight) / 2;
  }

  private refresh(): void {
    const next = this.progress.nextIndex(this.order);
    const done = this.order.filter((id) => this.progress.of(id).done).length;
    this.root.querySelector('#fortschritt')!.textContent = `${done} von ${this.levels.length} geschafft`;
    this.root.classList.toggle('erfahren', done > 0);
    this.cards.forEach((card, i) => {
      const level = this.levels[i];
      const { done, best, attempts } = this.progress.of(level.id);
      const open = this.progress.isOpen(this.order, i);
      card.disabled = !open;
      card.classList.toggle('geschafft', done);
      card.classList.toggle('dran', i === next && !done);
      card.querySelector('.stempel')!.innerHTML = done ? CHECK : open ? '' : LOCK;
      card.querySelector('.bestzeit')!.textContent = !open ? 'Gesperrt' : best !== null ? formatTimeWithUnit(best) : done ? 'Ohne Bestzeit' : 'Noch offen';
      card.querySelector('.versuche')!.textContent = attempts ? `${attempts} ${attempts === 1 ? 'Versuch' : 'Versuche'}` : '';
    });
    if (!this.progress.persistent) {
      this.say('Dieser Browser speichert nicht dauerhaft. Exportiere deinen Spielstand, bevor du schließt.', true);
    }
  }

  private async export(): Promise<void> {
    const name = saveFileName(new Date());
    if ((await saveFile(name, this.progress.exportText(), isTouchDevice())) === 'gesichert') this.say(`Spielstand exportiert: ${name}`);
  }

  private import(text: string): void {
    try {
      this.progress.importText(text);
    } catch {
      this.say('Diese Datei ist kein Spielstand von Kippgefahr.');
      return;
    }
    this.refresh();
    this.scrollToNext();
    this.say('Spielstand importiert. Pro Level gilt jetzt der bessere Stand.');
  }

  /** Kurze Meldung am unteren Rand des Menüs. */
  say(text: string, stay = false): void {
    clearTimeout(this.noticeTimer);
    this.notice.textContent = text;
    this.notice.hidden = false;
    if (!stay) this.noticeTimer = window.setTimeout(() => (this.notice.hidden = true), 5000);
  }
}

function createCard(level: LevelData, index: number, onClick: () => void): HTMLButtonElement {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'karte';
  card.innerHTML = `
    <span class="kartenbild"></span>
    <span class="nummer">${index + 1}</span>
    <span class="stempel"></span>
    <strong></strong>
    <span class="werte"><span class="bestzeit"></span><span class="versuche"></span></span>`;
  card.querySelector('strong')!.textContent = level.name;
  card.querySelector('.kartenbild')!.append(levelPicture(level, vehicleById(level.vehicle)));
  card.addEventListener('click', onClick);
  return card;
}
