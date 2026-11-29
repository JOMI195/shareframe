import { IOverlayPresetDraft } from '@/types';
import { Overlay } from '../imageOverlay/overlays';
import { SHAPES } from '../imageDraw/shapeOverlays';

const TEXT_LABEL_MAX_LENGTH = 20;
export const STROKE_LABEL = 'Strich';

export const textLabel = (text: string) => {
    const firstLine = text.split('\n')[0].trim() || '…';
    return firstLine.length > TEXT_LABEL_MAX_LENGTH ? `${firstLine.slice(0, TEXT_LABEL_MAX_LENGTH)}…` : firstLine;
};

// Texts show their first line; drawings are numbered per type, so two arrows can be told apart.
export const overlayLabels = (overlays: Overlay[]) => {
    const counts = new Map<string, number>();
    return overlays.map((overlay) => {
        if (overlay.kind === 'text') return textLabel(overlay.text);
        const label = overlay.kind === 'stroke' ? STROKE_LABEL : SHAPES[overlay.shape].label;
        const count = (counts.get(label) ?? 0) + 1;
        counts.set(label, count);
        return `${label} ${count}`;
    });
};

export const presetLabel = (preset: IOverlayPresetDraft) => {
    switch (preset.kind) {
        case 'text':
            return textLabel(preset.data.text);
        case 'shape':
            return SHAPES[preset.data.shape].label;
        case 'stroke':
            return STROKE_LABEL;
    }
};
