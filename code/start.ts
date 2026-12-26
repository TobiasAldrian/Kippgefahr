import './oberflaeche/stil.css';
import { levels, vehicleById } from './daten/katalog';
import { View } from './grafik/szene';
import { Stage, canFullscreen, canSwipeBarsAway, isFullscreen, isTouchDevice, toggleFullscreen } from './oberflaeche/buehne';
import { VolumePanel } from './oberflaeche/lautstaerke';
import { Menu } from './oberflaeche/menue';
import { TuningPanel } from './oberflaeche/regler';
import { formatTime, formatTimeWithUnit } from './oberflaeche/zeit';
import type { LossReason } from './physik/simulation';
import { Controls } from './spiel/eingabe';
import { Game } from './spiel/spiel';
import { BrowserStore } from './spielstand/speicher';
import { Progress } from './spielstand/spielstand';
import { mainSong, songFor } from './ton/lieder';
import { Sound } from './ton/ton';

const LOSS_TEXT: Record<LossReason, string> = {
  umgekippt: 'Umgekippt!',
  abgestuerzt: 'Abgestürzt!',
  zerstoert: 'Zerlegt!',
  festgefahren: 'Festgefahren!',
  'ladung-verloren': 'Ladung verloren!',
  vorbei: 'Vorbeigeflogen!',
};

/** Diese Knöpfe starten eine Fahrt oder einen Probeton, ein Klick dazu wäre doppelt. */
const BUTTONS_WITH_OWN_SOUND = '.karte, #knopf-neu, #nochmal, #weiter, [data-kanal] button';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('bild');
const stageElement = $('buehne');
const message = $('meldung');
const winScreen = $('geschafft');
const clock = $('zeit');

const order = levels.map((level) => level.id);
const store = new BrowserStore();
const progress = new Progress(store);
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

const panel = new TuningPanel($('reglerfeld'), vehicleById(levels[index].vehicle), store, () => {
  game.refreshDrive();
  markTuning();
});
const sound = new Sound();
const volume = new VolumePanel(
  $('tonfeld'),
  store,
  (channel, value) => sound.setVolume(channel, value),
  (channel) => {
    if (channel === 'effects') sound.effect('landung');
    markVolume();
  },
);
const volumeButtons = [$('knopf-ton'), $('ton-menue')];
const markVolume = () => volumeButtons.forEach((button) => button.classList.toggle('stumm', volume.muted));

const markTuning = () => $('knopf-regler').classList.toggle('aktiv', panel.changed);

const game = new Game(view, () => controls.state, (vehicle) => panel.driveFor(vehicle), {
  onStart(level) {
    message.hidden = true;
    winScreen.hidden = true;
    $('levelname').textContent = level.name;
    if (!game.paused) sound.effect('start');
  },
  onVehicle(vehicle) {
    panel.show(vehicle);
    markTuning();
  },
  onAttempt(level) {
    progress.addAttempt(level.id);
  },
  onTime(seconds) {
    clock.textContent = formatTime(seconds);
  },
  onDriveEvent({ kind, strength }) {
    sound.effect(kind, strength);
  },
  onFrame(vehicle, { gas }) {
    sound.engine(vehicle, gas);
  },
  onLost(reason) {
    sound.effect(reason);
    message.textContent = LOSS_TEXT[reason];
    message.hidden = false;
  },
  onWon(seconds, tuned) {
    sound.effect('geschafft');
    const { id } = levels[index];
    const before = progress.of(id).best;
    const record = progress.addWin(id, seconds, !tuned);
    $('siegzeit').textContent = formatTimeWithUnit(seconds);
    $('siegtext').textContent = tuned
      ? 'Mit geänderten Fahrwerten, zählt nicht als Bestzeit'
      : record
        ? before === null ? 'Deine erste Bestzeit' : `Neue Bestzeit! Vorher ${formatTimeWithUnit(before)}`
        : `Bestzeit: ${formatTimeWithUnit(before!)}`;
    $('weiter').textContent = index < levels.length - 1 ? 'Nächstes Level' : 'Zur Levelübersicht';
    winScreen.hidden = false;
  },
});

