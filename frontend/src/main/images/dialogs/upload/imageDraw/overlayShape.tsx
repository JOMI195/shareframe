import React, { useEffect, useLayoutEffect, useRef } from 'react';
import Konva from 'konva';
import { Arrow, Ellipse, Group, Line, Rect } from 'react-konva';
import { clampCenter } from '../imageOverlay/geometry';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import { applyShapeTransform, arrowHeadSize, ShapeOverlay } from './shapeOverlays';

const CLAMP_TOLERANCE = 0.5;
// Thin lines are hard to hit with a finger, so their hit area has a minimum on-screen width.
const MIN_HIT_PX = 24;
// Lets the inside of outlines catch the pointer without drawing anything.
const HIT_FILL = 'rgba(0, 0, 0, 0)';

// Measured like the transformer does, so clamping and resizing agree on what fits.
const outerSize = (node: Konva.Group) => {
    const rect = node.getClientRect({ skipTransform: true });
    return { width: rect.width, height: rect.height };
};

const ShapeBody: React.FC<{ overlay: ShapeOverlay; hitStrokeWidth: number }> = ({ overlay, hitStrokeWidth }) => {
    const { shape, width, height, color, strokeWidth } = overlay;
    const stroke = { stroke: color, strokeWidth };
    const ends = [-width / 2, 0, width / 2, 0];
    switch (shape) {
        case 'rect':
            return <Rect x={-width / 2} y={-height / 2} width={width} height={height} fill={HIT_FILL} {...stroke} />;
        case 'ellipse':
            return <Ellipse radiusX={width / 2} radiusY={height / 2} fill={HIT_FILL} {...stroke} />;
        case 'line':
            return <Line points={ends} lineCap="round" hitStrokeWidth={hitStrokeWidth} {...stroke} />;
        case 'arrow':
            return (
                <Arrow
                    points={ends}
                    pointerLength={arrowHeadSize(strokeWidth)}
                    pointerWidth={arrowHeadSize(strokeWidth)}
                    fill={color}
                    lineCap="round"
                    hitStrokeWidth={hitStrokeWidth}
                    {...stroke}
                />
            );
    }
};

const OverlayShape: React.FC<OverlayNodeProps<ShapeOverlay>> = ({
    overlay,
    safe,
    scale,
    editable,
    onSelect,
    onChange,
    registerNode,
}) => {
    const nodeRef = useRef<Konva.Group>(null);

    // A larger stroke or a new crop can reach into the passepartout.
    useLayoutEffect(() => {
        const node = nodeRef.current;
        if (!node) return;
        const center = clampCenter(overlay, outerSize(node), overlay.rotation, safe);
        if (Math.abs(center.x - overlay.x) > CLAMP_TOLERANCE || Math.abs(center.y - overlay.y) > CLAMP_TOLERANCE) {
            onChange({ ...overlay, ...center });
        }
    }, [overlay, safe, onChange]);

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

    // Handles stretch the outline; the stroke is drawn at its own width again once released.
    const onTransformEnd = () => {
        const node = nodeRef.current;
        if (!node) return;
        const transform = { x: node.x(), y: node.y(), rotation: node.rotation(), scaleX: node.scaleX(), scaleY: node.scaleY() };
        node.scale({ x: 1, y: 1 });
        onChange(applyShapeTransform(overlay, transform));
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
            <ShapeBody overlay={overlay} hitStrokeWidth={Math.max(overlay.strokeWidth, MIN_HIT_PX / scale)} />
        </Group>
    );
};

export default OverlayShape;
