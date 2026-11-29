import React, { useState } from 'react';
import { Box, Button, Chip, Typography } from '@mui/material';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import EventIcon from '@mui/icons-material/Event';
import CropSquareIcon from '@mui/icons-material/CropSquare';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import HorizontalRuleIcon from '@mui/icons-material/HorizontalRule';
import GestureIcon from '@mui/icons-material/Gesture';
import UndoIcon from '@mui/icons-material/Undo';
import CancelIcon from '@mui/icons-material/Cancel';
import { IOverlayPreset } from '@/types';
import { InkColor } from '../imageOverlay/overlayBase';
import { Overlay } from '../imageOverlay/overlays';
import Row from '../imageOverlay/toolbarRow';
import { actionButtonSx, chipGroupSx, twoColumnsSx } from '../imageOverlay/toolbarStyles';
import DeletePresetDialog from '../imageText/deletePresetDialog';
import TextPanel from '../imageText/textPanel';
import DrawingPanel, { PenPanel } from '../imageDraw/drawingPanel';
import { SHAPES, ShapeType } from '../imageDraw/shapeOverlays';
import { overlayLabels, presetLabel } from './overlayLabels';

const SHAPE_ICONS: Record<ShapeType, React.ReactElement> = {
    rect: <CropSquareIcon />,
    ellipse: <RadioButtonUncheckedIcon />,
    arrow: <ArrowRightAltIcon />,
    line: <HorizontalRuleIcon />,
};

const presetIcon = (preset: IOverlayPreset) => {
    switch (preset.kind) {
        case 'text':
            return <TextFieldsIcon />;
        case 'shape':
            return SHAPE_ICONS[preset.data.shape];
        case 'stroke':
            return <GestureIcon />;
    }
};

interface InsertToolbarProps {
    overlays: Overlay[];
    selected: Overlay | null;
    disabled: boolean;
    maxFontSize: number;
    maxStrokeWidth: number;
    pen: { active: boolean; color: InkColor; strokeWidth: number };
    canUndo: boolean;
    onAddText: () => void;
    onAddDate: () => void;
    onAddShape: (shape: ShapeType) => void;
    onTogglePen: () => void;
    onPenChange: (ink: { color: InkColor; strokeWidth: number }) => void;
    onUndo: () => void;
    onSelect: (id: string) => void;
    onChange: (overlay: Overlay) => void;
    onDelete: (id: string) => void;
    presets: IOverlayPreset[];
    savingPreset: boolean;
    onAddPreset: (preset: IOverlayPreset) => void;
    onSavePreset: (overlay: Overlay) => void;
    onDeletePreset: (preset: IOverlayPreset) => void;
}

const InsertToolbar: React.FC<InsertToolbarProps> = ({
    overlays,
    selected,
    disabled,
    maxFontSize,
    maxStrokeWidth,
    pen,
    canUndo,
    onAddText,
    onAddDate,
    onAddShape,
    onTogglePen,
    onPenChange,
    onUndo,
    onSelect,
    onChange,
    onDelete,
    presets,
    savingPreset,
    onAddPreset,
    onSavePreset,
    onDeletePreset,
}) => {
    const [presetToDelete, setPresetToDelete] = useState<IOverlayPreset | null>(null);
    const labels = overlayLabels(overlays);

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={twoColumnsSx}>
                <Button startIcon={<TextFieldsIcon />} sx={actionButtonSx} onClick={onAddText} disabled={disabled} aria-label="Text hinzufügen">
                    Text
                </Button>
                <Button startIcon={<EventIcon />} sx={actionButtonSx} onClick={onAddDate} disabled={disabled} aria-label="Datum hinzufügen">
                    Datum
                </Button>
                {(Object.keys(SHAPES) as ShapeType[]).map((shape) => (
                    <Button
                        key={shape}
                        startIcon={SHAPE_ICONS[shape]}
                        sx={actionButtonSx}
                        onClick={() => onAddShape(shape)}
                        disabled={disabled}
                        aria-label={`${SHAPES[shape].label} hinzufügen`}
                    >
                        {SHAPES[shape].label}
                    </Button>
                ))}
                <Button
                    startIcon={<GestureIcon />}
                    variant={pen.active ? 'contained' : 'text'}
                    sx={pen.active ? undefined : actionButtonSx}
                    onClick={onTogglePen}
                    disabled={disabled}
                    aria-pressed={pen.active}
                >
                    Stift
                </Button>
                <Button startIcon={<UndoIcon />} sx={actionButtonSx} onClick={onUndo} disabled={disabled || !canUndo}>
                    Rückgängig
                </Button>
            </Box>

            {presets.length > 0 && (
                <Row label="Vorlagen">
                    <Box role="group" aria-label="Vorlagen" sx={chipGroupSx}>
                        {presets.map((preset) => (
                            <Chip
                                key={preset.id}
                                icon={presetIcon(preset)}
                                label={presetLabel(preset)}
                                size="small"
                                variant="outlined"
                                disabled={disabled}
                                onClick={() => onAddPreset(preset)}
                                onDelete={() => setPresetToDelete(preset)}
                                deleteIcon={<CancelIcon titleAccess="Vorlage löschen" />}
                            />
                        ))}
                    </Box>
                </Row>
            )}

            {overlays.length > 0 && (
                <Row label="Elemente">
                    <Box role="group" aria-label="Elemente" sx={chipGroupSx}>
                        {overlays.map((overlay, index) => (
                            <Chip
                                key={overlay.id}
                                label={labels[index]}
                                size="small"
                                color={overlay.id === selected?.id ? 'primary' : 'default'}
                                variant={overlay.id === selected?.id ? 'filled' : 'outlined'}
                                aria-pressed={overlay.id === selected?.id}
                                onClick={() => onSelect(overlay.id)}
                            />
                        ))}
                    </Box>
                </Row>
            )}

            {overlays.length > 0 && !selected && !pen.active && (
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                    Tippe auf ein Element, um es zu bearbeiten.
                </Typography>
            )}

            {pen.active && <PenPanel color={pen.color} strokeWidth={pen.strokeWidth} maxStrokeWidth={maxStrokeWidth} onChange={onPenChange} />}

            {selected?.kind === 'text' && (
                <TextPanel
                    selected={selected}
                    maxFontSize={maxFontSize}
                    savingPreset={savingPreset}
                    onChange={onChange}
                    onSavePreset={onSavePreset}
                    onDelete={onDelete}
                />
            )}

            {(selected?.kind === 'shape' || selected?.kind === 'stroke') && (
                <DrawingPanel
                    selected={selected}
                    maxStrokeWidth={maxStrokeWidth}
                    savingPreset={savingPreset}
                    onChange={onChange}
                    onSavePreset={onSavePreset}
                    onDelete={onDelete}
                />
            )}

            <DeletePresetDialog
                preset={presetToDelete}
                onCancel={() => setPresetToDelete(null)}
                onConfirm={(preset) => {
                    setPresetToDelete(null);
                    onDeletePreset(preset);
                }}
            />
        </Box>
    );
};

export default InsertToolbar;
