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
  eis: { top: ['#c4f0fb', '#b2e8f7'], edge: '#8fd8ef', soil: '#79bfe0', soilDark: '#62a9cf', soilLight: '#9ad6ee' },
  schnee: { top: ['#ffffff', '#f0f8ff'], edge: '#dcecf8', soil: '#93a9c9', soilDark: '#7d94b6', soilLight: '#aabfdb' },
  manege: { top: ['#f6d08a', '#edc278'], edge: '#e8413b', soil: '#7a55b5', soilDark: '#67459e', soilLight: '#9270cb' },
  fels: { top: ['#a597bd', '#998bb2'], edge: '#7c6e98', soil: '#5b4f78', soilDark: '#4b4066', soilLight: '#6e618e' },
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
  zirkus: {
    skyTop: '#6a8dff',
    skyBottom: '#ffe3f1',
    hills: ['#9fd98a', '#b8dfc4', '#c9d9ee'],
    leaves: ['#3fae49', '#57c04f', '#2f9a55'],
  },
  winter: {
    skyTop: '#5aa9e6',
    skyBottom: '#f3fbff',
    hills: ['#e6f3fb', '#cfe3f3', '#bdd5ea'],
    leaves: ['#2f8f6b', '#3a9f78', '#27805f'],
  },
  mine: {
    skyTop: '#1f1a3a',
    skyBottom: '#7a4f8f',
    hills: ['#4c3f6d', '#40345f', '#352a52'],
    leaves: ['#4fd0e0', '#b06fe0', '#7dea9a'],
  },
  abend: {
    skyTop: '#4a3f9f',
    skyBottom: '#ffb27a',
    hills: ['#5f8f7a', '#7a6aa8', '#a06fa6'],
    leaves: ['#3f8f6a', '#4f9f70', '#35805f'],
  },
};
