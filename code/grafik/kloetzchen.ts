import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ModelBox } from '../physik/typen';

/** Ein Material für alles: Farben stecken in den Eckpunkten oder Instanzen. */
export const vertexColorMaterial = new MeshLambertMaterial({ vertexColors: true });
const instanceMaterial = new MeshLambertMaterial();
const unitBox = new BoxGeometry(1, 1, 1);
const Z_AXIS = new Vector3(0, 0, 1);

export function paint(geometry: BufferGeometry, color: string): BufferGeometry {
  const c = new Color(color);
  const count = geometry.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

/** Fügt Klötzchen mit leicht abgerundeten Kanten zu einem einzigen Modell zusammen. */
export function buildModel(boxes: ModelBox[], extra: BufferGeometry[] = []): BufferGeometry {
  const parts = boxes.map(([x, y, z, w, h, d, color]) => {
    const radius = Math.min(0.05, w / 4, h / 4, d / 4);
    return paint(new RoundedBoxGeometry(w, h, d, 1, radius).translate(x, y, z), color);
  });
  const all = [...parts, ...extra].map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of all) g.deleteAttribute('uv');
  const merged = mergeGeometries(all);
  for (const g of [...parts, ...extra, ...all]) g.dispose();
  return merged;
}

/** Sammelt viele feste Klötzchen und zeichnet sie in einem einzigen Aufruf. */
export class BoxBatch {
  private readonly matrices: Matrix4[] = [];
  private readonly colors: Color[] = [];

  add(x: number, y: number, z: number, w: number, h: number, d: number, color: string, angle = 0): void {
    const rotation = new Quaternion().setFromAxisAngle(Z_AXIS, angle);
    this.matrices.push(new Matrix4().compose(new Vector3(x, y, z), rotation, new Vector3(w, h, d)));
    this.colors.push(new Color(color));
  }

  /** glow hellt die Schattenseiten auf, zum Beispiel für weiße Wolken. */
  build(shadows: boolean, glow?: string): InstancedMesh {
    const material = glow ? new MeshLambertMaterial({ emissive: glow }) : instanceMaterial;
    const mesh = new InstancedMesh(unitBox, material, this.matrices.length);
    this.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, this.colors[i]);
    });
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    return mesh;
  }
}

/** Zufall mit festem Startwert: Die Deko sieht bei jedem Neustart gleich aus. */
export function seededRandom(text: string): () => number {
  let a = 0;
  for (const ch of text) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
