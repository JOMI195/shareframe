import { describe, expect, it } from 'vitest';
import {
  appendPoint,
  applyStrokeTransform,
  clampToSafeArea,
  createStrokeOverlay,
  MAX_STROKE_POINTS,
  minPointDistance,
  scaleStrokeOverlay,
} from '@/main/images/dialogs/upload/imageDraw/strokeOverlays';

describe('appendPoint', () => {
  it('adds points that moved far enough', () => {
    expect(appendPoint([0, 0], { x: 3, y: 4 }, 5)).toEqual([0, 0, 3, 4]);
  });

  it('drops jitter below the minimum distance', () => {
    const path = [0, 0];

    expect(appendPoint(path, { x: 1, y: 1 }, 5)).toBe(path);
  });

  it('always takes the first point', () => {
    expect(appendPoint([], { x: 7, y: 8 }, 5)).toEqual([7, 8]);
  });

  it('stops at the point cap', () => {
    const full = Array.from({ length: MAX_STROKE_POINTS * 2 }, (_, index) => index * 10);

    expect(appendPoint(full, { x: 1e6, y: 1e6 }, 1)).toBe(full);
  });

  it('scales the minimum distance with the photo', () => {
    expect(minPointDistance(1000)).toBe(4);
    expect(minPointDistance(10)).toBe(1);
  });
});

describe('clampToSafeArea', () => {
  const safe = { x: 50, y: 20, width: 700, height: 440 };

  it('keeps the pen tip inside the passepartout', () => {
    expect(clampToSafeArea({ x: 0, y: 1000 }, 10, safe)).toEqual({ x: 55, y: 455 });
  });

  it('leaves points inside alone', () => {
    expect(clampToSafeArea({ x: 400, y: 200 }, 10, safe)).toEqual({ x: 400, y: 200 });
  });
});

describe('createStrokeOverlay', () => {
  it('centers the points on their bounding box', () => {
    const stroke = createStrokeOverlay([100, 100, 200, 150, 300, 100], 'white', 6)!;

    expect(stroke).toMatchObject({ kind: 'stroke', x: 200, y: 125, rotation: 0, color: 'white', strokeWidth: 6 });
    expect(stroke.points).toEqual([-100, -25, 0, 25, 100, -25]);
  });

  it('ignores a tap without movement', () => {
    expect(createStrokeOverlay([100, 100], 'black', 6)).toBeNull();
  });
});

describe('transforming a stroke', () => {
  const stroke = createStrokeOverlay([0, 0, 100, 50], 'black', 6)!;

  it('folds the handle scale into the points and keeps the line width', () => {
    expect(applyStrokeTransform(stroke, { x: 10, y: 20, rotation: 45, scale: 2 })).toMatchObject({
      x: 10, y: 20, rotation: 45, points: [-100, -50, 100, 50], strokeWidth: 6,
    });
  });

  it('keeps its place relative to a new crop', () => {
    expect(scaleStrokeOverlay(stroke, 0.5)).toMatchObject({ x: 25, y: 12.5, points: [-25, -12.5, 25, 12.5], strokeWidth: 3 });
  });
});
