export type LocationZone = 'front' | 'central' | 'activity' | 'support';

export interface CampusLocation {
  id: string;
  numberLabel: string;
  name: string;
  shortName: string;
  zone: LocationZone;
  zoneLabel: string;
  description: string;
  position: [number, number, number];
  labelOffset: [number, number, number];
  cameraOffset: [number, number, number];
  targetOffset?: [number, number, number];
  accentColor: string;
}

export type TimePreset = 'morning' | 'day' | 'sunset' | 'night';

export type WeatherMode = 'clear' | 'rain';

