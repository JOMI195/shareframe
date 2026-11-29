import { describe, expect, it } from 'vitest';
import { overlayLabels, textLabel } from '@/main/images/dialogs/upload/imageInsert/overlayLabels';
import { createTextOverlay } from '@/main/images/dialogs/upload/imageText/textOverlays';
import { createShapeOverlay } from '@/main/images/dialogs/upload/imageDraw/shapeOverlays';
import { createStrokeOverlay } from '@/main/images/dialogs/upload/imageDraw/strokeOverlays';

describe('textLabel', () => {
  it('shows the first line, shortened', () => {
    expect(textLabel('Hallo\nWelt')).toBe('Hallo');
    expect(textLabel('Ein sehr langer erster Satz')).toBe('Ein sehr langer erst…');
    expect(textLabel('  ')).toBe('…');
  });
});

describe('overlayLabels', () => {
  it('numbers drawings per type and keeps texts by their content', () => {
    const overlays = [
      createShapeOverlay('arrow', 800, 480, 0),
      createTextOverlay(800, 480, 0, 'Gruß'),
      createStrokeOverlay([0, 0, 10, 10], 'black', 4)!,
      createShapeOverlay('arrow', 800, 480, 1),
      createShapeOverlay('rect', 800, 480, 2),
    ];

    expect(overlayLabels(overlays)).toEqual(['Pfeil 1', 'Gruß', 'Strich 1', 'Pfeil 2', 'Rechteck 1']);
  });
});
