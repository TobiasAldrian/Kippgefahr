/** Datenformate für Level und Fahrzeuge. Spiel, Tests und (später) der Editor nutzen genau diese. */

export type Vec = [x: number, y: number];

/** Bodenpunkt. Mit "ecke" wird der Punkt nicht geglättet. */
export type GroundPoint = [x: number, y: number] | [x: number, y: number, kind: 'ecke'];

export type SurfaceType =
  | 'gras'
  | 'erde'
  | 'beton'
  | 'asphalt'
  | 'sand'
  | 'eis'
  | 'schnee'
  | 'manege'
  | 'fels';

/** Aussehen der Umgebung: Himmel, Hintergrund und Deko. */
export type Theme =
  | 'wiese'
  | 'baustelle'
  | 'schrottplatz'
  | 'stadt'
  | 'wueste'
  | 'zirkus'
  | 'winter'
  | 'mine'
  | 'abend';

export interface GroundPiece {
  surface: SurfaceType;
  points: GroundPoint[];
}

export type LevelObject =
  /** Feste, unbewegliche Rampe oder Mauer. x/y ist die Mitte, angle in Grad. Mit "look" ein Überhang mit Warnkante. */
  | { type: 'block'; x: number; y: number; w: number; h: number; angle?: number; look?: BlockLook }
  /** Lose Kiste, mit "look" auch als Ziegel, Eisblock oder Dominostein. */
  | { type: 'kiste'; x: number; y: number; w: number; h: number; angle?: number; mass?: number; look?: CrateLook }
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
  | { type: 'ladung'; x: number; y: number; w: number; h: number; mass: number; look?: CargoLook }
  /**
   * Feste Platten, die nach einer Berührung abstürzen, "delay" Sekunden später. Ohne "chase" jede für sich,
   * mit "chase" läuft der Einsturz ab der ersten Berührung mit so vielen m/s über die ganze Brücke.
   */
  | { type: 'bruchbruecke'; from: Vec; to: Vec; planks: number; delay: number; look: BreakLook; chase?: number }
  /**
   * Plattform, die von x/y nach "to" fährt. Ohne "period" startet sie, sobald jemand darauf steht.
   * Mit "period" pendelt sie von allein, eine Runde dauert so viele Sekunden, phase 0 bis 1 ist der Beginn.
   */
  | { type: 'aufzug'; x: number; y: number; w: number; to: Vec; speed: number; period?: number; phase?: number }
  /** Tor, das versinkt, sobald die Abrissbirne den Gong trifft. "gong" ist dessen Mitte. */
  | { type: 'tor'; x: number; y: number; w: number; h: number; gong: Vec }
  /** Garage auf Bodenhöhe: Wer durchfährt, sitzt danach im Fahrzeug mit der id "vehicle". */
  | { type: 'wechsel'; x: number; y: number; vehicle: string }
  /** Loch, in das Heuballen (kiste mit look "heu") genau hineinpassen, "layers" Stück übereinander. x/y ist die Mitte der Öffnung. */
  | { type: 'grube'; x: number; y: number; layers: number }
  /** Große rollende Kugel. Mit "trigger" hängt sie fest, bis das Fahrzeug diese x-Stelle erreicht, und rollt dann mit "push" m/s los. */
  | { type: 'kugel'; x: number; y: number; radius: number; mass: number; look: BallLook; trigger?: number; push?: number }
  /**
   * Hochgeklappte Platte mit Scharnier bei x/y auf Bodenhöhe. Kippt sie über die Senkrechte, fällt sie nach rechts um
   * und bleibt als Brücke liegen. angle über 90 heißt: Sie lehnt sich dem Fahrzeug entgegen.
   */
  | { type: 'klappe'; x: number; y: number; length: number; angle: number; mass: number; look: FlapLook }
  /** Sprungtuch, x/y ist die Mitte der Oberkante. Wirft alles mit "kick" m/s senkrecht zum Tuch zurück. */
  | { type: 'trampolin'; x: number; y: number; w: number; kick: number; angle?: number }
  /**
   * Kanone, x/y ist die Achse des Rohrs. Schluckt das Fahrzeug, schwenkt zwischen den Winkeln from und to
   * (eine Runde dauert "period" Sekunden) und feuert beim nächsten Druck auf Gas mit "speed" m/s.
   */
  | { type: 'kanone'; x: number; y: number; from: number; to: number; period: number; speed: number }
  /** Klappenautomat: lässt sein Stück Ladung fallen, sobald das Fahrzeug die Stelle "trigger" erreicht. */
  | { type: 'spender'; x: number; y: number; trigger: number; w: number; h: number; mass: number; look: CargoLook }
  /**
   * Dynamit. Die Lunte brennt "fuse" Sekunden, ab der Berührung oder ab der x-Stelle "trigger". Alles im Umkreis "radius"
   * fliegt weg, auch das Fahrzeug. Mit "throw" liegt das Dynamit unter einem Stahldeckel, x/y ist die Mitte seiner Oberkante:
   * Wer darauf steht, wird nicht zerstört, sondern mit genau diesem Tempo geworfen. Danach wird nachgeladen.
   */
  | { type: 'dynamit'; x: number; y: number; fuse: number; radius: number; trigger?: number; throw?: Vec }
  /** Felsbrocken im Weg. Nur eine Explosion räumt ihn weg. */
  | { type: 'brocken'; x: number; y: number; w: number; h: number }
  /** Rolltor, x/y ist seine Mitte. Fährt hoch, solange ein Rad auf der Druckplatte "plate" steht, und bleibt oben, bis das Fahrzeug durch ist. */
  | { type: 'schranke'; x: number; y: number; w: number; h: number; plate: Vec }
  /** Looping, x/y ist der tiefste Punkt auf der Fahrbahn. */
  | { type: 'looping'; x: number; y: number; radius: number };

