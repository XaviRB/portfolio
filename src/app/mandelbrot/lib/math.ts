import type { RgbColor } from 'react-colorful';
import type { RgbFloatColour } from '../types/viewer';

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Convert RgbColor [0-255] to float array [0-1] for the WebGL shader */
export const Rgb255ColourToFloat = (c: RgbColor): RgbFloatColour =>
  [c.r / 255, c.g / 255, c.b / 255];
