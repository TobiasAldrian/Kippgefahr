import type { LevelData, Theme, Vec } from '../physik/typen';
import { placeEveningSkyline, placeFestivalProps } from './deko-abend';
import { placeCranes, placeSiteProps } from './deko-baustelle';
import { placeCavern, placeMineProps } from './deko-mine';
import { placeScrapHeaps, placeScrapProps } from './deko-schrottplatz';
import { placeCityProps, placeSkyline } from './deko-stadt';
import { placeDesertProps, placeMesas } from './deko-wueste';
import { plantMeadow } from './deko-wiese';
import { placeSnowPeaks, placeWinterProps } from './deko-winter';
import { placeCircusProps, placeCircusTents } from './deko-zirkus';
import type { BoxBatch } from './kloetzchen';

export interface Decoration {
  /** Deko neben der Fahrbahn, einmal je Bodenstück. */
  props(batch: BoxBatch, line: Vec[], level: LevelData, random: () => number): void;
  /** Großes am Horizont, zusätzlich zu den Hügeln. */
  backdrop?(batch: BoxBatch, from: number, to: number, random: () => number): void;
  /** Farbe von Wasser oder Lava in den Schluchten. */
  liquid?: string;
  /** false = keine Wolken, zum Beispiel unter Tage. */
  clouds?: false;
}

/** Jedes Thema hat seine eigene Datei deko-*.ts und hier eine Zeile. */
export const decorations: Record<Theme, Decoration> = {
  wiese: { props: plantMeadow },
  baustelle: { props: placeSiteProps, backdrop: placeCranes },
  schrottplatz: { props: placeScrapProps, backdrop: placeScrapHeaps },
  stadt: { props: placeCityProps, backdrop: placeSkyline },
  wueste: { props: placeDesertProps, backdrop: placeMesas },
  zirkus: { props: placeCircusProps, backdrop: placeCircusTents },
  winter: { props: placeWinterProps, backdrop: placeSnowPeaks, liquid: '#2f8fd0' },
  mine: { props: placeMineProps, backdrop: placeCavern, liquid: '#ff7a2b', clouds: false },
  abend: { props: placeFestivalProps, backdrop: placeEveningSkyline, liquid: '#5a55b8' },
};