function openLevel(next: number): void {
  index = next;
  game.load(levels[index]);
  if (!game.paused) sound.music.play(songFor(levels[index].theme));
  // Der Tipp blendet sich nach ein paar Sekunden selbst aus.
  $('tipp').textContent = levels[index].hint;
  $('tipp').getAnimations().forEach((a) => a.play());
}

function startPlaying(next: number): void {
  menu.hide();
  volume.toggle(false);
  game.paused = false;
  openLevel(next);
  if (isTouchDevice() && canFullscreen() && !isFullscreen()) void toggleFullscreen();
}

function openMenu(): void {
  game.paused = true;
  winScreen.hidden = true;
  panel.toggle(false);
  volume.toggle(false);
  sound.music.play(mainSong);
  menu.show();
}

/** Nach einem Sieg: nächstes Level oder, nach dem letzten, zurück zur Übersicht. */
function goOn(): void {
  if (index < levels.length - 1) openLevel(index + 1);
  else openMenu();
}

const menu = new Menu($('startbild'), levels, progress, startPlaying);

$('knopf-neu').addEventListener('click', () => game.restart());
$('knopf-regler').addEventListener('click', () => {
  volume.toggle(false);
  panel.toggle();
});
for (const button of volumeButtons) {
  button.addEventListener('click', () => {
    panel.toggle(false);
    volume.toggle();
  });
}
$('knopf-menue').addEventListener('click', openMenu);
$('nochmal').addEventListener('click', () => game.restart());
$('weiter').addEventListener('click', goOn);

// Vollbild: Wo es der Browser nicht erlaubt, erklärt der Knopf im Menü, wie die Leisten trotzdem verschwinden.
document.documentElement.classList.toggle('wischen', canSwipeBarsAway());
const fullscreenButtons = [$('vollbild-spiel'), $('vollbild-menue')];
fullscreenButtons[0].hidden = !canFullscreen();
fullscreenButtons[1].hidden = !canFullscreen() && !canSwipeBarsAway();
if (canFullscreen()) {
  for (const button of fullscreenButtons) button.addEventListener('click', () => void toggleFullscreen());
} else {
  $('vollbild-menue').addEventListener('click', () => {
    const direction = stage.rotated ? 'links' : 'oben';
    menu.say(`Hier gibt es kein Vollbild. Wisch auf den Karten nach ${direction}, bis die Browserleisten einklappen.`);
  });
}
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(type, () => {
    stageElement.classList.toggle('vollbild', isFullscreen());
    for (const button of fullscreenButtons) button.setAttribute('aria-label', isFullscreen() ? 'Vollbild beenden' : 'Vollbild');
  });
}

// Klicks auf Knöpfe sollen der Leertaste und Eingabetaste nicht im Weg stehen.
stageElement.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button');
  if (!button) return;
  button.blur();
  if (!button.matches(BUTTONS_WITH_OWN_SOUND)) sound.effect('klick');
});

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF' && canFullscreen()) void toggleFullscreen();
  if (menu.visible) {
    if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') startPlaying(progress.nextIndex(order));
    return;
  }
  if (e.code === 'KeyR') game.restart();
  if (e.code === 'Enter' && !winScreen.hidden) {
    e.preventDefault();
    goOn();
  }
});

document.body.classList.toggle('touch', isTouchDevice());
openLevel(index);
sound.music.play(mainSong);
void Promise.all([progress.load(), panel.load(), volume.load()]).then(() => {
  markVolume();
  if (!menu.visible) return;
  openLevel(progress.nextIndex(order));
  menu.show();
});

// Für die automatischen Browser-Tests.
Object.assign(window, { kippgefahr: { game, levels, progress, startPlaying, sound } });
