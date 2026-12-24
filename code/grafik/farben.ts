import type { SurfaceType, Theme } from '../physik/typen';

export interface SurfaceColors {
  /** Fahrbahn, zwei Töne im Wechsel, damit man das Tempo sieht. */
  top: [string, string];
  edge: string;
  soil: string;
  soilDark: string;
  soilLight: string;
}

export const surfaceColors: Record<SurfaceType, SurfaceColors> = {
  gras: { top: ['#7ed348', '#6fc53c'], edge: '#5bb22f', soil: '#b9753f', soilDark: '#9c5d2f', soilLight: '#d08d54' },
  erde: { top: ['#f0b45a', '#e6a64a'], edge: '#d18d35', soil: '#a86a45', soilDark: '#8c5435', soilLight: '#bf8058' },
  beton: { top: ['#c9d2dc', '#bcc6d1'], edge: '#98a4b2', soil: '#7d8a9a', soilDark: '#6b7787', soilLight: '#8f9cab' },
  asphalt: { top: ['#6d7686', '#646d7d'], edge: '#e9edf2', soil: '#8a93a3', soilDark: '#747d8e', soilLight: '#a2abb9' },
  sand: { top: ['#ffd58a', '#f8c974'], edge: '#e9ae55', soil: '#d98a4e', soilDark: '#c0723b', soilLight: '#eba468' },
};

export interface ThemeColors {
  skyTop: string;
  skyBottom: string;
  hills: string[];
  leaves: string[];
}

export const themeColors: Record<Theme, ThemeColors> = {
  wiese: {
    skyTop: '#4db8ff',
    skyBottom: '#d9f4ff',
    hills: ['#8fd66a', '#a9dfa0', '#bfe6d2'],
    leaves: ['#3fae49', '#57c04f', '#2f9a55'],
  },
  baustelle: {
    skyTop: '#6fc3f7',
    skyBottom: '#ffe6bf',
    hills: ['#dba57c', '#cdb4ae', '#bcc3d6'],
    leaves: ['#c98a3a', '#d99b45', '#b87a35'],
  },
  schrottplatz: {
    skyTop: '#7fb2d9',
    skyBottom: '#ffd9b0',
    hills: ['#a98f86', '#b9a8a6', '#c3bcc6'],
    leaves: ['#8c9a5b', '#9aa866', '#7c8a50'],
  },
  stadt: {
    skyTop: '#58b4f5',
    skyBottom: '#fbe9f2',
    hills: ['#8fc98a', '#a5c9c0', '#b9cfe2'],
    leaves: ['#45b05a', '#5cc065', '#379c58'],
  },
  wueste: {
    skyTop: '#37a9ee',
    skyBottom: '#fff0c4',
    hills: ['#eeb068', '#e8a57c', '#dfb3a4'],
    leaves: ['#4fa65a', '#3f9450', '#63b567'],
  },
};
