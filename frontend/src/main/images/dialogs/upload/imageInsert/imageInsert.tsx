import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { getTextPresets } from '@/store/entities/images/images.slice';
import { createTextPreset, deleteTextPreset, fetchTextPresets } from '@/store/entities/images/images.actions';
import OverlayTool, { OverlayToolProps } from '../imageOverlay/overlayTool';
import { InkColor } from '../imageOverlay/overlayBase';
import { createDateOverlay, createTextOverlay, MIN_FONT_SIZE, overlayFromPreset, overlayToPreset } from '../imageText/textOverlays';
import { createShapeOverlay, defaultStrokeWidth, maxStrokeWidth, MIN_STROKE_WIDTH } from '../imageDraw/shapeOverlays';
import { createStrokeOverlay } from '../imageDraw/strokeOverlays';
import InsertToolbar from './insertToolbar';

const ImageInsert: React.FC<OverlayToolProps> = (props) => {
    const dispatch = useAppDispatch();
    const presets = useAppSelector(getTextPresets);
    const [penActive, setPenActive] = useState(false);
    const [penColor, setPenColor] = useState<InkColor>('black');
    const [penWidth, setPenWidth] = useState<number | null>(null);
    const { overlays } = props;
    const drawings = overlays.filter((overlay) => overlay.kind !== 'text');

    useEffect(() => {
        if (!presets.loaded) dispatch(fetchTextPresets());
    }, [dispatch, presets.loaded]);

    return (
        <OverlayTool
            {...props}
            editableKinds={['text', 'shape', 'stroke']}
            label="Bild-Editor"
            hint="Pfeiltasten verschieben das ausgewählte Element, mit Umschalt in größeren Schritten. Entf löscht es. Der Stift zeichnet nur mit Finger oder Maus."
            pen={penActive ? { color: penColor, strokeWidth: penWidth, toOverlay: (path, width) => createStrokeOverlay(path, penColor, width) } : null}
            renderToolbar={({ image, ready, selectedId, select, add, update, remove }) => {
                const insert: typeof add = (overlay) => {
                    setPenActive(false);
                    add(overlay);
                };
                return (
                    <InsertToolbar
                        overlays={overlays}
                        selected={penActive ? null : overlays.find((overlay) => overlay.id === selectedId) ?? null}
                        disabled={!ready}
                        maxFontSize={image ? Math.round(image.height / 2) : MIN_FONT_SIZE}
                        maxStrokeWidth={image ? maxStrokeWidth(image.height) : MIN_STROKE_WIDTH}
                        pen={{
                            active: penActive,
                            color: penColor,
                            strokeWidth: penWidth ?? (image ? defaultStrokeWidth(image.height) : MIN_STROKE_WIDTH),
                        }}
                        canUndo={drawings.length > 0}
                        onAddText={() => image && insert(createTextOverlay(image.width, image.height, overlays.length))}
                        onAddDate={() => image && insert(createDateOverlay(image.width, image.height, overlays.length))}
                        onAddShape={(shape) => image && insert(createShapeOverlay(shape, image.width, image.height, overlays.length))}
                        onTogglePen={() => setPenActive((active) => !active)}
                        onPenChange={({ color, strokeWidth }) => {
                            setPenColor(color);
                            setPenWidth(strokeWidth);
                        }}
                        onUndo={() => drawings.length > 0 && remove(drawings[drawings.length - 1].id)}
                        onSelect={(id) => {
                            setPenActive(false);
                            select(id);
                        }}
                        onChange={update}
                        onDelete={remove}
                        presets={presets.items}
                        savingPreset={presets.saving}
                        onAddPreset={(preset) => image && insert(overlayFromPreset(preset, image.width, image.height))}
                        onSavePreset={(overlay) => image && dispatch(createTextPreset(overlayToPreset(overlay, image.width, image.height)))}
                        onDeletePreset={(preset) => dispatch(deleteTextPreset(preset.id))}
                    />
                );
            }}
        />
    );
};

export default ImageInsert;
