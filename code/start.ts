import './oberflaeche/stil.css';
import { levels, vehicleById } from './daten/katalog';
import { View } from './grafik/szene';
import { Stage, canFullscreen, isFullscreen, isTouchDevice, toggleFullscreen } from './oberflaeche/buehne';
import { TuningPanel } from './oberflaeche/regler';
import type { LossReason } from './physik/simulation';
import { Controls } from './spiel/eingabe';
import { Game } from './spiel/spiel';

const LOSS_TEXT: Record<LossReason, string> = {
  umgekippt: 'Umgekippt!',
  abgestuerzt: 'Abgestürzt!',
  zerstoert: 'Zerlegt!',
  festgefahren: 'Festgefahren!',
  'ladung-verloren': 'Ladung verloren!',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('bild');
const stageElement = $('buehne');
const message = $('meldung');
const startScreen = $('startbild');
const winScreen = $('geschafft');
const clock = $('zeit');

const formatTime = (s: number) => s.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let index = 0;
const view = new View(canvas, stageElement);
const stage = new Stage(stageElement, (w, h) => view.resize(w, h));
stage.layout();

const controls = new Controls(
  canvas,
  (x, y) => stage.toStageX(x, y),
  ({ gas, back }) => {
    stageElement.classList.toggle('gas', gas);
    stageElement.classList.toggle('rueck', back);
  },
);

const game = new Game(view, () => controls.state, {
  onStart(level) {
    message.hidden = true;
    winScreen.hidden = true;
    $('levelname').textContent = level.name;
  },
  onTime(seconds) {
    clock.textContent = formatTime(seconds);
  },
  onLost(reason) {
    message.textContent = LOSS_TEXT[reason];
    message.hidden = false;
  },
  onWon(seconds) {
    $('siegzeit').textContent = `${formatTime(seconds)} s`;
    $('weiter').textContent = index < levels.length - 1 ? 'Nächstes Level' : 'Zurück zu Level 1';
    winScreen.hidden = false;
  },
});

function openLevel(next: number): void {
  index = (next + levels.length) % levels.length;
  game.load(levels[index]);
  // Der Tipp blendet sich nach ein paar Sekunden selbst aus.
  $('tipp').textContent = levels[index].hint;
  $('tipp').getAnimations().forEach((a) => a.play());
}

function startPlaying(next: number): void {
  startScreen.hidden = true;
  game.paused = false;
  openLevel(next);
  if (isTouchDevice() && canFullscreen() && !isFullscreen()) void toggleFullscreen();
}

const panel = new TuningPanel($('reglerfeld'), vehicleById('kleinwagen').drive, (values) => {
  game.setDrive(values);
  $('knopf-regler').classList.toggle('aktiv', values !== null);
});

levels.forEach((level, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = '<small></small><span></span>';
  button.querySelector('small')!.textContent = `Testlevel ${i + 1}`;
  button.querySelector('span')!.textContent = level.name;
  button.addEventListener('click', () => startPlaying(i));
  $('levelwahl').append(button);
});

$('knopf-neu').addEventListener('click', () => game.restart());
$('knopf-regler').addEventListener('click', () => panel.toggle());
$('knopf-menue').addEventListener('click', () => {
  game.paused = true;
  winScreen.hidden = true;
  panel.toggle(false);
  startScreen.hidden = false;
});
$('nochmal').addEventListener('click', () => game.restart());
$('weiter').addEventListener('click', () => openLevel(index + 1));
const fullscreenButton = $('knopf-vollbild');
fullscreenButton.hidden = !canFullscreen();
fullscreenButton.addEventListener('click', () => void toggleFullscreen());

// Klicks auf Knöpfe sollen der Leertaste und Eingabetaste nicht im Weg stehen.
stageElement.addEventListener('click', (e) => (e.target as HTMLElement).closest('button')?.blur());

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!startScreen.hidden) {
    if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') startPlaying(index);
    return;
  }
  if (e.code === 'KeyR') game.restart();
  if (e.code === 'KeyF' && canFullscreen()) void toggleFullscreen();
  if (e.code === 'Enter' && !winScreen.hidden) {
    e.preventDefault();
    openLevel(index + 1);
  }
});

document.body.classList.toggle('touch', isTouchDevice());
openLevel(0);

// Für die automatischen Browser-Tests.
Object.assign(window, { kippgefahr: { game, levels, startPlaying } });
