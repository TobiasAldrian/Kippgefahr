type LegacyDocument = Document & { webkitFullscreenElement?: Element; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?(): void };
type LegacyElement = HTMLElement & { webkitRequestFullscreen?(): void };

/**
 * Die Spielfläche. Auf Handy und Tablet ist sie immer im Querformat:
 * Wird das Gerät hochkant gehalten, dreht sich das ganze Spiel um 90 Grad.
 */
export class Stage {
  rotated = false;
  width = 0;
  height = 0;

  constructor(
    readonly element: HTMLElement,
    private readonly onResize: (width: number, height: number) => void,
  ) {
    const update = () => this.layout();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', () => setTimeout(update, 300));
    window.visualViewport?.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
  }

  layout(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.rotated = isTouchDevice() && h > w;
    this.width = this.rotated ? h : w;
    this.height = this.rotated ? w : h;
    const style = this.element.style;
    style.width = `${this.width}px`;
    style.height = `${this.height}px`;
    style.transform = this.rotated ? `translateX(${w}px) rotate(90deg)` : '';
    this.element.classList.toggle('gedreht', this.rotated);
    this.onResize(this.width, this.height);
  }

  /** Anteil der Spielbreite an einer Bildschirmposition, auch bei gedrehtem Spiel. */
  toStageX(clientX: number, clientY: number): number {
    return (this.rotated ? clientY : clientX) / this.width;
  }
}

export function isTouchDevice(): boolean {
  return navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches;
}

/** iPhones erlauben Webseiten kein Vollbild, PC und iPad schon. */
export function canFullscreen(): boolean {
  const doc = document as LegacyDocument;
  return Boolean(document.fullscreenEnabled || doc.webkitFullscreenEnabled);
}

/** Vom Home-Bildschirm gestartet, also schon ohne Browserleisten. */
export function isInstalled(): boolean {
  const { standalone } = navigator as Navigator & { standalone?: boolean };
  return standalone === true || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
}

/**
 * Ohne Vollbild, also auf dem iPhone, klappt der Browser seine Leisten nur ein, wenn die Seite gescrollt wird.
 * Dafür ist sie dort höher als der Bildschirm (Klasse "wischen" in stil.css), die Bühne selbst bleibt stehen.
 */
export function canSwipeBarsAway(): boolean {
  return isTouchDevice() && !canFullscreen() && !isInstalled();
}

export function isFullscreen(): boolean {
  return Boolean(document.fullscreenElement || (document as LegacyDocument).webkitFullscreenElement);
}

export async function toggleFullscreen(): Promise<void> {
  const root = document.documentElement as LegacyElement;
  try {
    if (isFullscreen()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else (document as LegacyDocument).webkitExitFullscreen?.();
      return;
    }
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else root.webkitRequestFullscreen?.();
  } catch {
    // Der Browser hat es abgelehnt, das Spiel läuft einfach im Fenster weiter.
  }
}
