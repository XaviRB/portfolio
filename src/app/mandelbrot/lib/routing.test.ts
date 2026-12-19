import { describe, it, expect } from 'vitest';
import { parseViewerState } from './routing';
import { MAX_ZOOM_DEEP, MIN_ZOOM } from '../types/viewer';

describe('parseViewerState', () => {
  it('parses both viewers from a well-formed hash', () => {
    const v = parseViewerState('#/m@0.25,-0.5,4,0.2/j@0.4,-0.6,2,2.12');
    expect(v.m).toEqual({ xy: [0.25, -0.5], z: 4, theta: 0.2 });
    expect(v.j).toEqual({ xy: [0.4, -0.6], z: 2, theta: 2.12 });
  });

  it('accepts the hash with or without the leading #', () => {
    expect(parseViewerState('/m@1,2,3,4')).toEqual(parseViewerState('#/m@1,2,3,4'));
  });

  it('returns nothing for an empty hash', () => {
    expect(parseViewerState('')).toEqual({});
    expect(parseViewerState('#')).toEqual({});
  });

  it('skips a segment with too few values instead of leaving zoom undefined', () => {
    const v = parseViewerState('#/m@1,2/j@0.4,-0.6,2,2.12');
    expect(v.m).toBeUndefined();
    expect(v.j).toBeDefined();
  });

  it('skips a segment with too many values', () => {
    expect(parseViewerState('#/m@1,2,3,4,5').m).toBeUndefined();
  });

  it('keeps later segments when an earlier one has no @', () => {
    const v = parseViewerState('#/garbage/j@0.4,-0.6,2,2.12');
    expect(v.j).toEqual({ xy: [0.4, -0.6], z: 2, theta: 2.12 });
  });

  it('rejects non-numeric, empty and non-finite values', () => {
    expect(parseViewerState('#/m@a,2,3,4').m).toBeUndefined();
    expect(parseViewerState('#/m@1,,3,4').m).toBeUndefined();
    expect(parseViewerState('#/m@1,2,Infinity,4').m).toBeUndefined();
  });

  it('rejects a zero or negative zoom', () => {
    expect(parseViewerState('#/m@1,2,0,4').m).toBeUndefined();
    expect(parseViewerState('#/m@1,2,-3,4').m).toBeUndefined();
  });

  it('clamps zoom into the supported range', () => {
    expect(parseViewerState('#/m@1,2,0.01,0').m.z).toBe(MIN_ZOOM);
    expect(parseViewerState('#/m@1,2,1e20,0').m.z).toBe(MAX_ZOOM_DEEP);
  });

  it('reads high-precision deep-zoom coordinates', () => {
    const v = parseViewerState('#/m@-0.743643887037158704,0.131825904205311970,1e12,0');
    expect(v.m.xy[0]).toBeCloseTo(-0.7436438870371587, 15);
    expect(v.m.z).toBe(1e12);
  });
});
