import { scaleTextOverlay, TextOverlay } from '../imageText/textOverlays';
import { scaleShapeOverlay, ShapeOverlay } from '../imageDraw/shapeOverlays';
import { scaleStrokeOverlay, StrokeOverlay } from '../imageDraw/strokeOverlays';

export type Overlay = TextOverlay | ShapeOverlay | StrokeOverlay;
export type OverlayKind = Overlay['kind'];
export type Drawing = ShapeOverlay | StrokeOverlay;

// A new crop changes the photo's pixel size; the frame aspect is fixed, so one factor fits both axes.
export const scaleOverlays = (overlays: Overlay[], factor: number): Overlay[] =>
    overlays.map((overlay) => {
        switch (overlay.kind) {
            case 'text':
                return scaleTextOverlay(overlay, factor);
            case 'shape':
                return scaleShapeOverlay(overlay, factor);
            case 'stroke':
                return scaleStrokeOverlay(overlay, factor);
        }
    });
