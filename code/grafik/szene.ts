import {
  AmbientLight,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type BufferGeometry,
  type InstancedMesh,
} from 'three';
import type { Body } from '../physik/planck';
import type { Vehicle } from '../physik/fahrzeug';
import type { Part } from '../physik/objekte';
import type { Pose, Simulation } from '../physik/simulation';
import { CANNON_LENGTH } from '../physik/objekt-kanone';
import type { LevelData, ModelBox, VehicleData, WheelData } from '../physik/typen';
import { surfaceColors, themeColors } from './farben';
import { buildModel, vertexColorMaterial } from './kloetzchen';
import { buildLandscape, groundHeight } from './landschaft';
import { partGeometry, wheelGeometry } from './modelle';
import { wreckingBallGeometry } from './modell-abrissbirne';
import { FUSE_TIP, SHAFT_DROP } from './modell-dynamit';
import { Particles } from './partikel';

const FOV = 26;
/** So viele Meter Strecke sind in der Breite mindestens zu sehen. */
const VISIBLE_WIDTH = 23;
const VISIBLE_HEIGHT = 10.5;

/** So lange federt ein Sprungtuch nach, in Sekunden. */
const BOUNCE_TIME = 0.5;

/** Vorausschau in m, solange eine Kugel höchstens so weit hinter dem Fahrzeug ist. */
const CHASED_LEAD = -3;
const CHASE_DISTANCE = 30;

interface Tracked {
  object: Mesh | Group;
  body: Body;
  part?: Part;
  /** Letzter bekannter Zähler von part.signal und die Zeit seit der letzten Änderung. */
  signal: number;
  since: number;
}

