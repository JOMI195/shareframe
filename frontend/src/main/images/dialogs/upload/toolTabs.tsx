import React from 'react';
import { Tab, Tabs } from '@mui/material';
import CropIcon from '@mui/icons-material/Crop';
import TuneIcon from '@mui/icons-material/Tune';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import DrawIcon from '@mui/icons-material/Draw';
import { TOOL_TABS_HEIGHT } from './frameSize';

export type Tool = 'crop' | 'adjust' | 'text' | 'draw';

const tools: { value: Tool; label: string; icon: React.ReactElement }[] = [
    { value: 'crop', label: 'Zuschnitt', icon: <CropIcon /> },
    { value: 'adjust', label: 'Anpassen', icon: <TuneIcon /> },
    { value: 'text', label: 'Text', icon: <TextFieldsIcon /> },
    { value: 'draw', label: 'Zeichnen', icon: <DrawIcon /> },
];

interface ToolTabsProps {
    value: Tool;
    onChange: (tool: Tool) => void;
    disabled: boolean;
}

const ToolTabs: React.FC<ToolTabsProps> = ({ value, onChange, disabled }) => (
    <Tabs
        value={value}
        onChange={(_event, tool: Tool) => onChange(tool)}
        // Fills the width like fullWidth, but scrolls instead of squeezing labels on very narrow phones.
        variant="scrollable"
        scrollButtons={false}
        aria-label="Werkzeuge"
        sx={{
            gridArea: 'tabs',
            minHeight: TOOL_TABS_HEIGHT,
            position: { xs: 'sticky', md: 'static' },
            top: 0,
            zIndex: 1,
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
        }}
    >
        {tools.map(({ value: tool, label, icon }) => (
            <Tab
                key={tool}
                value={tool}
                label={label}
                icon={icon}
                iconPosition="top"
                disabled={disabled}
                sx={{
                    flex: '1 0 auto',
                    height: TOOL_TABS_HEIGHT,
                    minHeight: TOOL_TABS_HEIGHT,
                    minWidth: 72,
                    px: 1,
                    py: 0.5,
                    textTransform: 'none',
                    fontSize: '0.8rem',
                    '& .MuiTab-icon': { mb: 0.25 },
                }}
            />
        ))}
    </Tabs>
);

export default ToolTabs;
