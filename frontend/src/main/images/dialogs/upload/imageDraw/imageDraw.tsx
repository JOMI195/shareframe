import React from 'react';
import OverlayTool, { OverlayToolProps } from '../imageOverlay/overlayTool';
import DrawToolbar from './drawToolbar';
import { createShapeOverlay, maxStrokeWidth, MIN_STROKE_WIDTH, ShapeOverlay } from './shapeOverlays';

const ImageDraw: React.FC<OverlayToolProps> = (props) => {
    const drawings = props.overlays.filter((overlay): overlay is ShapeOverlay => overlay.kind === 'shape');

    return (
        <OverlayTool
            {...props}
            editableKinds={['shape']}
            label="Zeichen-Editor"
            hint="Pfeiltasten verschieben die ausgewählte Form, mit Umschalt in größeren Schritten. Entf löscht sie."
            renderToolbar={({ image, ready, selectedId, select, add, update, remove }) => (
                <DrawToolbar
                    drawings={drawings}
                    maxStrokeWidth={image ? maxStrokeWidth(image.height) : MIN_STROKE_WIDTH}
                    selected={drawings.find((drawing) => drawing.id === selectedId) ?? null}
                    disabled={!ready}
                    onAddShape={(shape) => image && add(createShapeOverlay(shape, image.width, image.height, drawings.length))}
                    onUndo={() => drawings.length > 0 && remove(drawings[drawings.length - 1].id)}
                    onSelect={select}
                    onChange={update}
                    onDelete={remove}
                />
            )}
        />
    );
};

export default ImageDraw;
