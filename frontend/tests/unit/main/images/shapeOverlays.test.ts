import { describe, expect, it } from 'vitest';
import {
  applyShapeTransform,
  createShapeOverlay,
  defaultStrokeWidth,
  maxStrokeWidth,
  scaleShapeOverlay,
  shapeTransformer,
} from '@/main/images/dialogs/upload/imageDraw/shapeOverlays';
import { scaleOverlays } from '@/main/images/dialogs/upload/imageOverlay/overlays';
import { createTextOverlay } from '@/main/images/dialogs/upload/imageText/textOverlays';

describe('createShapeOverlay', () => {
  it('starts as a black outline in the image center', () => {
    expect(createShapeOverlay('rect', 800, 480, 0)).toMatchObject({
      kind: 'shape', shape: 'rect', x: 400, y: 240, width: 192, height: 144, rotation: 0, color: 'black', strokeWidth: 6,
    });
  });

  it('gives arrows and lines only a length', () => {
    expect(createShapeOverlay('arrow', 800, 480, 0).height).toBe(0);
    expect(createShapeOverlay('line', 800, 480, 0).height).toBe(0);
  });

  it('offsets further shapes so they do not hide each other', () => {
    const first = createShapeOverlay('ellipse', 800, 480, 0);
    const second = createShapeOverlay('ellipse', 800, 480, 1);

    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBeGreaterThan(first.y);
    expect(second.id).not.toBe(first.id);
  });

  it('scales the line width with the image height', () => {
    expect(defaultStrokeWidth(960)).toBe(12);
    expect(defaultStrokeWidth(10)).toBe(1);
    expect(maxStrokeWidth(480)).toBe(24);
  });
});

describe('applyShapeTransform', () => {
  const rect = { ...createShapeOverlay('rect', 800, 480, 0), width: 100, height: 50, strokeWidth: 4 };

  it('folds both handle scales into the outline and keeps the stroke', () => {
    expect(applyShapeTransform(rect, { x: 10, y: 20, rotation: 30, scaleX: 2, scaleY: 0.5 })).toMatchObject({
      x: 10, y: 20, rotation: 30, width: 200, height: 25, strokeWidth: 4,
    });
  });

  it('never collapses an outline below twice its stroke', () => {
    expect(applyShapeTransform(rect, { x: 0, y: 0, rotation: 0, scaleX: 0.01, scaleY: 0.01 })).toMatchObject({ width: 8, height: 8 });
  });

  it('keeps a line without height', () => {
    const line = { ...createShapeOverlay('line', 800, 480, 0), width: 100 };

    expect(applyShapeTransform(line, { x: 0, y: 0, rotation: 0, scaleX: 1.5, scaleY: 3 })).toMatchObject({ width: 150, height: 0 });
  });
});

describe('shapeTransformer', () => {
  it('lets arrows and lines only change their length', () => {
    expect(shapeTransformer('arrow').enabledAnchors).toEqual(['middle-left', 'middle-right']);
    expect(shapeTransformer('rect').enabledAnchors).toHaveLength(8);
    expect(shapeTransformer('ellipse').keepRatio).toBe(false);
  });
});

describe('scaling to a new crop', () => {
  it('keeps a shape at the same place relative to a larger photo', () => {
    const shape = { ...createShapeOverlay('ellipse', 800, 480, 0), rotation: 15 };

    expect(scaleShapeOverlay(shape, 2)).toMatchObject({ x: 800, y: 480, width: 384, height: 288, strokeWidth: 12, rotation: 15 });
  });

  it('keeps at least a hairline', () => {
    expect(scaleShapeOverlay(createShapeOverlay('line', 800, 480, 0), 0.01).strokeWidth).toBe(1);
  });

  it('scales texts and shapes together', () => {
    const [text, shape] = scaleOverlays([createTextOverlay(800, 480, 0), createShapeOverlay('rect', 800, 480, 0)], 0.5);

    expect(text).toMatchObject({ kind: 'text', x: 200, fontSize: 30 });
    expect(shape).toMatchObject({ kind: 'shape', x: 200, width: 96 });
  });
});
