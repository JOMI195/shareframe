import { IOverlayPresetDraft } from '@/types';
import { fromPresetPlacement, InkColor, nextOverlayId, toPresetPlacement } from '../imageOverlay/overlayBase';

export type ShapeType = 'rect' | 'ellipse' | 'arrow' | 'line';

export interface ShapeOverlay {
    kind: 'shape';
    id: string;
    shape: ShapeType;
    // center of the shape in cropped-image pixels
    x: number;
    y: number;
    // arrows and lines are only a length, their height stays 0
    width: number;
    height: number;
    rotation: number;
    color: InkColor;
    strokeWidth: number;
}

export const SHAPES: Record<ShapeType, { label: string }> = {
    rect: { label: 'Rechteck' },
    ellipse: { label: 'Ellipse' },
    arrow: { label: 'Pfeil' },
    line: { label: 'Linie' },
};

const WIDTH_RATIO = 0.4;
const HEIGHT_RATIO = 0.3;
const STROKE_RATIO = 0.012;
const MAX_STROKE_RATIO = 0.05;
const ARROW_HEAD_RATIO = 3;
const CASCADE_STEPS = 4;
const CASCADE_RATIO = 0.08;
export const MIN_STROKE_WIDTH = 1;
// Thin lines are hard to hit with a finger, so their hit area has a minimum on-screen width.
export const MIN_HIT_PX = 24;

export const isStraight = (shape: ShapeType) => shape === 'arrow' || shape === 'line';

export const defaultStrokeWidth = (imageHeight: number) => Math.max(MIN_STROKE_WIDTH, Math.round(imageHeight * STROKE_RATIO));

export const maxStrokeWidth = (imageHeight: number) => Math.max(MIN_STROKE_WIDTH, Math.round(imageHeight * MAX_STROKE_RATIO));

export const arrowHeadSize = (strokeWidth: number) => strokeWidth * ARROW_HEAD_RATIO;

// Each new shape lands slightly offset so stacked ones stay distinguishable.
export const createShapeOverlay = (shape: ShapeType, imageWidth: number, imageHeight: number, existingCount: number): ShapeOverlay => {
    const strokeWidth = defaultStrokeWidth(imageHeight);
    const offset = (existingCount % CASCADE_STEPS) * imageHeight * CASCADE_RATIO;
    return {
        kind: 'shape',
        id: nextOverlayId('shape'),
        shape,
        x: imageWidth / 2 + offset,
        y: imageHeight / 2 + offset,
        width: Math.round(imageHeight * WIDTH_RATIO),
        height: isStraight(shape) ? 0 : Math.round(imageHeight * HEIGHT_RATIO),
        rotation: 0,
        color: 'black',
        strokeWidth,
    };
};

export const minShapeSize = (overlay: Pick<ShapeOverlay, 'strokeWidth'>) => overlay.strokeWidth * 2;

export const applyShapeTransform = (
    overlay: ShapeOverlay,
    transform: { x: number; y: number; rotation: number; scaleX: number; scaleY: number }
): ShapeOverlay => ({
    ...overlay,
    x: transform.x,
    y: transform.y,
    rotation: transform.rotation,
    width: Math.max(minShapeSize(overlay), Math.round(overlay.width * transform.scaleX)),
    height: isStraight(overlay.shape) ? 0 : Math.max(minShapeSize(overlay), Math.round(overlay.height * transform.scaleY)),
});

export const scaleShapeOverlay = (overlay: ShapeOverlay, factor: number): ShapeOverlay => ({
    ...overlay,
    x: overlay.x * factor,
    y: overlay.y * factor,
    width: Math.round(overlay.width * factor),
    height: Math.round(overlay.height * factor),
    strokeWidth: Math.max(MIN_STROKE_WIDTH, Math.round(overlay.strokeWidth * factor)),
});

const ALL_ANCHORS = ['top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];

export const shapeTransformer = (shape: ShapeType) => ({
    enabledAnchors: isStraight(shape) ? ['middle-left', 'middle-right'] : ALL_ANCHORS,
    keepRatio: false,
});

type ShapePresetDraft = Extract<IOverlayPresetDraft, { kind: 'shape' }>;

// Every size is stored relative to the photo's height.
export const shapeToPreset = (overlay: ShapeOverlay, imageWidth: number, imageHeight: number): ShapePresetDraft => ({
    kind: 'shape',
    ...toPresetPlacement(overlay, imageWidth, imageHeight),
    data: {
        shape: overlay.shape,
        width: Math.min(2, overlay.width / imageHeight),
        height: Math.min(1, overlay.height / imageHeight),
        stroke_width: Math.min(1, overlay.strokeWidth / imageHeight),
    },
});

export const shapeFromPreset = (preset: ShapePresetDraft, imageWidth: number, imageHeight: number): ShapeOverlay => ({
    kind: 'shape',
    id: nextOverlayId('shape'),
    ...fromPresetPlacement(preset, imageWidth, imageHeight),
    shape: preset.data.shape,
    width: preset.data.width * imageHeight,
    height: preset.data.height * imageHeight,
    strokeWidth: Math.max(MIN_STROKE_WIDTH, Math.round(preset.data.stroke_width * imageHeight)),
});
