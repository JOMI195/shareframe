import React, { useCallback, useEffect, useRef } from 'react';
import type Konva from 'konva';
import { Bounds } from '../passepartout';
import { InkColor } from '../imageOverlay/overlayBase';
import { appendPoint, clampToSafeArea, minPointDistance } from './strokeOverlays';

export interface PenSettings {
    color: InkColor;
    strokeWidth: number;
    // flat x/y pairs in cropped-image pixels
    onStroke: (path: number[]) => void;
}

// The live line is drawn straight on the canvas; React only hears about the finished stroke.
export const usePenDrawing = (
    pen: PenSettings | null,
    stageRef: React.RefObject<Konva.Stage | null>,
    safe: Bounds,
    imageHeight: number
) => {
    const lineRef = useRef<Konva.Line>(null);
    const pathRef = useRef<number[] | null>(null);
    const penRef = useRef(pen);

    useEffect(() => {
        penRef.current = pen;
    }, [pen]);

    const redraw = (path: number[]) => {
        const line = lineRef.current;
        if (!line) return;
        line.points(path);
        line.getLayer()?.batchDraw();
    };

    const pointerPoint = () => {
        const position = stageRef.current?.getRelativePointerPosition();
        return position && pen ? clampToSafeArea(position, pen.strokeWidth, safe) : null;
    };

    const start = () => {
        const point = pointerPoint();
        if (!point) return;
        pathRef.current = [point.x, point.y];
        redraw(pathRef.current);
    };

    const move = () => {
        const path = pathRef.current;
        const point = pointerPoint();
        if (!path || !point) return;
        const next = appendPoint(path, point, minPointDistance(imageHeight));
        if (next === path) return;
        pathRef.current = next;
        redraw(next);
    };

    // Lifting the finger outside the canvas still ends the stroke.
    const finish = useCallback(() => {
        const path = pathRef.current;
        if (!path) return;
        pathRef.current = null;
        const line = lineRef.current;
        line?.points([]);
        line?.getLayer()?.batchDraw();
        penRef.current?.onStroke(path);
    }, []);

    useEffect(() => {
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
        return () => {
            window.removeEventListener('pointerup', finish);
            window.removeEventListener('pointercancel', finish);
        };
    }, [finish]);

    return { lineRef, start, move };
};
