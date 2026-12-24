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
};
