import type { LevelData, VehicleData } from '../physik/typen';

const levelFiles = import.meta.glob<LevelData>('../../levels/*.json', { eager: true, import: 'default' });
const vehicleFiles = import.meta.glob<VehicleData>('../../fahrzeuge/*.json', { eager: true, import: 'default' });

/** Alle Level in der Reihenfolge ihrer Dateinamen. */
export const levels: LevelData[] = Object.keys(levelFiles)
  .sort()
  .map((path) => levelFiles[path]);

const vehicles = new Map(Object.values(vehicleFiles).map((v) => [v.id, v]));

export function vehicleById(id: string): VehicleData {
  const vehicle = vehicles.get(id);
  if (!vehicle) throw new Error(`Unbekanntes Fahrzeug: ${id}`);
  return vehicle;
}
