import { Bounds } from '../passepartout';
import { clamp, Point } from '../imageOverlay/geometry';
import { IOverlayPresetDraft } from '@/types';
import { fromPresetPlacement, InkColor, nextOverlayId, toPresetPlacement } from '../imageOverlay/overlayBase';
import { MIN_STROKE_WIDTH } from './shapeOverlays';

export interface StrokeOverlay {
    kind: 'stroke';
    id: string;
    // center of the stroke's bounding box in cropped-image pixels
    x: number;
    y: number;
    rotation: number;
    // flat x/y pairs relative to the center
    points: number[];
    color: InkColor;
    strokeWidth: number;
}

// Caps memory and redraw cost of one long scribble.
export const MAX_STROKE_POINTS = 2000;
const MIN_POINT_DISTANCE_RATIO = 0.004;

export const STROKE_STYLE = { lineCap: 'round', lineJoin: 'round', tension: 0.4 } as const;

export const STROKE_TRANSFORMER = {
    enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
    keepRatio: true,
};

export const minPointDistance = (imageHeight: number) => Math.max(1, imageHeight * MIN_POINT_DISTANCE_RATIO);

// Keeps the whole pen tip inside the passepartout.
export const clampToSafeArea = (point: Point, strokeWidth: number, safe: Bounds): Point => {
    const inset = Math.min(strokeWidth / 2, safe.width / 2, safe.height / 2);
    return {
        x: clamp(point.x, safe.x + inset, safe.x + safe.width - inset),
        y: clamp(point.y, safe.y + inset, safe.y + safe.height - inset),
    };
};

// Jitter below the minimum distance and points past the cap are dropped.
export const appendPoint = (path: number[], point: Point, minDistance: number): number[] => {
    if (path.length / 2 >= MAX_STROKE_POINTS) return path;
    if (path.length >= 2) {
        const dx = point.x - path[path.length - 2];
        const dy = point.y - path[path.length - 1];
        if (Math.hypot(dx, dy) < minDistance) return path;
    }
    return [...path, point.x, point.y];
};

export const createStrokeOverlay = (path: number[], color: InkColor, strokeWidth: number): StrokeOverlay | null => {
    if (path.length < 4) return null;
    const xs = path.filter((_, index) => index % 2 === 0);
    const ys = path.filter((_, index) => index % 2 === 1);
    const center = {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
    return {
        kind: 'stroke',
        id: nextOverlayId('stroke'),
        x: center.x,
        y: center.y,
        rotation: 0,
        points: path.map((value, index) => value - (index % 2 === 0 ? center.x : center.y)),
        color,
        strokeWidth,
    };
};

export const applyStrokeTransform = (
    overlay: StrokeOverlay,
    transform: { x: number; y: number; rotation: number; scale: number }
): StrokeOverlay => ({
    ...overlay,
    x: transform.x,
    y: transform.y,
    rotation: transform.rotation,
    points: overlay.points.map((value) => value * transform.scale),
});

export const scaleStrokeOverlay = (overlay: StrokeOverlay, factor: number): StrokeOverlay => ({
    ...overlay,
    x: overlay.x * factor,
    y: overlay.y * factor,
    points: overlay.points.map((value) => value * factor),
    strokeWidth: Math.max(MIN_STROKE_WIDTH, Math.round(overlay.strokeWidth * factor)),
});

type StrokePresetDraft = Extract<IOverlayPresetDraft, { kind: 'stroke' }>;

// Points and line width are stored relative to the photo's height.
export const strokeToPreset = (overlay: StrokeOverlay, imageWidth: number, imageHeight: number): StrokePresetDraft => ({
    kind: 'stroke',
    ...toPresetPlacement(overlay, imageWidth, imageHeight),
    data: {
        points: overlay.points.map((value) => clamp(value / imageHeight, -1, 1)),
        stroke_width: Math.min(1, overlay.strokeWidth / imageHeight),
    },
});

export const strokeFromPreset = (preset: StrokePresetDraft, imageWidth: number, imageHeight: number): StrokeOverlay => ({
    kind: 'stroke',
    id: nextOverlayId('stroke'),
    ...fromPresetPlacement(preset, imageWidth, imageHeight),
    points: preset.data.points.map((value) => value * imageHeight),
    strokeWidth: Math.max(MIN_STROKE_WIDTH, Math.round(preset.data.stroke_width * imageHeight)),
});
