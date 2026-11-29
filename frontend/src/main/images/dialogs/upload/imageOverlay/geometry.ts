import { Bounds } from '../passepartout';

export interface Point {
    x: number;
    y: number;
}

export interface Size {
    width: number;
    height: number;
}

export const EPSILON = 1e-6;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export const normalizeRotation = (rotation: number) => {
    const turned = ((rotation % 360) + 360) % 360;
    return turned > 180 ? turned - 360 : turned;
};

export const rotatedHalfExtents = (size: Size, rotation: number): Point => {
    const cos = Math.abs(Math.cos(toRadians(rotation)));
    const sin = Math.abs(Math.sin(toRadians(rotation)));
    return {
        x: (size.width * cos + size.height * sin) / 2,
        y: (size.width * sin + size.height * cos) / 2,
    };
};

// Too large for the safe area means centered, so the overflow is even on both sides.
const clampAxis = (value: number, half: number, start: number, length: number) =>
    half * 2 >= length ? start + length / 2 : clamp(value, start + half, start + length - half);

export const clampCenter = (center: Point, size: Size, rotation: number, safe: Bounds): Point => {
    const half = rotatedHalfExtents(size, rotation);
    return {
        x: clampAxis(center.x, half.x, safe.x, safe.width),
        y: clampAxis(center.y, half.y, safe.y, safe.height),
    };
};

export const fitsSafeArea = (center: Point, size: Size, rotation: number, safe: Bounds) => {
    const half = rotatedHalfExtents(size, rotation);
    return (
        center.x - half.x >= safe.x - EPSILON &&
        center.x + half.x <= safe.x + safe.width + EPSILON &&
        center.y - half.y >= safe.y - EPSILON &&
        center.y + half.y <= safe.y + safe.height + EPSILON
    );
};

// Konva hands transformer boxes as top-left corner plus rotation in radians.
export const boxCenter = (box: { x: number; y: number; width: number; height: number; rotation: number }): Point => ({
    x: box.x + (box.width / 2) * Math.cos(box.rotation) - (box.height / 2) * Math.sin(box.rotation),
    y: box.y + (box.width / 2) * Math.sin(box.rotation) + (box.height / 2) * Math.cos(box.rotation),
});
