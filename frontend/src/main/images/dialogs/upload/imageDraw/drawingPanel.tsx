import React from 'react';
import { Box, Button, Slider, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAdd';
import { InkColor } from '../imageOverlay/overlayBase';
import { Drawing } from '../imageOverlay/overlays';
import Row from '../imageOverlay/toolbarRow';
import { actionButtonSx, panelSx, twoColumnsSx } from '../imageOverlay/toolbarStyles';
import { MIN_STROKE_WIDTH } from './shapeOverlays';

type Ink = { color: InkColor; strokeWidth: number };

const InkRows: React.FC<Ink & { maxStrokeWidth: number; label: string; onChange: (ink: Ink) => void }> = ({
    color,
    strokeWidth,
    maxStrokeWidth,
    label,
    onChange,
}) => (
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

export const PenPanel: React.FC<Ink & { maxStrokeWidth: number; onChange: (ink: Ink) => void }> = (props) => (
    <Box role="group" aria-label="Stift" sx={panelSx}>
        <Typography variant="overline" sx={{ color: 'primary.main', px: 1 }}>
            Stift
        </Typography>
        <Typography variant="body2" sx={{ px: 1, color: 'text.secondary' }}>
            Zeichne mit dem Finger oder der Maus auf das Foto.
        </Typography>
        <InkRows {...props} label="Stift" />
    </Box>
);

interface DrawingPanelProps {
    selected: Drawing;
    maxStrokeWidth: number;
    savingPreset: boolean;
    onChange: (drawing: Drawing) => void;
    onSavePreset: (drawing: Drawing) => void;
    onDelete: (id: string) => void;
}

const DrawingPanel: React.FC<DrawingPanelProps> = ({ selected, maxStrokeWidth, savingPreset, onChange, onSavePreset, onDelete }) => (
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
        <Box sx={twoColumnsSx}>
            <Button startIcon={<BookmarkAddIcon />} sx={actionButtonSx} disabled={savingPreset} onClick={() => onSavePreset(selected)}>
                Als Vorlage speichern
            </Button>
            <Button startIcon={<DeleteIcon />} sx={actionButtonSx} onClick={() => onDelete(selected.id)}>
                Form löschen
            </Button>
        </Box>
    </Box>
);

export default DrawingPanel;
