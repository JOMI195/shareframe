import React from 'react';
import { Line } from 'react-konva';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import DrawingGroup from './drawingGroup';
import { MIN_HIT_PX } from './shapeOverlays';
import { applyStrokeTransform, STROKE_STYLE, StrokeOverlay } from './strokeOverlays';

const OverlayStroke: React.FC<OverlayNodeProps<StrokeOverlay>> = (props) => {
    const { points, color, strokeWidth } = props.overlay;
    return (
        <DrawingGroup
            {...props}
            bakeTransform={(overlay, { x, y, rotation, scaleX }) => applyStrokeTransform(overlay, { x, y, rotation, scale: scaleX })}
        >
            <Line
                points={points}
                stroke={color}
                strokeWidth={strokeWidth}
                hitStrokeWidth={Math.max(strokeWidth, MIN_HIT_PX / props.scale)}
                {...STROKE_STYLE}
            />
        </DrawingGroup>
    );
};

export default OverlayStroke;
