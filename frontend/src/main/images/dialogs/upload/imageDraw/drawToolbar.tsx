import React from 'react';
import { Box, Button, Chip, Slider, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import CropSquareIcon from '@mui/icons-material/CropSquare';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ArrowRightAltIcon from '@mui/icons-material/ArrowRightAlt';
import HorizontalRuleIcon from '@mui/icons-material/HorizontalRule';
import UndoIcon from '@mui/icons-material/Undo';
import DeleteIcon from '@mui/icons-material/Delete';
import { InkColor } from '../imageOverlay/overlayBase';
import Row from '../imageOverlay/toolbarRow';
import { actionButtonSx, twoColumnsSx } from '../imageOverlay/toolbarStyles';
import { MIN_STROKE_WIDTH, ShapeOverlay, SHAPES, ShapeType } from './shapeOverlays';

const SHAPE_ICONS: Record<ShapeType, React.ReactElement> = {
    rect: <CropSquareIcon />,
    ellipse: <RadioButtonUncheckedIcon />,
    arrow: <ArrowRightAltIcon />,
    line: <HorizontalRuleIcon />,
};

// Numbered per type, so two arrows can be told apart in the list.
const chipLabels = (drawings: ShapeOverlay[]) => {
    const counts = new Map<ShapeType, number>();
    return drawings.map((drawing) => {
        const count = (counts.get(drawing.shape) ?? 0) + 1;
        counts.set(drawing.shape, count);
        return `${SHAPES[drawing.shape].label} ${count}`;
    });
};

interface DrawToolbarProps {
    drawings: ShapeOverlay[];
    maxStrokeWidth: number;
    selected: ShapeOverlay | null;
    disabled: boolean;
    onAddShape: (shape: ShapeType) => void;
    onUndo: () => void;
    onSelect: (id: string) => void;
    onChange: (drawing: ShapeOverlay) => void;
    onDelete: (id: string) => void;
}

const DrawToolbar: React.FC<DrawToolbarProps> = ({
    drawings,
    maxStrokeWidth,
    selected,
    disabled,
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
            </Box>
            <Box sx={{ ...twoColumnsSx, gridTemplateColumns: '1fr' }}>
                <Button startIcon={<UndoIcon />} sx={actionButtonSx} onClick={onUndo} disabled={disabled || drawings.length === 0}>
                    Rückgängig
                </Button>
            </Box>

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

            {drawings.length > 0 && !selected && (
                <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                    Tippe auf eine Form, um sie zu bearbeiten.
                </Typography>
            )}

            {selected && (
                <Box
                    role="group"
                    aria-label="Ausgewählte Form"
                    sx={{ mt: 2, p: 1, pt: 0.5, border: 2, borderColor: 'primary.main', borderRadius: 1 }}
                >
                    <Typography variant="overline" sx={{ color: 'primary.main', px: 1 }}>
                        Ausgewählte Form
                    </Typography>
                    <Row label="Farbe">
                        <ToggleButtonGroup
                            value={selected.color}
                            exclusive
                            size="small"
                            fullWidth
                            aria-label="Linienfarbe"
                            onChange={(_, color: InkColor | null) => color && onChange({ ...selected, color })}
                            sx={{ bgcolor: 'background.paper' }}
                        >
                            <ToggleButton value="black">Schwarz</ToggleButton>
                            <ToggleButton value="white">Weiß</ToggleButton>
                        </ToggleButtonGroup>
                    </Row>
                    {/* Dragging the handles has no keyboard equivalent, these do the same. */}
                    <Row label="Linie">
                        <Slider
                            value={selected.strokeWidth}
                            min={MIN_STROKE_WIDTH}
                            max={Math.max(maxStrokeWidth, selected.strokeWidth)}
                            onChange={(_, strokeWidth) => onChange({ ...selected, strokeWidth: strokeWidth as number })}
                            aria-label="Linienstärke"
                            sx={{ mx: 1 }}
                        />
                    </Row>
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