export type CrateLook = 'kiste' | 'heu' | 'ziegel' | 'eis' | 'domino';

export type BallLook = 'schnee';

export type FlapLook = 'stahl' | 'domino';

export type CargoLook = 'kiste' | 'fass' | 'melone';

export type BlockLook = 'eisblock' | 'mauer' | 'sandstein';

export type BreakLook = 'eis' | 'holz' | 'stein';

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
  wheels: WheelData[];
  /** Federweg nach oben in m. */
  suspensionTravel: number;
  /** Aufprall in m/s, ab dem das Fahrzeug zerbricht. */
  crashSpeed: number;
  /** Abstand der Räder von der Fahrzeugmitte in der Tiefe in m, sonst 0,72. Bei 0 gibt es nur ein Rad in der Mitte. */
  track?: number;
  /** So viele Meter Strecke sind mindestens zu sehen, sonst 23. Für lange Fahrzeuge größer wählen. */
  view?: number;
  /** Seitenlage in Grad, ab der das Fahrzeug bei Bodenkontakt als umgekippt gilt, sonst etwa 101. */
  tippedAngle?: number;
  /**
   * Aufricht-Hilfe für Einräder: Drehbeschleunigung in 1/s², Dämpfung in 1/s, volle Hilfe ab "limit" Grad.
   * "relief" ist der Anteil des Motor-Rückstoßes, der den Aufbau nicht nach hinten kippt.
   */
  balance?: { strength: number; damping: number; limit: number; relief: number };
  /** Abrissbirne: x/y ist die Auslegerspitze, Winkel in Grad ab senkrecht nach unten, positiv = nach vorn. */
  crane?: { x: number; y: number; length: number; radius: number; mass: number; minAngle: number; maxAngle: number };
  /** Raketenantrieb: schiebt bei Gas in Blickrichtung, auch in der Luft. Schub in m/s², lässt bis "topSpeed" nach. */
  rocket?: { x: number; y: number; thrust: number; topSpeed: number };
  /**
   * Fliegen: In der Luft stellt sich die Nase bei Gas auf "climb" Grad, ohne Eingabe in Flugrichtung.
   * "turn" ist die Drehbeschleunigung in 1/s², "drag" der Luftwiderstand als Anteil des Tempos je Sekunde.
   */
  flight?: { climb: number; turn: number; drag: number };
  /** Anhänger, von vorn nach hinten. Jeder hängt mit einem Gelenk am vorigen Teil. */
  trailers?: TrailerData[];
  drive: DriveValues;
  model: ModelBox[];
}

export interface TrailerData {
  /** Lage der Anhänger-Mitte und des Gelenks, beides ab der Mitte des Zugfahrzeugs. */
  at: Vec;
  joint: Vec;
  /** So weit knickt das Gelenk in einer Senke ein, in Grad. */
  bend: number;
  /** So weit hängt ein Ende über einem Loch oder einer Kuppe durch, in Grad. Kleine Werte tragen über Löcher. */
  sag: number;
  mass: number;
  body: Vec[][];
  wheels: WheelData[];
  model: ModelBox[];
}

export interface WheelData {
  x: number;
  y: number;
  radius: number;
  width: number;
  mass: number;
  drive: number;
}
