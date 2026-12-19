import type { PrecisionFormatter, PrecisionSpecifier } from '../types/viewer';

export const defaultPrecision: PrecisionSpecifier = {
  default: 1e-7,
  floatFixed: 7,
  shortFloatFixed: 2,
};

export const deepZoomPrecision: PrecisionSpecifier = {
  default: 1e-15,
  floatFixed: 18,
  shortFloatFixed: 2,
};

export const PrecisionFormatterFactory = (p: PrecisionSpecifier): PrecisionFormatter => ({
  toFloatDisplay: (n: number) => +n.toFixed(p.floatFixed),
  toFloatDisplayFixed: (n: number) => n.toFixed(p.floatFixed),
  toFloatDisplayShort: (n: number) => n.toFixed(p.shortFloatFixed),
});
