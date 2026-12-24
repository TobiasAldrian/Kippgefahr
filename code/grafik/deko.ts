import type { LevelData, Theme, Vec } from '../physik/typen';
import { placeCranes, placeSiteProps } from './deko-baustelle';
import { placeScrapHeaps, placeScrapProps } from './deko-schrottplatz';
import { placeCityProps, placeSkyline } from './deko-stadt';
import { placeDesertProps, placeMesas } from './deko-wueste';
import { plantMeadow } from './deko-wiese';
import type { BoxBatch } from './kloetzchen';

export interface Decoration {
  /** Deko neben der Fahrbahn, einmal je Bodenstück. */
  props(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void;
  /** Großes am Horizont, zusätzlich zu den Hügeln. */
  backdrop?(batch: BoxBatch, from: number, to: number, random: () => number): void;
}

/** Jedes Thema hat seine eigene Datei deko-*.ts und hier eine Zeile. */
export const decorations: Record<Theme, Decoration> = {
  wiese: { props: plantMeadow },
  baustelle: { props: placeSiteProps, backdrop: placeCranes },
  schrottplatz: { props: placeScrapProps, backdrop: placeScrapHeaps },
  stadt: { props: placeCityProps, backdrop: placeSkyline },
  wueste: { props: placeDesertProps, backdrop: placeMesas },
};
