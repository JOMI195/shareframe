import React from 'react';
import { Box, Button, MenuItem, Select, Slider, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatColorFillIcon from '@mui/icons-material/FormatColorFill';
import BookmarkAddIcon from '@mui/icons-material/BookmarkAdd';
import WrapTextIcon from '@mui/icons-material/WrapText';
import { InkColor } from '../imageOverlay/overlayBase';
import Row from '../imageOverlay/toolbarRow';
import { actionButtonSx, panelSx, rowSx, twoColumnsSx } from '../imageOverlay/toolbarStyles';
import { FONTS, MIN_FONT_SIZE, TextFont, TextOverlay } from './textOverlays';

interface TextPanelProps {
    selected: TextOverlay;
    maxFontSize: number;
    savingPreset: boolean;
    onChange: (overlay: TextOverlay) => void;
    onSavePreset: (overlay: TextOverlay) => void;
    onDelete: (id: string) => void;
}

const TextPanel: React.FC<TextPanelProps> = ({ selected, maxFontSize, savingPreset, onChange, onSavePreset, onDelete }) => (
        <Box
            role="group"
            aria-label="Ausgewählter Text"
            sx={panelSx}
        >
            <Typography variant="overline" sx={{ color: 'primary.main', px: 1 }}>
                Ausgewählter Text
            </Typography>
            <Box sx={{ ...rowSx, mt: 0 }}>
                <TextField
                    label="Text"
                    value={selected.text}
                    onChange={(e) => onChange({ ...selected, text: e.target.value })}
                    multiline
                    maxRows={4}
                    fullWidth
                    size="small"
                    sx={{ bgcolor: 'background.paper' }}
                />
            </Box>
            <Row label="Farbe">
                <ToggleButtonGroup
                    value={selected.color}
                    exclusive
                    size="small"
                    fullWidth
                    aria-label="Textfarbe"
                    onChange={(_, color: InkColor | null) => color && onChange({ ...selected, color })}
                    sx={{ bgcolor: 'background.paper' }}
                >
                    <ToggleButton value="black">Schwarz</ToggleButton>
                    <ToggleButton value="white">Weiß</ToggleButton>
                </ToggleButtonGroup>
                <Tooltip title="Hintergrund in Gegenfarbe">
                    <ToggleButton
                        value="background"
                        size="small"
                        selected={selected.background}
                        aria-label="Hintergrund"
                        onChange={() => onChange({ ...selected, background: !selected.background })}
                        sx={{ bgcolor: 'background.paper' }}
                    >
                        <FormatColorFillIcon />
                    </ToggleButton>
                </Tooltip>
            </Row>
            <Row label="Schrift">
                <Select
                    value={selected.font}
                    size="small"
                    inputProps={{ 'aria-label': 'Schriftart' }}
                    onChange={(e) => onChange({ ...selected, font: e.target.value as TextFont })}
                    sx={{ flex: 1, bgcolor: 'background.paper' }}
                >
                    {Object.entries(FONTS).map(([key, { label, family }]) => (
                        <MenuItem key={key} value={key} sx={{ fontFamily: family }}>
                            {label}
                        </MenuItem>
                    ))}
                </Select>
                <ToggleButton
                    value="bold"
                    size="small"
                    selected={selected.bold}
                    aria-label="Fett"
                    onChange={() => onChange({ ...selected, bold: !selected.bold })}
                    sx={{ bgcolor: 'background.paper' }}
                >
                    <FormatBoldIcon />
                </ToggleButton>
            </Row>
            {/* Dragging the handles has no keyboard equivalent, these do the same. */}
            <Row label="Größe">
                <Slider
                    value={selected.fontSize}
                    min={MIN_FONT_SIZE}
                    max={Math.max(maxFontSize, selected.fontSize)}
                    onChange={(_, fontSize) => onChange({ ...selected, fontSize: fontSize as number })}
                    aria-label="Textgröße"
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
                    aria-label="Textdrehung"
                    getAriaValueText={(value) => `${value} Grad`}
                    sx={{ mx: 1 }}
                />
            </Row>
            {selected.width !== null && (
                <Box sx={rowSx}>
                    <Button
                        startIcon={<WrapTextIcon />}
                        size="small"
                        fullWidth
                        sx={{ bgcolor: 'background.paper', color: 'text.primary' }}
                        onClick={() => onChange({ ...selected, width: null })}
                    >
                        Automatisch umbrechen
                    </Button>
                </Box>
            )}
            <Box sx={twoColumnsSx}>
                <Button
                    startIcon={<BookmarkAddIcon />}
                    sx={actionButtonSx}
                    disabled={savingPreset || !selected.text.trim()}
                    onClick={() => onSavePreset(selected)}
                >
                    Als Vorlage speichern
                </Button>
                <Button
                    startIcon={<DeleteIcon />}
                    sx={actionButtonSx}
                    onClick={() => onDelete(selected.id)}
                >
                    Text löschen
                </Button>
            </Box>
        </Box>
);

export default TextPanel;
