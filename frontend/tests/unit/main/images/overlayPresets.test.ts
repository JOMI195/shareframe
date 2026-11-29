import { describe, expect, it } from 'vitest';
import { fromPreset, toPreset } from '@/main/images/dialogs/upload/imageOverlay/overlayPresets';
import { createShapeOverlay } from '@/main/images/dialogs/upload/imageDraw/shapeOverlays';
import { createStrokeOverlay } from '@/main/images/dialogs/upload/imageDraw/strokeOverlays';
import { presetLabel } from '@/main/images/dialogs/upload/imageInsert/overlayLabels';

describe('shape presets', () => {
  const arrow = { ...createShapeOverlay('arrow', 800, 480, 0), x: 200, y: 120, width: 240, rotation: 45, color: 'white' as const, strokeWidth: 12 };

  it('stores the shape relative to the photo height', () => {
    expect(toPreset(arrow, 800, 480)).toEqual({
      kind: 'shape', x: 0.25, y: 0.25, rotation: 45, color: 'white',
      data: { shape: 'arrow', width: 0.5, height: 0, stroke_width: 0.025 },
    });
  });

  it('lands at the same spot and size on a photo of another resolution', () => {
    expect(fromPreset(toPreset(arrow, 800, 480), 1600, 960)).toMatchObject({
      kind: 'shape', shape: 'arrow', x: 400, y: 240, width: 480, height: 0, strokeWidth: 24, rotation: 45, color: 'white',
    });
  });
});

describe('stroke presets', () => {
  const stroke = createStrokeOverlay([100, 100, 340, 340], 'black', 6)!;

  it('stores the points relative to the photo height', () => {
    expect(toPreset(stroke, 800, 480)).toMatchObject({
      kind: 'stroke', x: 0.275, y: 0.4583333333333333,
      data: { points: [-0.25, -0.25, 0.25, 0.25], stroke_width: 0.0125 },
    });
  });

  it('keeps every stored point within the allowed range', () => {
    const wide = { ...stroke, points: [-2000, 0, 2000, 0] };
    const preset = toPreset(wide, 800, 480);

    expect(preset.kind === 'stroke' && preset.data.points).toEqual([-1, 0, 1, 0]);
  });

  it('inserts a new stroke at the scaled size', () => {
    const inserted = fromPreset(toPreset(stroke, 800, 480), 1600, 960);

    expect(inserted).toMatchObject({ kind: 'stroke', points: [-240, -240, 240, 240], strokeWidth: 12 });
    expect(inserted.id).not.toBe(stroke.id);
  });
});

describe('presetLabel', () => {
  it('names a preset by its content or type', () => {
    expect(presetLabel(toPreset(createShapeOverlay('ellipse', 800, 480, 0), 800, 480))).toBe('Ellipse');
    expect(presetLabel(toPreset(createStrokeOverlay([0, 0, 10, 10], 'black', 4)!, 800, 480))).toBe('Strich');
  });
});
