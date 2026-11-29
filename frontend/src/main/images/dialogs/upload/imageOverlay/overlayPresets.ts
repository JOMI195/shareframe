import { IOverlayPresetDraft } from '@/types';
import { textFromPreset, textToPreset } from '../imageText/textOverlays';
import { shapeFromPreset, shapeToPreset } from '../imageDraw/shapeOverlays';
import { strokeFromPreset, strokeToPreset } from '../imageDraw/strokeOverlays';
import { Overlay } from './overlays';

export const toPreset = (overlay: Overlay, imageWidth: number, imageHeight: number): IOverlayPresetDraft => {
    switch (overlay.kind) {
        case 'text':
            return textToPreset(overlay, imageWidth, imageHeight);
        case 'shape':
            return shapeToPreset(overlay, imageWidth, imageHeight);
        case 'stroke':
            return strokeToPreset(overlay, imageWidth, imageHeight);
    }
};

export const fromPreset = (preset: IOverlayPresetDraft, imageWidth: number, imageHeight: number): Overlay => {
    switch (preset.kind) {
        case 'text':
            return textFromPreset(preset, imageWidth, imageHeight);
        case 'shape':
            return shapeFromPreset(preset, imageWidth, imageHeight);
        case 'stroke':
            return strokeFromPreset(preset, imageWidth, imageHeight);
    }
};
