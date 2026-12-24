/** Datenformate für Level und Fahrzeuge. Spiel, Tests und (später) der Editor nutzen genau diese. */

export type Vec = [x: number, y: number];

/** Bodenpunkt. Mit "ecke" wird der Punkt nicht geglättet. */
export type GroundPoint = [x: number, y: number] | [x: number, y: number, kind: 'ecke'];

export type SurfaceType =
  | 'gras'
  | 'erde'
  | 'beton'
  | 'asphalt'
  | 'sand';

/** Aussehen der Umgebung: Himmel, Hintergrund und Deko. */
export type Theme =
  | 'wiese'
  | 'baustelle'
  | 'schrottplatz'
  | 'stadt'
  | 'wueste';

export interface GroundPiece {
  surface: SurfaceType;
  points: GroundPoint[];
}

export type LevelObject =
  /** Feste, unbewegliche Rampe oder Mauer. x/y ist die Mitte, angle in Grad. */
  | { type: 'block'; x: number; y: number; w: number; h: number; angle?: number }
  /** Lose Kiste. */
  | { type: 'kiste'; x: number; y: number; w: number; h: number; angle?: number; mass?: number }
  /** Wippe, drehbar um ihre Mitte. */
  | { type: 'wippe'; x: number; y: number; length: number; maxAngle: number; startAngle?: number }
  /** Hängebrücke aus einzelnen Brettern. */
  | { type: 'bruecke'; from: Vec; to: Vec; planks: number }
  /** Zusammengepresstes Autowrack. Fest, mit "mass" lose, mit "hanging" am Kranmagneten. "color" ist die Lackfarbe. */
  | {
      type: 'schrott';
      x: number;
      y: number;
      w: number;
      h: number;
      angle?: number;
      mass?: number;
      color?: string;
      hanging?: boolean;
    }
  /** Niedriges Tor: y ist die Unterkante des Balkens, ground die Höhe der Straße darunter. */
  | { type: 'durchfahrt'; x: number; y: number; ground: number }
  /** Loser Altreifen, der wegrollen kann. */
  | { type: 'reifen'; x: number; y: number; radius: number; mass?: number }
  /** Wippe mit Motor: schwingt gleichmäßig, period ist die Dauer einer ganzen Schwingung in s, phase 0 bis 1 der Beginn. */
  | { type: 'motorwippe'; x: number; y: number; length: number; maxAngle: number; period: number; phase?: number }
  /** Lose Ladung auf dem Fahrzeug. x/y gelten ab dem Fahrzeug-Startpunkt. Berührt sie den Boden, ist das Level verloren. */
  | { type: 'ladung'; x: number; y: number; w: number; h: number; mass: number; look?: CargoLook };

export type CargoLook = 'kiste' | 'fass' | 'melone';

export interface LevelData {
  format: 1;
  id: string;
  name: string;
  hint: string;
  vehicle: string;
  theme: Theme;
  start: Vec;
  goal: Vec;
  /** Unterhalb dieser Höhe gilt das Fahrzeug als abgestürzt. */
  killY: number;
  ground: GroundPiece[];
  objects: LevelObject[];
  checkpoints: Vec[];
  stars: Vec[];
}

/** Werte, die das Fahrgefühl bestimmen. Alle lassen sich im Spiel per Regler ändern. */
export interface DriveValues {
  /** Schwerkraft in m/s². */
  gravity: number;
  /** Höchsttempo vorwärts in m/s. */
  topSpeed: number;
  /** Höchsttempo rückwärts in m/s. */
  reverseSpeed: number;
  /** Beschleunigung aus dem Stand in m/s². */
  acceleration: number;
  /** Bremskraft in m/s², wenn man gegen die Fahrtrichtung drückt. */
  braking: number;
  /** Ausrollen: Motorbremse in m/s² ohne Eingabe. */
  coasting: number;
  /** Reibung der Reifen. */
  grip: number;
  /** Federung: Eigenfrequenz in Hz (kleiner = weicher). */
  springHz: number;
  /** Federung: Dämpfung (1 = schwingt nicht nach). */
  springDamping: number;
  /** Kippen in der Luft: Drehbeschleunigung in rad/s². */
  airSpin: number;
  /** Kippen in der Luft: höchste Drehgeschwindigkeit in rad/s. */
  airSpinMax: number;
}

/** Ein Klötzchen des 3D-Modells: Mitte x/y/z, Größe w/h/d, Farbe. */
export type ModelBox = [x: number, y: number, z: number, w: number, h: number, d: number, color: string];

export interface VehicleData {
  format: 1;
  id: string;
  name: string;
  mass: number;
  /** Trägheit relativ zu einem Rechteck gleicher Masse und Größe. */
  inertia: number;
  centerOfMass: Vec;
  /** Konvexe Umrisse des Aufbaus, gegen den Uhrzeigersinn. */
  body: Vec[][];
  wheels: { x: number; y: number; radius: number; width: number; mass: number; drive: number }[];
  /** Federweg nach oben in m. */
  suspensionTravel: number;
  /** Aufprall in m/s, ab dem das Fahrzeug zerbricht. */
  crashSpeed: number;
  /** Abstand der Räder von der Fahrzeugmitte in der Tiefe in m, sonst 0,72. Bei 0 gibt es nur ein Rad in der Mitte. */
  track?: number;
  /** So viele Meter Strecke sind mindestens zu sehen, sonst 23. Für lange Fahrzeuge größer wählen. */
  view?: number;
  drive: DriveValues;
  model: ModelBox[];
}
