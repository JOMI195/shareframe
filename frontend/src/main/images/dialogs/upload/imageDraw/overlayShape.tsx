import React from 'react';
import { Arrow, Ellipse, Line, Rect } from 'react-konva';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import DrawingGroup from './drawingGroup';
import { applyShapeTransform, arrowHeadSize, MIN_HIT_PX, ShapeOverlay } from './shapeOverlays';

const ShapeBody: React.FC<{ overlay: ShapeOverlay; hitStrokeWidth: number }> = ({ overlay, hitStrokeWidth }) => {
    const { shape, width, height, color, strokeWidth } = overlay;
    // Only the line catches the pointer, so whatever sits inside an outline stays selectable.
    const stroke = { stroke: color, strokeWidth, hitStrokeWidth };
    const ends = [-width / 2, 0, width / 2, 0];
    switch (shape) {
        case 'rect':
            return <Rect x={-width / 2} y={-height / 2} width={width} height={height} fillEnabled={false} {...stroke} />;
        case 'ellipse':
            return <Ellipse radiusX={width / 2} radiusY={height / 2} fillEnabled={false} {...stroke} />;
        case 'line':
            return <Line points={ends} lineCap="round" {...stroke} />;
        case 'arrow':
            return (
                <Arrow
                    points={ends}
                    pointerLength={arrowHeadSize(strokeWidth)}
                    pointerWidth={arrowHeadSize(strokeWidth)}
                    fill={color}
                    lineCap="round"
                    {...stroke}
                />
            );
    }
};

const OverlayShape: React.FC<OverlayNodeProps<ShapeOverlay>> = (props) => (
    <DrawingGroup {...props} bakeTransform={applyShapeTransform}>
        <ShapeBody overlay={props.overlay} hitStrokeWidth={Math.max(props.overlay.strokeWidth, MIN_HIT_PX / props.scale)} />
    </DrawingGroup>
);

export default OverlayShape;
