import { describe, expect, it } from 'vitest';
import { boxCenter, clampCenter, fitsSafeArea, normalizeRotation, rotatedHalfExtents } from '@/main/images/dialogs/upload/imageOverlay/geometry';
import { oppositeColor } from '@/main/images/dialogs/upload/imageOverlay/overlayBase';

describe('safe area', () => {
  const safe = { x: 50, y: 20, width: 700, height: 440 };
  const size = { width: 200, height: 100 };

  it('swaps the extents of a quarter turn', () => {
    const half = rotatedHalfExtents(size, 90);

    expect(half.x).toBeCloseTo(50);
    expect(half.y).toBeCloseTo(100);
  });

  it('keeps an overlay inside the safe area untouched', () => {
    expect(clampCenter({ x: 400, y: 240 }, size, 0, safe)).toEqual({ x: 400, y: 240 });
  });

  it('pushes an overlay out of the passepartout', () => {
    expect(clampCenter({ x: 0, y: 480 }, size, 0, safe)).toEqual({ x: 150, y: 410 });
  });

  it('uses the turned size of a rotated overlay', () => {
    const center = clampCenter({ x: 0, y: 0 }, size, 90, safe);

    expect(center.x).toBeCloseTo(100);
    expect(center.y).toBeCloseTo(120);
  });

  it('centers an overlay that is larger than the safe area', () => {
    expect(clampCenter({ x: 0, y: 0 }, { width: 900, height: 100 }, 0, safe).x).toBe(400);
  });

  it('tells whether an overlay fits', () => {
    expect(fitsSafeArea({ x: 400, y: 240 }, size, 0, safe)).toBe(true);
    expect(fitsSafeArea({ x: 100, y: 240 }, size, 0, safe)).toBe(false);
  });

  it('finds the center of a rotated transformer box', () => {
    const center = boxCenter({ x: 100, y: 100, width: 200, height: 100, rotation: Math.PI / 2 });

    expect(center.x).toBeCloseTo(50);
    expect(center.y).toBeCloseTo(200);
  });
});

describe('normalizeRotation', () => {
  it('folds any turn into -180..180', () => {
    expect(normalizeRotation(400)).toBe(40);
    expect(normalizeRotation(-190)).toBe(170);
  });
});

describe('oppositeColor', () => {
  it('swaps black and white', () => {
    expect(oppositeColor('black')).toBe('white');
    expect(oppositeColor('white')).toBe('black');
  });
});
