/** Fahrzeit für die Anzeige: "23,45", ab einer Minute "1:05,32". */
export function formatTime(seconds: number): string {
  const hundredths = Math.round(seconds * 100);
  const minutes = Math.floor(hundredths / 6000);
  const rest = ((hundredths % 6000) / 100).toFixed(2).replace('.', ',');
  return minutes ? `${minutes}:${rest.padStart(5, '0')}` : rest;
}

export function formatTimeWithUnit(seconds: number): string {
  return `${formatTime(seconds)} ${seconds >= 59.995 ? 'min' : 's'}`;
}
