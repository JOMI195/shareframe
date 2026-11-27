import React from 'react';
import { Box, Button, Chip, Slider, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import CropSquareIcon from '@mui/icons-material/CropSquare';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import HorizontalRuleIcon from '@mui/icons-material/HorizontalRule';
import GestureIcon from '@mui/icons-material/Gesture';
import UndoIcon from '@mui/icons-material/Undo';
import DeleteIcon from '@mui/icons-material/Delete';
import { InkColor } from '../imageOverlay/overlayBase';
import Row from '../imageOverlay/toolbarRow';
import { actionButtonSx, twoColumnsSx } from '../imageOverlay/toolbarStyles';
import { MIN_STROKE_WIDTH, ShapeOverlay, SHAPES, ShapeType } from './shapeOverlays';
import { StrokeOverlay } from './strokeOverlays';

export type Drawing = ShapeOverlay | StrokeOverlay;

const SHAPE_ICONS: Record<ShapeType, React.ReactElement> = {
    rect: <CropSquareIcon />,
    ellipse: <RadioButtonUncheckedIcon />,
    arrow: <ArrowRightAltIcon />,
    line: <HorizontalRuleIcon />,
};

const STROKE_LABEL = 'Strich';

const drawingLabel = (drawing: Drawing) => (drawing.kind === 'stroke' ? STROKE_LABEL : SHAPES[drawing.shape].label);

// Numbered per type, so two arrows can be told apart in the list.
const chipLabels = (drawings: Drawing[]) => {
    const counts = new Map<string, number>();
    return drawings.map((drawing) => {
        const label = drawingLabel(drawing);
        const count = (counts.get(label) ?? 0) + 1;
        counts.set(label, count);
        return `${label} ${count}`;
    });
};

const InkRows: React.FC<{
    color: InkColor;
    strokeWidth: number;
    maxStrokeWidth: number;
    label: string;
    onChange: (ink: { color: InkColor; strokeWidth: number }) => void;
}> = ({ color, strokeWidth, maxStrokeWidth, label, onChange }) => (
    <>
        <Row label="Farbe">
            <ToggleButtonGroup
                value={color}
                exclusive
                size="small"
                fullWidth
                aria-label={`${label}: Farbe`}
                onChange={(_, next: InkColor | null) => next && onChange({ color: next, strokeWidth })}
                sx={{ bgcolor: 'background.paper' }}
            >
                <ToggleButton value="black">Schwarz</ToggleButton>
                <ToggleButton value="white">Weiß</ToggleButton>
            </ToggleButtonGroup>
        </Row>
        <Row label="Linie">
            <Slider
                value={strokeWidth}
                min={MIN_STROKE_WIDTH}
                max={Math.max(maxStrokeWidth, strokeWidth)}
                onChange={(_, next) => onChange({ color, strokeWidth: next as number })}
                aria-label={`${label}: Linienstärke`}
                sx={{ mx: 1 }}
            />
        </Row>
    </>
);

const panelSx = { mt: 2, p: 1, pt: 0.5, border: 2, borderColor: 'primary.main', borderRadius: 1 };

interface DrawToolbarProps {
    drawings: Drawing[];
    maxStrokeWidth: number;
    selected: Drawing | null;
    disabled: boolean;
    pen: { active: boolean; color: InkColor; strokeWidth: number };
    onTogglePen: () => void;
    onPenChange: (ink: { color: InkColor; strokeWidth: number }) => void;
    onAddShape: (shape: ShapeType) => void;
    onUndo: () => void;
    onSelect: (id: string) => void;
    onChange: (drawing: Drawing) => void;
    onDelete: (id: string) => void;
}

const DrawToolbar: React.FC<DrawToolbarProps> = ({
    drawings,
    maxStrokeWidth,
    selected,
    disabled,
    pen,
    onTogglePen,
    onPenChange,
    onAddShape,
    onUndo,
    onSelect,
    onChange,
    onDelete,
}) => {
    const labels = chipLabels(drawings);

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={twoColumnsSx}>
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
                <Button startIcon={<UndoIcon />} sx={actionButtonSx} onClick={onUndo} disabled={disabled || drawings.length === 0}>
                    Rückgängig
                </Button>
            </Box>

            {pen.active && (
                <Box role="group" aria-label="Stift" sx={panelSx}>
                    <Typography variant="overline" sx={{ color: 'primary.main', px: 1 }}>
                        Stift
                    </Typography>
                    <Typography variant="body2" sx={{ px: 1, color: 'text.secondary' }}>
                        Zeichne mit dem Finger oder der Maus auf das Foto.
                    </Typography>
                    <InkRows color={pen.color} strokeWidth={pen.strokeWidth} maxStrokeWidth={maxStrokeWidth} label="Stift" onChange={onPenChange} />
                </Box>
            )}

            {drawings.length > 0 && (
                <Row label="Formen">
                    <Box role="group" aria-label="Formen" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {drawings.map((drawing, index) => (
                            <Chip
                                key={drawing.id}
                                label={labels[index]}
                                size="small"
                                color={drawing.id === selected?.id ? 'primary' : 'default'}
                                variant={drawing.id === selected?.id ? 'filled' : 'outlined'}
                                aria-pressed={drawing.id === selected?.id}
                                onClick={() => onSelect(drawing.id)}
                            />
                        ))}
                    </Box>
                </Row>
            )}

            {drawings.length > 0 && !selected && !pen.active && (
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                    Tippe auf eine Form, um sie zu bearbeiten.
                </Typography>
            )}

            {selected && !pen.active && (
                <Box role="group" aria-label="Ausgewählte Form" sx={panelSx}>
                    <Typography variant="overline" sx={{ color: 'primary.main', px: 1 }}>
                        Ausgewählte Form
                    </Typography>
                    <InkRows
                        color={selected.color}
                        strokeWidth={selected.strokeWidth}
                        maxStrokeWidth={maxStrokeWidth}
                        label="Form"
                        onChange={(ink) => onChange({ ...selected, ...ink })}
                    />
                    {/* Dragging the handles has no keyboard equivalent, this does the same. */}
                    <Row label="Drehung">
                        <Slider
                            value={selected.rotation}
                            min={-180}
                            max={180}
                            marks={[{ value: 0 }]}
                            onChange={(_, rotation) => onChange({ ...selected, rotation: rotation as number })}
                            aria-label="Drehung der Form"
                            getAriaValueText={(value) => `${value} Grad`}
                            sx={{ mx: 1 }}
                        />
                    </Row>
                    <Box sx={{ ...twoColumnsSx, gridTemplateColumns: '1fr' }}>
                        <Button startIcon={<DeleteIcon />} sx={actionButtonSx} onClick={() => onDelete(selected.id)}>
                            Form löschen
                        </Button>
                    </Box>
                </Box>
            )}
        </Box>
    );
};

export default DrawToolbar;
