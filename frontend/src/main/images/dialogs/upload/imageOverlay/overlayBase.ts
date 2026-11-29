import { clamp, normalizeRotation } from './geometry';

export type InkColor = 'black' | 'white';

let idCounter = 0;

export const nextOverlayId = (kind: string) => `${kind}-${Date.now()}-${++idCounter}`;

export const oppositeColor = (color: InkColor): InkColor => (color === 'black' ? 'white' : 'black');

interface Placement {
    x: number;
    y: number;
    rotation: number;
    color: InkColor;
}

// Presets store the center relative to the photo, so they land at the same spot on any crop.
export const toPresetPlacement = (overlay: Placement, imageWidth: number, imageHeight: number): Placement => ({
    x: clamp(overlay.x / imageWidth, 0, 1),
    y: clamp(overlay.y / imageHeight, 0, 1),
    rotation: normalizeRotation(overlay.rotation),
    color: overlay.color,
});

export const fromPresetPlacement = (preset: Placement, imageWidth: number, imageHeight: number): Placement => ({
    x: preset.x * imageWidth,
    y: preset.y * imageHeight,
    rotation: preset.rotation,
    color: preset.color,
});
