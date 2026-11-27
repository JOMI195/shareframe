import React, { useState } from 'react';
import OverlayTool, { OverlayToolProps } from '../imageOverlay/overlayTool';
import { InkColor } from '../imageOverlay/overlayBase';
import DrawToolbar, { Drawing } from './drawToolbar';
import { createShapeOverlay, defaultStrokeWidth, maxStrokeWidth, MIN_STROKE_WIDTH } from './shapeOverlays';
import { createStrokeOverlay } from './strokeOverlays';

const isDrawing = (overlay: OverlayToolProps['overlays'][number]): overlay is Drawing =>
    overlay.kind === 'shape' || overlay.kind === 'stroke';

const ImageDraw: React.FC<OverlayToolProps> = (props) => {
    const [penActive, setPenActive] = useState(false);
    const [penColor, setPenColor] = useState<InkColor>('black');
    const [penWidth, setPenWidth] = useState<number | null>(null);
    const drawings = props.overlays.filter(isDrawing);

    return (
        <OverlayTool
            {...props}
            editableKinds={['shape', 'stroke']}
            label="Zeichen-Editor"
            hint="Pfeiltasten verschieben die ausgewählte Form, mit Umschalt in größeren Schritten. Entf löscht sie. Der Stift zeichnet nur mit Finger oder Maus."
            pen={penActive ? { color: penColor, strokeWidth: penWidth, toOverlay: (path, width) => createStrokeOverlay(path, penColor, width) } : null}
            renderToolbar={({ image, ready, selectedId, select, add, update, remove }) => (
                <DrawToolbar
                    drawings={drawings}
                    maxStrokeWidth={image ? maxStrokeWidth(image.height) : MIN_STROKE_WIDTH}
                    selected={penActive ? null : drawings.find((drawing) => drawing.id === selectedId) ?? null}
                    disabled={!ready}
                    pen={{
                        active: penActive,
                        color: penColor,
                        strokeWidth: penWidth ?? (image ? defaultStrokeWidth(image.height) : MIN_STROKE_WIDTH),
                    }}
                    onTogglePen={() => setPenActive((active) => !active)}
                    onPenChange={({ color, strokeWidth }) => {
                        setPenColor(color);
                        setPenWidth(strokeWidth);
                    }}
                    onAddShape={(shape) => {
                        if (!image) return;
                        setPenActive(false);
                        add(createShapeOverlay(shape, image.width, image.height, drawings.length));
                    }}
                    onUndo={() => drawings.length > 0 && remove(drawings[drawings.length - 1].id)}
                    onSelect={(id) => {
                        setPenActive(false);
                        select(id);
                    }}
                    onChange={update}
                    onDelete={remove}
                />
            )}
        />
    );
};

export default ImageDraw;
