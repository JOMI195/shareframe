import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import Konva from 'konva';
import { Label, Tag, Text } from 'react-konva';
import { clampCenter } from '../imageOverlay/geometry';
import { oppositeColor } from '../imageOverlay/overlayBase';
import type { OverlayNodeProps } from '../imageOverlay/overlayEditor';
import {
    applyTransform,
    applyWidthTransform,
    backgroundPadding,
    backgroundRadius,
    FONTS,
    TextOverlay,
    WIDTH_ANCHORS,
    wrapWidth,
} from './textOverlays';

const CLAMP_TOLERANCE = 0.5;
// Konva subtracts the padding again before wrapping, rounding noise must not break a line that fits.
const WRAP_TOLERANCE = 0.5;

const textStyle = (overlay: Pick<TextOverlay, 'text' | 'fontSize' | 'font' | 'bold'>) => ({
    text: overlay.text,
    fontSize: overlay.fontSize,
    fontFamily: FONTS[overlay.font].family,
    fontStyle: overlay.bold ? 'bold' : 'normal',
    padding: backgroundPadding(overlay.fontSize),
});

const measureWidth = (overlay: Parameters<typeof textStyle>[0]) => {
    const text = new Konva.Text(textStyle(overlay));
    const width = text.width();
    text.destroy();
    return width;
};

const centerOffsets = (node: Konva.Label) => {
    node.offsetX(node.width() / 2);
    node.offsetY(node.height() / 2);
};

const OverlayText: React.FC<OverlayNodeProps<TextOverlay>> = ({
    overlay,
    safe,
    scale,
    editable,
    activeAnchor,
    onSelect,
    onChange,
    onAdjust,
    registerNode,
}) => {
    const nodeRef = useRef<Konva.Label>(null);
    const textRef = useRef<Konva.Text>(null);
    const { text, fontSize, font, bold } = overlay;
    const naturalWidth = useMemo(() => measureWidth({ text, fontSize, font, bold }), [text, fontSize, font, bold]);
    const width = wrapWidth(overlay, naturalWidth, safe);
    const isWidthResize = () => WIDTH_ANCHORS.includes(activeAnchor());

    // x/y is the center, so rotation and resizing pivot around the middle of the text.
    useLayoutEffect(() => {
        const node = nodeRef.current;
        if (!node) return;
        centerOffsets(node);
        node.getLayer()?.batchDraw();
    }, [text, fontSize, font, bold, width]);

    // Growing text or a preset from a larger crop can reach into the passepartout.
    useLayoutEffect(() => {
        const node = nodeRef.current;
        if (!node) return;
        const center = clampCenter(overlay, node.size(), overlay.rotation, safe);
        if (Math.abs(center.x - overlay.x) > CLAMP_TOLERANCE || Math.abs(center.y - overlay.y) > CLAMP_TOLERANCE) {
            onAdjust({ ...overlay, ...center });
        }
    }, [overlay, safe, width, onAdjust]);

    useEffect(() => {
        registerNode(overlay.id, nodeRef.current);
        return () => registerNode(overlay.id, null);
    }, [overlay.id, registerNode]);

    const select = () => onSelect(overlay.id);

    const dragBound = (pos: Konva.Vector2d) => {
        const node = nodeRef.current;
        if (!node) return pos;
        const center = clampCenter({ x: pos.x / scale, y: pos.y / scale }, node.size(), node.rotation(), safe);
        return { x: center.x * scale, y: center.y * scale };
    };

    // Side handles change the line width instead of stretching the glyphs.
    const onTransform = () => {
        const node = nodeRef.current;
        const textNode = textRef.current;
        if (!node || !textNode || !isWidthResize()) return;
        textNode.width(Math.max(overlay.fontSize, node.width() * node.scaleX()));
        node.scaleX(1);
        centerOffsets(node);
    };

    const onTransformEnd = () => {
        const node = nodeRef.current;
        const textNode = textRef.current;
        if (!node || !textNode) return;
        if (isWidthResize()) {
            onChange(applyWidthTransform(overlay, { x: node.x(), y: node.y(), width: textNode.width() }));
            return;
        }
        const nodeScale = node.scaleX();
        node.scale({ x: 1, y: 1 });
        onChange(applyTransform(overlay, { x: node.x(), y: node.y(), rotation: node.rotation(), scale: nodeScale }));
    };

    // The padding stays without a background so toggling it does not shift the text.
    return (
        <Label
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
            onTransform={onTransform}
            onTransformEnd={onTransformEnd}
        >
            <Tag
                fill={oppositeColor(overlay.color)}
                cornerRadius={backgroundRadius(overlay.fontSize)}
                visible={overlay.background}
            />
            <Text
                ref={textRef}
                {...textStyle(overlay)}
                width={width + WRAP_TOLERANCE}
                wrap="word"
                align="center"
                fill={overlay.color}
            />
        </Label>
    );
};

export default OverlayText;
