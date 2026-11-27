import React from 'react';
import { Arrow, Ellipse, Line, Rect } from 'react-konva';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import DrawingGroup from './drawingGroup';
import { applyShapeTransform, arrowHeadSize, MIN_HIT_PX, ShapeOverlay } from './shapeOverlays';

// Lets the inside of outlines catch the pointer without drawing anything.
const HIT_FILL = 'rgba(0, 0, 0, 0)';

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

const OverlayShape: React.FC<OverlayNodeProps<ShapeOverlay>> = (props) => (
    <DrawingGroup {...props} bakeTransform={applyShapeTransform}>
        <ShapeBody overlay={props.overlay} hitStrokeWidth={Math.max(props.overlay.strokeWidth, MIN_HIT_PX / props.scale)} />
    </DrawingGroup>
);

export default OverlayShape;
