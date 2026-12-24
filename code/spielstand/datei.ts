/**
 * Gibt dem Spieler eine Datei. Auf Handy und Tablet öffnet sich das Teilen-Menü
 * ("In Dateien sichern", OneDrive), sonst landet sie im Download-Ordner.
 */
export async function saveFile(name: string, text: string, share: boolean): Promise<'gesichert' | 'abgebrochen'> {
  const file = new File([text], name, { type: 'application/json' });
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'gesichert';
    } catch (error) {
      if ((error as DOMException).name === 'AbortError') return 'abgebrochen';
      // Teilen ist gesperrt, zum Beispiel bei lokal geöffneten Seiten: normal herunterladen.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Manche Browser lesen die Datei erst kurz nach dem Klick.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'gesichert';
}

/** Lässt den Spieler eine Datei auswählen und liest ihren Text. */
export function pickFile(onText: (text: string) => void): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.addEventListener('change', () => {
    void input.files?.[0]?.text().then(onText);
    input.remove();
  });
  input.addEventListener('cancel', () => input.remove());
  // iOS meldet die Auswahl nur, wenn das Feld auf der Seite liegt.
  document.body.append(input);
  input.click();
}

/** Zum Beispiel kippgefahr-spielstand-2026-12-24.json */
export function saveFileName(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `kippgefahr-spielstand-${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}.json`;
}
