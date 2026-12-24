/**
 * Sinus, Kosinus und Arkustangens nur aus Grundrechenarten.
 *
 * Browser runden diese Funktionen in der letzten Stelle unterschiedlich. Kleinste Abweichungen
 * schaukeln sich in der Physik auf, dann wäre eine am PC geprüfte Fahrt auf dem iPhone eine andere.
 * Mit diesen Fassungen (Verfahren nach fdlibm) rechnet das Spiel auf jedem Gerät gleich.
 */

const PIO2_HI = 1.57079632673412561417;
const PIO2_LO = 6.07710050650619224932e-11;
const HALF_PI = Math.PI / 2;

function kernelSin(x: number): number {
  const z = x * x;
  const r =
    8.33333333332248946124e-3 +
    z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)));
  return x + z * x * (-1.66666666666666324348e-1 + z * r);
}

function kernelCos(x: number): number {
  const z = x * x;
  const r =
    z *
    (4.16666666666666019037e-2 +
      z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11)))));
  return 1 - (0.5 * z - z * r);
}

function quarterTurn(x: number, shift: number): number {
  const n = Math.round(x / HALF_PI);
  const rest = x - n * PIO2_HI - n * PIO2_LO;
  switch ((((n + shift) % 4) + 4) % 4) {
    case 0:
      return kernelSin(rest);
    case 1:
      return kernelCos(rest);
    case 2:
      return -kernelSin(rest);
    default:
      return -kernelCos(rest);
  }
}

export const sin = (x: number): number => quarterTurn(x, 0);
export const cos = (x: number): number => quarterTurn(x, 1);

const ATAN = [
  3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1,
  9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2,
  4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2,
];

/** Arkustangens für 0 <= x <= 1, zurückgeführt auf den gut angenäherten Bereich um 0. */
function atanUnit(x: number): number {
  if (x > 0.4375) return 0.4636476090008061 + atanSmall((x - 0.5) / (1 + 0.5 * x));
  return atanSmall(x);
}

function atanSmall(x: number): number {
  const z = x * x;
  let sum = 0;
  for (let i = ATAN.length - 1; i >= 0; i--) sum = ATAN[i] + z * sum;
  return x - x * z * sum;
}

export function atan2(y: number, x: number): number {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ax === 0 && ay === 0) return 0;
  let angle = ay <= ax ? atanUnit(ay / ax) : HALF_PI - atanUnit(ax / ay);
  if (x < 0) angle = Math.PI - angle;
  return y < 0 ? -angle : angle;
}

// Planck greift beim Laden direkt auf Math zu, deshalb müssen die Fassungen dort stehen, bevor Planck lädt.
Object.assign(Math, { sin, cos, atan2 });
