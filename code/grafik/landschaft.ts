import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from 'three';
import { heightOnLine } from '../physik/bodenform';
import { GROUND_DEPTH } from '../physik/objekte';
import type { Simulation } from '../physik/simulation';
import type { LevelData, SurfaceType, Vec } from '../physik/typen';
import { decorations } from './deko';
import { surfaceColors, themeColors } from './farben';
import { addLiftRail } from './modell-aufzug';
import { BoxBatch, seededRandom, vertexColorMaterial } from './kloetzchen';

/** Vorder- und Hinterkante des Bodens. Gefahren wird bei z = 0. */
const FRONT = 1.7;
const BACK = -7;
const EDGE_HEIGHT = 0.38;

export function buildLandscape(level: LevelData, sim: Simulation): Group {
  const group = new Group();
  const random = seededRandom(level.id);
  const near = new BoxBatch();
  const far = new BoxBatch();
  const clouds = new BoxBatch();
  for (const { surface, line } of sim.groundLines) {
    const ground = new Mesh(groundGeometry(line, surface), vertexColorMaterial);
    ground.receiveShadow = true;
    ground.castShadow = true;
    group.add(ground);
    decorateGround(near, line, surface, random);
    decorations[level.theme].props(near, line, level, random);
  }
  for (const o of level.objects) if (o.type === 'aufzug') addLiftRail(near, o);
  addGoal(near, level.goal);
  addBackground(far, clouds, level, random);
  group.add(near.build(true), far.build(false), clouds.build(false, '#8d959c'));
  return group;
}

/** Höhe der Fahrbahn an der Stelle x, oder null über einem Loch. */
export function groundHeight(sim: Simulation, x: number): number | null {
  for (const { line } of sim.groundLines) {
    if (x < line[0][0] || x > line[line.length - 1][0]) continue;
    return heightOnLine(line, x);
  }
  return null;
}

function groundGeometry(line: Vec[], surface: SurfaceType): BufferGeometry {
  const colors = surfaceColors[surface];
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const c = new Color();
  type P = [number, number, number];
  const quad = (a: P, b: P, d: P, e: P, n: P, tone: string) => {
    c.set(tone);
    for (const p of [a, b, d, a, d, e]) {
      position.push(...p);
      normal.push(...n);
      color.push(c.r, c.g, c.b);
    }
  };
  const lip = FRONT + 0.14;
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1];
    const [x1, y1] = line[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const up: P = [-(y1 - y0) / length, (x1 - x0) / length, 0];
    const front: P = [0, 0, 1];
    if (x1 - x0 < 0.4 && Math.abs(y1 - y0) > 1) {
      // Steile Wand: Erde statt Gras, ohne überstehende Kante.
      quad([x0, y0, FRONT], [x1, y1, FRONT], [x1, y1, BACK], [x0, y0, BACK], up, colors.soilDark);
      const base = Math.min(y0, y1) - GROUND_DEPTH;
      quad([x0, base, FRONT], [x1, base, FRONT], [x1, y1, FRONT], [x0, y0, FRONT], front, colors.soil);
      continue;
    }
    const tone = colors.top[Math.floor((x0 + x1) / 2 / 2) & 1];
    quad([x0, y0, lip], [x1, y1, lip], [x1, y1, BACK], [x0, y0, BACK], up, tone);
    quad([x0, y0 - EDGE_HEIGHT, lip], [x1, y1 - EDGE_HEIGHT, lip], [x1, y1, lip], [x0, y0, lip], front, colors.edge);
    quad(
      [x0, y0 - GROUND_DEPTH, FRONT],
      [x1, y1 - GROUND_DEPTH, FRONT],
      [x1, y1 - EDGE_HEIGHT, FRONT],
      [x0, y0 - EDGE_HEIGHT, FRONT],
      front,
      colors.soil,
    );
  }
  const [xa, ya] = line[0];
  const [xb, yb] = line[line.length - 1];
  quad([xa, ya - GROUND_DEPTH, BACK], [xa, ya - GROUND_DEPTH, FRONT], [xa, ya, FRONT], [xa, ya, BACK], [-1, 0, 0], colors.soil);
  quad([xb, yb - GROUND_DEPTH, FRONT], [xb, yb - GROUND_DEPTH, BACK], [xb, yb, BACK], [xb, yb, FRONT], [1, 0, 0], colors.soil);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(color), 3));
  return geometry;
}