/** Zeichnet eine Simulation. Liest sie nur, verändert sie nie. */
export class View {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 160);
  private readonly sun = new DirectionalLight('#fff4dc', 2.5);
  private readonly particles = new Particles();
  private landscape: Group | null = null;
  private readonly movers = new Group();
  private readonly cars: { group: Group; body: Body; model: ModelBox[] }[] = [];
  private vehicle: Vehicle | null = null;
  private tracked: Tracked[] = [];
  private readonly geometries = new Map<string, BufferGeometry>();
  private readonly pose: Pose = { x: 0, y: 0, angle: 0 };
  private readonly look = { x: 0, y: 0, distance: 30, lead: 0 };
  private baseDistance = 30;
  private visibleWidth = VISIBLE_WIDTH;
  private shake = 0;
  private wasAirborne = false;
  private dustColor = '#ffffff';

  constructor(
    canvas: HTMLCanvasElement,
    private readonly stage: HTMLElement,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.normalBias = 0.04;
    const box = this.sun.shadow.camera;
    box.left = -24;
    box.right = 24;
    box.top = 18;
    box.bottom = -18;
    box.near = 1;
    box.far = 80;
    this.scene.add(
      this.sun,
      this.sun.target,
      new HemisphereLight('#dff1ff', '#c9a27a', 1.5),
      new AmbientLight('#ffffff', 0.35),
      this.movers,
      this.particles.mesh,
    );
  }

  resize(width: number, height: number): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateDistance();
  }

  /** Lange Fahrzeuge bekommen mehr Abstand, Breite und Höhe wachsen gemeinsam. */
  private updateDistance(): void {
    const zoom = this.visibleWidth / VISIBLE_WIDTH;
    const halfTan = Math.tan((FOV * Math.PI) / 360);
    this.baseDistance = zoom * Math.max(VISIBLE_HEIGHT / 2 / halfTan, VISIBLE_WIDTH / 2 / (halfTan * this.camera.aspect));
  }

  /** Baut die Landschaft eines neuen Levels. Beim Neustart desselben Levels nicht nötig. */
  loadLevel(level: LevelData, sim: Simulation): void {
    if (this.landscape) {
      this.scene.remove(this.landscape);
      for (const child of this.landscape.children) {
        if ((child as InstancedMesh).isInstancedMesh) (child as InstancedMesh).dispose();
        else (child as Mesh<BufferGeometry>).geometry.dispose();
      }
    }
    this.landscape = buildLandscape(level, sim);
    this.scene.add(this.landscape);
    const { skyTop, skyBottom } = themeColors[level.theme];
    this.stage.style.background = `linear-gradient(${skyTop}, ${skyBottom} 75%)`;
    this.dustColor = surfaceColors[level.ground[0].surface].soilLight;
  }

  /** Verknüpft die Figuren mit einer frischen Simulation. */
  attach(sim: Simulation): void {
    this.movers.clear();
    this.tracked = [];
    this.particles.clear();
    for (const part of sim.parts) {
      const geometry = this.cached(`${part.kind}-${part.w}-${part.h}-${part.look}`, () => partGeometry(part));
      if (geometry) this.track(solid(geometry), part.body, part);
    }
    this.attachVehicle(sim.vehicle);
    const start = sim.vehicle.chassis.getPosition();
    const lead = this.chased(sim) ? CHASED_LEAD : 4;
    Object.assign(this.look, { x: start.x + lead, y: start.y, lead, distance: this.baseDistance });
    this.shake = 0;
    this.wasAirborne = false;
  }

  /** Baut die Figur des Fahrzeugs, beim Start und nach jedem Fahrzeugwechsel. */
  private attachVehicle(vehicle: Vehicle): void {
    const old = new Set(this.vehicle?.bodies);
    for (const t of this.tracked) if (old.has(t.body)) this.movers.remove(t.object);
    this.tracked = this.tracked.filter((t) => !old.has(t.body));
    this.vehicle = vehicle;
    const data: VehicleData = vehicle.data;
    this.cars.length = 0;
    this.attachSection(data.id, data.model, vehicle.chassis);
    data.trailers?.forEach((trailer, i) => this.attachSection(`${data.id}-anhaenger-${i}`, trailer.model, vehicle.trailers[i]));
    if (vehicle.ball) this.track(solid(this.cached(`birne-${data.id}`, () => wreckingBallGeometry(data.crane!))!), vehicle.ball);
    const wheels = [data, ...(data.trailers ?? [])].flatMap((section) => section.wheels);
    wheels.forEach((wheel, i) => this.attachWheel(wheel, data.track ?? 0.72, vehicle.wheels[i].body));
    this.visibleWidth = data.view ?? VISIBLE_WIDTH;
    this.updateDistance();
  }

  /** Aufbau des Zugfahrzeugs oder eines Anhängers. */
  private attachSection(key: string, model: ModelBox[], body: Body): void {
    const group = new Group();
    group.add(solid(this.cached(key, () => buildModel(model))!));
    this.track(group, body);
    this.cars.push({ group, body, model });
  }

  private attachWheel(wheel: WheelData, track: number, body: Body): void {
    const axle = new Group();
    const geometry = this.cached(`rad-${wheel.radius}-${wheel.width}`, () => wheelGeometry(wheel))!;
    for (const z of track === 0 ? [0] : [-track, track]) {
      const mesh = solid(geometry);
      mesh.position.z = z;
      axle.add(mesh);
    }
    this.track(axle, body);
  }

  /** Jedes Modell wird nur einmal gebaut, damit der Neustart sofort geht. */
  private cached(key: string, build: () => BufferGeometry | null): BufferGeometry | null {
    let geometry = this.geometries.get(key) ?? null;
    if (!geometry && (geometry = build())) this.geometries.set(key, geometry);
    return geometry;
  }

  private track(object: Mesh | Group, body: Body, part?: Part): void {
    this.movers.add(object);
    this.tracked.push({ object, body, part, signal: part?.signal ?? 0, since: Infinity });
  }

  /** Fahrzeug in seine Klötzchen zerlegen. */
  explode(): void {
    for (const { group, body, model } of this.cars) {
      const p = body.getPosition();
      const v = body.getLinearVelocity();
      this.particles.debris(model, p.x, p.y, body.getAngle(), v.x, v.y);
      group.visible = false;
    }
    this.shake = 0.5;
  }

  celebrate(x: number, y: number): void {
    this.particles.confetti(x, y);
  }

  render(sim: Simulation, alpha: number, dt: number): void {
    if (sim.vehicle !== this.vehicle) {
      this.attachVehicle(sim.vehicle);
      const p = sim.vehicle.chassis.getPosition();
      this.particles.confetti(p.x, p.y - 2);
    }
    for (const entry of this.tracked) {
      const { object, body, part } = entry;
      sim.interpolated(body, alpha, this.pose);
      // Teile, die gleich abbrechen oder explodieren, zittern.
      const tremble = part?.cracked && body.isStatic() && part.kind !== 'schranke' ? 0.07 : 0;
      object.position.set(this.pose.x + (Math.random() - 0.5) * tremble, this.pose.y + (Math.random() - 0.5) * tremble, part?.depth ?? 0);
      object.rotation.z = this.pose.angle;
      if (part) this.animatePart(entry, part, dt);
    }
    sim.interpolated(sim.vehicle.chassis, alpha, this.pose);
    this.kickUpDust(sim, dt);
    this.fireRocket(sim.vehicle);
    this.particles.update(dt, (x) => groundHeight(sim, x));
    this.moveCamera(sim, dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Was ein Teil von selbst zeigt: brennende Lunte, Explosion, Mündungsfeuer, federndes Sprungtuch. */
  private animatePart(entry: Tracked, part: Part, dt: number): void {
    const { object } = entry;
    const { x, y } = this.pose;
    const changed = (part.signal ?? 0) !== entry.signal;
    entry.signal = part.signal ?? 0;
    entry.since = changed ? 0 : entry.since + dt;
    object.visible = !part.gone;
    switch (part.kind) {
      case 'dynamit': {
        const base = part.look === 'deckel' ? y - SHAFT_DROP : y;
        if (part.cracked && !part.gone && Math.random() < dt * 60) this.particles.dust(x, base + FUSE_TIP, 0.2, 0, 1.5, Math.random() < 0.5 ? '#ffd23f' : '#fff3b0');
        if (!changed) break;
        this.particles.explosion(x, base + 0.6);
        this.shake = 0.9;
        break;
      }
      case 'kanone': {
        if (!changed) break;
        const cos = Math.cos(this.pose.angle);
        const sin = Math.sin(this.pose.angle);
        this.particles.muzzle(x + cos * CANNON_LENGTH, y + sin * CANNON_LENGTH, cos, sin);
        this.shake = 0.5;
        break;
      }
      case 'trampolin': {
        const left = Math.max(0, 1 - entry.since / BOUNCE_TIME);
        object.scale.y = 1 + Math.cos(entry.since * 40) * left * 1.4;
        break;
      }
      case 'klappe':
        if (changed) this.landingDust(x, y, part.w);
        break;
      case 'schranke':
        if (part.look === 'platte') object.scale.y = part.cracked ? 0.3 : 1;
        break;
    }
  }

  /** Staub entlang einer Platte, die gerade umgefallen ist. */
  private landingDust(x: number, y: number, length: number): void {
    for (let i = 0; i < 24; i++) this.particles.dust(x + (length * i) / 23, y, 1.6, 0, 1, this.dustColor);
    this.shake = Math.max(this.shake, 0.4);
  }

  private kickUpDust(sim: Simulation, dt: number): void {
    const car = sim.vehicle;
    const landed = this.wasAirborne && !car.airborne;
    this.wasAirborne = car.airborne;
    for (const w of car.wheels) {
      if (!w.grounded) continue;
      const p = w.body.getPosition();
      const v = w.body.getLinearVelocity();
      const slip = Math.abs(-w.body.getAngularVelocity() * w.radius - car.forwardSpeed);
      if (landed) {
        for (let i = 0; i < 7; i++) this.particles.dust(p.x, p.y - w.radius, 0, v.x * 0.3 + (i - 3), 0.8, this.dustColor);
      } else if (Math.random() < dt * (slip * 14 + Math.abs(v.x) * 0.9)) {
        this.particles.dust(p.x, p.y - w.radius, (Math.random() - 0.5) * 1.6, v.x * 0.2, 0.3, this.dustColor);
      }
    }
  }

  private fireRocket(vehicle: Vehicle): void {
    const { rocket } = vehicle.data;
    if (!rocket || !vehicle.boosting || !this.cars[0]?.group.visible) return;
    const { x, y, angle } = this.pose;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const v = vehicle.chassis.getLinearVelocity();
    for (let i = 0; i < 2; i++) {
      const color = ['#ffd23f', '#ff8a2b', '#ff5a36', '#fff3b0'][Math.floor(Math.random() * 4)];
      this.particles.dust(x + rocket.x * cos - rocket.y * sin, y + rocket.x * sin + rocket.y * cos, 0, v.x - cos * 9, v.y - sin * 9, color);
    }
  }

  private chased(sim: Simulation): boolean {
    return sim.parts.some(({ kind, body }) => {
      const behind = sim.vehicle.chassis.getPosition().x - body.getPosition().x;
      return kind === 'kugel' && behind > 0 && behind < CHASE_DISTANCE;
    });
  }

  private moveCamera(sim: Simulation, dt: number): void {
    const v = sim.vehicle.chassis.getLinearVelocity();
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const look = this.look;
    // Vorausschau in Fahrtrichtung, bei hohem Tempo etwas weiter weg.
    // Rollt von hinten eine Riesenkugel an, schaut die Kamera zurück, damit man sie kommen sieht.
    const ahead = this.chased(sim) ? CHASED_LEAD : Math.max(0, Math.min(7.5, 3.5 + v.x * 0.3));
    look.lead += (ahead - look.lead) * ease(1.6);
    look.x += (this.pose.x + look.lead - look.x) * ease(14);
    const y = Math.max(this.pose.y, sim.level.killY + 5);
    look.y += (y - look.y) * ease(5);
    const wanted = this.baseDistance * (1 + Math.min(0.22, v.length() * 0.012));
    look.distance += (wanted - look.distance) * ease(1.5);
    this.shake *= Math.exp(-6 * dt);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.camera.position.set(look.x + sx, look.y + 1.7 + look.distance * 0.13 + sy, look.distance);
    this.camera.lookAt(look.x + sx, look.y + 1.7 + sy, 0);
    this.sun.position.set(look.x - 14, look.y + 28, 18);
    this.sun.target.position.set(look.x, look.y, 0);
  }
}

function solid(geometry: BufferGeometry): Mesh {
  const mesh = new Mesh(geometry, vertexColorMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
