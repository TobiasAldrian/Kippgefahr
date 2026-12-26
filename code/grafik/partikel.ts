import { BoxGeometry, Color, DynamicDrawUsage, Euler, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import type { ModelBox } from '../physik/typen';

const MAX = 420;

interface Particle {
  life: number;
  duration: number;
  position: Vector3;
  velocity: Vector3;
  size: Vector3;
  rotation: Euler;
  spin: number;
  gravity: number;
  bounce: boolean;
  shrink: boolean;
}

/** Staub, Trümmer und Konfetti als kleine Klötzchen. Reine Optik, ohne Einfluss auf die Physik. */
export class Particles {
  readonly mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial(), MAX);
  private readonly list: Particle[] = [];
  private next = 0;
  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly scale = new Vector3();
  private readonly color = new Color();

  constructor() {
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    const hidden = new Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX; i++) {
      this.mesh.setMatrixAt(i, hidden);
      this.mesh.setColorAt(i, this.color);
      this.list.push({
        life: 0,
        duration: 1,
        position: new Vector3(),
        velocity: new Vector3(),
        size: new Vector3(),
        rotation: new Euler(),
        spin: 0,
        gravity: 0,
        bounce: false,
        shrink: true,
      });
    }
  }

  clear(): void {
    for (const p of this.list) p.life = Math.min(p.life, 0.0001);
  }

  dust(x: number, y: number, z: number, vx: number, vy: number, color: string): void {
    const s = 0.1 + Math.random() * 0.16;
    const p = this.spawn(color, 0.35 + Math.random() * 0.35);
    p.position.set(x, y, z);
    p.velocity.set(vx + rnd(1), vy + Math.random() * 1.4, rnd(1.2));
    p.size.setScalar(s);
    p.gravity = 3;
  }

  /** Feuerball mit Rauch und Splittern. */
  explosion(x: number, y: number): void {
    const colors = ['#fff3b0', '#ffd23f', '#ff8a2b', '#ff5a36', '#6b6475', '#4c4658'];
    for (let i = 0; i < 80; i++) {
      const smoke = i % 6 > 3;
      const angle = Math.random() * 2 * Math.PI;
      const speed = smoke ? 1 + Math.random() * 4 : 4 + Math.random() * 12;
      const p = this.spawn(colors[i % 6], smoke ? 0.9 + Math.random() * 0.8 : 0.35 + Math.random() * 0.4);
      p.position.set(x + rnd(0.5), y + rnd(0.4), rnd(1));
      p.velocity.set(Math.cos(angle) * speed, Math.sin(angle) * speed + 2, rnd(4));
      p.size.setScalar(smoke ? 0.6 + Math.random() * 0.9 : 0.3 + Math.random() * 0.7);
      p.gravity = smoke ? -2 : 6;
    }
  }

  /** Mündungsfeuer der Kanone in Richtung cos/sin. */
  muzzle(x: number, y: number, cos: number, sin: number): void {
    const colors = ['#ffd23f', '#ff8a2b', '#f4f4f8', '#d5d5e0'];
    for (let i = 0; i < 44; i++) {
      const p = this.spawn(colors[i % 4], 0.4 + Math.random() * 0.6);
      const speed = 2 + Math.random() * 8;
      p.position.set(x, y, rnd(0.6));
      p.velocity.set(cos * speed + rnd(2), sin * speed + rnd(2), rnd(2));
      p.size.setScalar(0.25 + Math.random() * 0.5);
      p.gravity = -1;
    }
  }

  confetti(x: number, y: number): void {
    const colors = ['#ff5a36', '#ffd23f', '#3fae49', '#2f7de1', '#ff6fa3', '#ffffff'];
    for (let i = 0; i < 90; i++) {
      const p = this.spawn(colors[i % colors.length], 1.6 + Math.random() * 1.2);
      p.position.set(x + rnd(1.5), y + 3 + rnd(1), rnd(1.6));
      p.velocity.set(rnd(7), 3 + Math.random() * 7, rnd(3));
      p.size.set(0.2, 0.06, 0.14);
      p.gravity = 9;
      p.bounce = true;
    }
  }

  /** Zerlegt ein Fahrzeugmodell in seine Klötzchen. */
  debris(boxes: ModelBox[], x: number, y: number, angle: number, vx: number, vy: number): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const [bx, by, bz, w, h, d, color] of boxes) {
      const p = this.spawn(color, 2.5);
      p.position.set(x + bx * cos - by * sin, y + bx * sin + by * cos, bz);
      p.velocity.set(vx * 0.4 + bx * 2 + rnd(3), Math.max(0, -vy * 0.2) + 3 + Math.random() * 5, bz * 2 + rnd(2));
      p.size.set(Math.min(w, 1.1), Math.min(h, 0.5), Math.min(d, 0.8));
      p.rotation.set(0, 0, angle);
      p.gravity = 14;
      p.bounce = true;
      p.shrink = false;
    }
  }

  update(dt: number, heightAt: (x: number) => number | null): void {
    this.list.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt;
      p.velocity.y -= p.gravity * dt;
      p.position.addScaledVector(p.velocity, dt);
      p.rotation.x += p.spin * dt;
      p.rotation.z += p.spin * 0.7 * dt;
      if (p.bounce && p.velocity.y < 0) {
        const floor = heightAt(p.position.x);
        if (floor !== null && p.position.y < floor + p.size.y / 2 && p.position.y > floor - 1.5) {
          p.position.y = floor + p.size.y / 2;
          p.velocity.y *= -0.35;
          p.velocity.x *= 0.6;
          p.velocity.z *= 0.6;
          p.spin *= 0.5;
        }
      }
      const left = Math.max(0, p.life / p.duration);
      const factor = p.life <= 0 ? 0 : p.shrink ? left : Math.min(1, left * 5);
      this.scale.copy(p.size).multiplyScalar(factor);
      this.matrix.compose(p.position, this.quaternion.setFromEuler(p.rotation), this.scale);
      this.mesh.setMatrixAt(i, this.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private spawn(color: string, duration: number): Particle {
    const index = this.next;
    this.next = (this.next + 1) % MAX;
    this.mesh.setColorAt(index, this.color.set(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    const p = this.list[index];
    p.life = p.duration = duration;
    p.spin = rnd(9);
    p.rotation.set(rnd(3), rnd(3), rnd(3));
    p.bounce = false;
    p.shrink = true;
    return p;
  }
}

const rnd = (range: number) => (Math.random() - 0.5) * 2 * range;