/** Zacken an der Kante und Steine in der Erdwand. */
function decorateGround(batch: BoxBatch, line: Vec[], surface: SurfaceType, random: () => number): void {
  const colors = surfaceColors[surface];
  const start = line[0][0];
  const end = line[line.length - 1][0];
  for (let x = start + 0.3; x < end - 0.3; x += 0.6) {
    const y = heightOnLine(line, x);
    if (surface === 'beton') {
      if (Math.round((x - start) / 0.6) % 2 === 0) batch.add(x, y - 0.19, FRONT + 0.13, 0.6, 0.3, 0.08, '#ffc928');
    } else if (random() < 0.75) {
      const h = 0.15 + random() * 0.4;
      batch.add(x, y - EDGE_HEIGHT - h / 2 + 0.05, FRONT + 0.05, 0.6, h, 0.16, colors.edge);
    }
    if (random() < 0.5) {
      const size = 0.35 + random() * 0.8;
      const depth = 1.4 + random() * 9;
      const tone = random() < 0.5 ? colors.soilDark : colors.soilLight;
      // Leicht versetzte Tiefe, damit überlappende Steine nicht flimmern.
      batch.add(x, y - depth, FRONT - random() * 0.05, size * 1.4, size, 0.12, tone);
    }
  }
}

/** Zieltor neben der Strecke, dazu ein Karostreifen quer über die Fahrbahn. */
function addGoal(batch: BoxBatch, [x, y]: Vec): void {
  const z = -2;
  const width = 4;
  for (const side of [0, width]) {
    for (let i = 0; i < 6; i++) batch.add(x + side, y + 0.35 + i * 0.7, z, 0.34, 0.7, 0.34, i % 2 ? '#ffffff' : '#e8413b');
  }
  for (let i = 0; i < 10; i++) {
    for (let row = 0; row < 2; row++) {
      batch.add(x + 0.05 + i * 0.44, y + 4.4 + row * 0.44, z, 0.44, 0.44, 0.44, (i + row) % 2 ? '#ffffff' : '#2b2f3a');
    }
  }
  for (let i = 0; i < 16; i++) {
    for (let row = 0; row < 2; row++) {
      batch.add(x + row * 0.5, y, 1.55 - i * 0.5, 0.5, 0.06, 0.5, (i + row) % 2 ? '#ffffff' : '#2b2f3a');
    }
  }
}

function addBackground(batch: BoxBatch, clouds: BoxBatch, level: LevelData, random: () => number): void {
  const { hills } = themeColors[level.theme];
  const from = level.start[0] - 60;
  const to = level.goal[0] + 80;
  hills.forEach((color, layer) => {
    const z = -15 - layer * 13;
    const step = 4 + layer * 2;
    let height = 2;
    let runStart = from;
    for (let x = from; x < to; x += step) {
      const next = Math.max(0, Math.min(5 + layer * 2, height + Math.round((random() - 0.5) * 5)));
      if (random() < 0.3) batch.add(x + step * 0.5, height - 2.4 + layer, z, step * 0.7, 1.2, 5, color);
      if (next === height) continue;
      // Gleich hohe Stücke werden ein einziger Block, sonst blitzen die Fugen auf.
      batch.add((runStart + x + step) / 2, height - 23 + layer, z, x + step - runStart + 0.1, 40, 9, color);
      runStart = x + step;
      height = next;
    }
    batch.add((runStart + to) / 2, height - 23 + layer, z, Math.max(1, to - runStart), 40, 9, color);
  });
  const { backdrop, liquid, clouds: cloudy = true } = decorations[level.theme];
  backdrop?.(batch, from, to, random);
  // Bis kurz vor die Fahrbahnkante, der Boden verdeckt den Rest.
  if (liquid) batch.add((from + to) / 2, level.killY - 9.2, -3, to - from, 20, 9.2, liquid);
  if (!cloudy) return;
  for (let x = from; x < to; x += 13) {
    const y = 13 + random() * 9;
    const z = -30 - random() * 14;
    const s = 1.6 + random() * 1.4;
    clouds.add(x, y, z, s * 3.2, s, s * 1.6, '#ffffff');
    clouds.add(x + s * 0.5, y + s * 0.7, z, s * 1.7, s, s * 1.4, '#ffffff');
    clouds.add(x - s * 1.3, y - s * 0.1, z + 0.4, s * 1.4, s * 0.7, s * 1.2, '#f4faff');
  }
}
