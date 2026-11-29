import React, { useEffect, useLayoutEffect, useRef } from 'react';
import Konva from 'konva';
import { Group } from 'react-konva';
import { clampCenter } from '../imageOverlay/geometry';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import type { ShapeOverlay } from './shapeOverlays';
import type { StrokeOverlay } from './strokeOverlays';

const CLAMP_TOLERANCE = 0.5;

// Measured like the transformer does, so clamping and resizing agree on what fits.
const outerSize = (node: Konva.Group) => {
    const rect = node.getClientRect({ skipTransform: true });
    return { width: rect.width, height: rect.height };
};

export type NodeTransform = { x: number; y: number; rotation: number; scaleX: number; scaleY: number };

interface DrawingGroupProps<T extends ShapeOverlay | StrokeOverlay> extends OverlayNodeProps<T> {
    bakeTransform: (overlay: T, transform: NodeTransform) => T;
    children: React.ReactNode;
}

// Handles stretch the drawing; the stroke is drawn at its own width again once released.
function DrawingGroup<T extends ShapeOverlay | StrokeOverlay>({
    overlay,
    safe,
    scale,
    editable,
    onSelect,
    onChange,
    onAdjust,
    registerNode,
    bakeTransform,
    children,
}: DrawingGroupProps<T>) {
    const nodeRef = useRef<Konva.Group>(null);

    // A thicker line or a new crop can reach into the passepartout.
    useLayoutEffect(() => {
        const node = nodeRef.current;
        if (!node) return;
        const center = clampCenter(overlay, outerSize(node), overlay.rotation, safe);
        if (Math.abs(center.x - overlay.x) > CLAMP_TOLERANCE || Math.abs(center.y - overlay.y) > CLAMP_TOLERANCE) {
            onAdjust({ ...overlay, ...center });
        }
    }, [overlay, safe, onAdjust]);

    useEffect(() => {
        registerNode(overlay.id, nodeRef.current);
        return () => registerNode(overlay.id, null);
    }, [overlay.id, registerNode]);

    const select = () => onSelect(overlay.id);

    const dragBound = (pos: Konva.Vector2d) => {
        const node = nodeRef.current;
        if (!node) return pos;
        const center = clampCenter({ x: pos.x / scale, y: pos.y / scale }, outerSize(node), node.rotation(), safe);
        return { x: center.x * scale, y: center.y * scale };
    };

    const onTransformEnd = () => {
        const node = nodeRef.current;
        if (!node) return;
        const transform = { x: node.x(), y: node.y(), rotation: node.rotation(), scaleX: node.scaleX(), scaleY: node.scaleY() };
        node.scale({ x: 1, y: 1 });
        onChange(bakeTransform(overlay, transform));
    };

    return (
        <Group
            ref={nodeRef}
            x={overlay.x}
            y={overlay.y}
            rotation={overlay.rotation}
            draggable={editable}
            listening={editable}
            dragBoundFunc={dragBound}
            onMouseDown={select}
            onTouchStart={select}
            onDragStart={select}
            onDragEnd={(e) => onChange({ ...overlay, x: e.target.x(), y: e.target.y() })}
            onTransformEnd={onTransformEnd}
        >
            {children}
        </Group>
    );
}

export default DrawingGroup;
