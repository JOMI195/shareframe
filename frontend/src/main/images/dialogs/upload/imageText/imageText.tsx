import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store';
import { getTextPresets } from '@/store/entities/images/images.slice';
import { createTextPreset, deleteTextPreset, fetchTextPresets } from '@/store/entities/images/images.actions';
import OverlayTool, { OverlayToolProps } from '../imageOverlay/overlayTool';
import TextToolbar from './textToolbar';
import { createDateOverlay, createTextOverlay, MIN_FONT_SIZE, overlayFromPreset, overlayToPreset, TextOverlay } from './textOverlays';

const ImageText: React.FC<OverlayToolProps> = (props) => {
    const dispatch = useAppDispatch();
    const presets = useAppSelector(getTextPresets);

    useEffect(() => {
        if (!presets.loaded) dispatch(fetchTextPresets());
    }, [dispatch, presets.loaded]);

    const texts = props.overlays.filter((overlay): overlay is TextOverlay => overlay.kind === 'text');

    return (
        <OverlayTool
            {...props}
            editableKinds={['text']}
            label="Text-Editor"
            hint="Pfeiltasten verschieben den ausgewählten Text, mit Umschalt in größeren Schritten. Entf löscht ihn."
            renderToolbar={({ image, ready, selectedId, select, add, update, remove }) => (
                <TextToolbar
                    overlays={texts}
                    maxFontSize={image ? Math.round(image.height / 2) : MIN_FONT_SIZE}
                    selected={texts.find((overlay) => overlay.id === selectedId) ?? null}
                    disabled={!ready}
                    onAddText={() => image && add(createTextOverlay(image.width, image.height, texts.length))}
                    onAddDate={() => image && add(createDateOverlay(image.width, image.height, texts.length))}
                    onSelect={select}
                    onChange={update}
                    onDelete={remove}
                    presets={presets.items}
                    savingPreset={presets.saving}
                    onAddPreset={(preset) => image && add(overlayFromPreset(preset, image.width, image.height))}
                    onSavePreset={(overlay) => image && dispatch(createTextPreset(overlayToPreset(overlay, image.width, image.height)))}
                    onDeletePreset={(preset) => dispatch(deleteTextPreset(preset.id))}
                />
            )}
        />
    );
};

export default ImageText;
