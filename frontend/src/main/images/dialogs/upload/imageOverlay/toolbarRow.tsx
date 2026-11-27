import React from 'react';
import { Box, Typography } from '@mui/material';
import { rowSx } from './toolbarStyles';

const ToolbarRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <Box sx={rowSx}>
        <Typography variant="body2" sx={{ width: 60, flexShrink: 0 }}>
            {label}
        </Typography>
        {children}
    </Box>
);

export default ToolbarRow;
