import { surfaceColors, themeColors } from '../grafik/farben';
import { smoothGround } from '../physik/bodenform';
import type { LevelData, ModelBox, VehicleData } from '../physik/typen';

const WIDTH = 160;
const HEIGHT = 92;
/** Die Strecke füllt als Silhouette dieses Band, das Fahrzeug steht davor auf dem Streifen am unteren Rand. */
const TRACK_TOP = 30;
const TRACK_BOTTOM = 62;
const ROAD_Y = 80;
/** Bildpunkte pro Meter. Sehr große Fahrzeuge werden kleiner gezeichnet, damit sie hineinpassen. */
const VEHICLE_SCALE = 19;
const VEHICLE_MAX_WIDTH = 128;
const VEHICLE_MAX_HEIGHT = 50;

let nextId = 0;

/** Kartenbild aus den Leveldaten: Himmel, Streckenverlauf und das Fahrzeug von der Seite. */
export function levelPicture(level: LevelData, vehicle: VehicleData): SVGSVGElement {
  const svg = element('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' });
  const sky = themeColors[level.theme];
  const road = surfaceColors[level.ground[0].surface];

  const id = `himmel-${nextId++}`;
  const gradient = element('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  gradient.append(
    element('stop', { offset: 0, 'stop-color': sky.skyTop }),
    element('stop', { offset: 0.75, 'stop-color': sky.skyBottom }),
  );
  svg.append(gradient, element('rect', { width: WIDTH, height: HEIGHT, fill: `url(#${id})` }));
  svg.append(...trackShapes(level, sky.hills[0]));
  svg.append(
    element('rect', { y: ROAD_Y, width: WIDTH, height: HEIGHT - ROAD_Y, fill: road.soil }),
    element('rect', { y: ROAD_Y, width: WIDTH, height: 5, fill: road.top[0] }),
    vehicleShape(vehicle),
  );
  return svg;
}

function trackShapes(level: LevelData, color: string): SVGElement[] {
  const from = level.start[0];
  const length = Math.max(1, level.goal[0] - from);
  const lines = level.ground
    .map((piece) => smoothGround(piece.points).filter(([x]) => x >= from - 4 && x <= from + length + 4))
    .filter((line) => line.length > 1);
  const heights = lines.flat().map(([, y]) => y);
  const low = Math.min(...heights);
  // Flache Strecken nicht künstlich zu Gebirgen aufblasen.
  const span = Math.max(8, Math.max(...heights) - low);
  const toX = (x: number) => (((x - from) / length) * WIDTH).toFixed(1);
  const toY = (y: number) => (TRACK_BOTTOM - ((y - low) / span) * (TRACK_BOTTOM - TRACK_TOP)).toFixed(1);
  return lines.map((line) => {
    const top = line.map(([x, y]) => `${toX(x)},${toY(y)}`).join(' ');
    return element('polygon', { points: `${toX(line[0][0])},${HEIGHT} ${top} ${toX(line[line.length - 1][0])},${HEIGHT}`, fill: color });
  });
}

function vehicleShape(vehicle: VehicleData): SVGElement {
  // Anhänger gehören mit ins Bild, ihre Maße gelten ab ihrer eigenen Mitte.
  const sections = [{ at: [0, 0], ...vehicle }, ...(vehicle.trailers ?? [])];
  const boxes = sections
    .flatMap(({ at, model }) => model.map(([x, y, ...rest]): ModelBox => [x + at[0], y + at[1], ...rest]))
    .sort((a, b) => a[2] + a[5] / 2 - (b[2] + b[5] / 2));
  const wheels = sections.flatMap(({ at, wheels }) => wheels.map((w) => ({ x: w.x + at[0], y: w.y + at[1], radius: w.radius })));
  const left = Math.min(...boxes.map(([x, , , w]) => x - w / 2), ...wheels.map((w) => w.x - w.radius));
  const right = Math.max(...boxes.map(([x, , , w]) => x + w / 2), ...wheels.map((w) => w.x + w.radius));
  const top = Math.max(...boxes.map(([, y, , , h]) => y + h / 2), ...wheels.map((w) => w.y + w.radius));
  const bottom = Math.min(...boxes.map(([, y, , , h]) => y - h / 2), ...wheels.map((w) => w.y - w.radius));
  const scale = Math.min(VEHICLE_SCALE, VEHICLE_MAX_WIDTH / (right - left), VEHICLE_MAX_HEIGHT / (top - bottom));

  const group = element('g', {
    class: 'fahrzeug',
    transform: `translate(${WIDTH / 2} ${ROAD_Y + 1}) scale(${scale} ${-scale}) translate(${-(left + right) / 2} ${-bottom})`,
  });
  for (const [x, y, , w, h, , color] of boxes) {
    group.append(element('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: color }));
  }
  for (const { x, y, radius } of wheels) {
    group.append(
      element('circle', { cx: x, cy: y, r: radius, fill: '#2b2f3a' }),
      element('circle', { cx: x, cy: y, r: radius * 0.6, fill: '#eef2f6' }),
      element('circle', { cx: x, cy: y, r: radius * 0.2, fill: '#ffd23f' }),
    );
  }
  return group;
}

function element<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
