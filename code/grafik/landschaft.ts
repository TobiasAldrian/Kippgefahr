import { BufferAttribute, BufferGeometry, Color, Group, Mesh } from 'three';
import { GROUND_DEPTH } from '../physik/objekte';
import type { Simulation } from '../physik/simulation';
import type { LevelData, SurfaceType, Vec } from '../physik/typen';
import { surfaceColors, themeColors } from './farben';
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
    if (level.theme === 'wiese') plantMeadow(near, line, level, random);
    else placeSiteProps(near, line, level, random);
  }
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

function heightOnLine(line: Vec[], x: number): number {
  let lo = 0;
  let hi = line.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (line[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const [x0, y0] = line[lo];
  const [x1, y1] = line[hi];
  return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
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

function plantMeadow(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  const leaves = themeColors[level.theme].leaves;
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 0.7) {
    const roll = random();
    const back = -2.6 - random() * 3.8;
    const y = heightOnLine(line, x);
    if (roll < 0.1) {
      const h = 1.2 + random() * 1.2;
      const size = 1.4 + random() * 0.8;
      const tone = pick(leaves);
      batch.add(x, y + h / 2 - 0.2, back, 0.4, h + 0.4, 0.4, '#8a5a34');
      batch.add(x, y + h + size * 0.35, back, size, size * 0.8, size, tone);
      batch.add(x + 0.1, y + h + size * 0.95, back, size * 0.6, size * 0.5, size * 0.6, tone);
    } else if (roll < 0.2) {
      const s = 0.5 + random() * 0.5;
      batch.add(x, y + s * 0.3, back, s * 1.5, s * 0.9, s, pick(leaves));
    } else if (roll < 0.25) {
      const s = 0.4 + random() * 0.5;
      batch.add(x, y + s * 0.25, back, s * 1.3, s * 0.8, s, '#a9b4bf');
    } else if (roll < 0.62) {
      const z = random() < 0.4 ? 1.35 : back;
      batch.add(x, y + 0.13, z, 0.08, 0.34, 0.08, '#4fa52a');
      batch.add(x, y + 0.34, z, 0.2, 0.16, 0.2, pick(['#ffffff', '#ffd23f', '#ff6fa3', '#ff5a36']));
    }
  }
}

function placeSiteProps(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void {
  for (let x = line[0][0] + 1; x < line[line.length - 1][0] - 1; x += 1.3) {
    const roll = random();
    const z = -2.6 - random() * 3;
    const y = heightOnLine(line, x);
    if (Math.abs(x - level.goal[0]) < 2) continue;
    if (roll < 0.22) {
      batch.add(x, y + 0.04, z, 0.62, 0.1, 0.62, '#ff6a2b');
      batch.add(x, y + 0.26, z, 0.38, 0.36, 0.38, '#ff6a2b');
      batch.add(x, y + 0.5, z, 0.28, 0.16, 0.28, '#ffffff');
      batch.add(x, y + 0.68, z, 0.18, 0.22, 0.18, '#ff6a2b');
    } else if (roll < 0.36) {
      batch.add(x - 0.6, y + 0.4, z, 0.12, 0.9, 0.12, '#5c6675');
      batch.add(x + 0.6, y + 0.4, z, 0.12, 0.9, 0.12, '#5c6675');
      for (let i = 0; i < 4; i++) batch.add(x - 0.6 + i * 0.4, y + 0.8, z + 0.05, 0.4, 0.3, 0.1, i % 2 ? '#ffffff' : '#e8413b');
    } else if (roll < 0.48) {
      for (let i = 0; i < 3; i++) batch.add(x, y + 0.14 + i * 0.26, z, 1.5 - i * 0.3, 0.24, 1.1, i % 2 ? '#d9a05f' : '#c98d4a');
    } else if (roll < 0.56) {
      const s = 0.8 + random() * 0.6;
      batch.add(x, y + s * 0.3, z, s * 1.8, s * 0.7, s * 1.2, '#b98a5c');
      batch.add(x, y + s * 0.8, z, s, s * 0.5, s * 0.7, '#c79a6b');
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
  if (level.theme === 'baustelle') {
    for (let x = from + 30; x < to; x += 48) addCrane(batch, x + random() * 10, -36);
  }
  for (let x = from; x < to; x += 13) {
    const y = 13 + random() * 9;
    const z = -30 - random() * 14;
    const s = 1.6 + random() * 1.4;
    clouds.add(x, y, z, s * 3.2, s, s * 1.6, '#ffffff');
    clouds.add(x + s * 0.5, y + s * 0.7, z, s * 1.7, s, s * 1.4, '#ffffff');
    clouds.add(x - s * 1.3, y - s * 0.1, z + 0.4, s * 1.4, s * 0.7, s * 1.2, '#f4faff');
  }
}

function addCrane(batch: BoxBatch, x: number, z: number): void {
  const color = '#ffc02e';
  const top = 11;
  for (let i = 0; i < 9; i++) batch.add(x, top - 1.6 - i * 1.7, z, 1.1, 1.7, 1.1, i % 2 ? color : '#f0a91e');
  batch.add(x + 4.5, top - 0.4, z, 16, 0.8, 0.9, color);
  batch.add(x - 3.2, top - 1.3, z, 2, 1.8, 1.4, '#6b7787');
  batch.add(x, top + 1, z, 0.8, 2.4, 0.8, '#f0a91e');
  batch.add(x + 9, top - 2.8, z, 0.15, 4.4, 0.15, '#5c6675');
  batch.add(x + 9, top - 5.4, z, 2, 1, 1.4, '#e8413b');
}
