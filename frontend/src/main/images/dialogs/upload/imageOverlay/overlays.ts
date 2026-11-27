import { scaleTextOverlay, TextOverlay } from '../imageText/textOverlays';
import { scaleShapeOverlay, ShapeOverlay } from '../imageDraw/shapeOverlays';

export type Overlay = TextOverlay | ShapeOverlay;
export type OverlayKind = Overlay['kind'];

// A new crop changes the photo's pixel size; the frame aspect is fixed, so one factor fits both axes.
export const scaleOverlays = (overlays: Overlay[], factor: number): Overlay[] =>
    overlays.map((overlay) => {
        switch (overlay.kind) {
            case 'text':
                return scaleTextOverlay(overlay, factor);
            case 'shape':
                return scaleShapeOverlay(overlay, factor);
        }
    });
