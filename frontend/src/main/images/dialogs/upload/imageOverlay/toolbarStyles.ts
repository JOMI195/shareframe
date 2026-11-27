import { Theme } from '@mui/material/styles';

export const rowSx = {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    borderRadius: 1,
    bgcolor: (theme: Theme) => theme.palette.background.default,
    px: 2,
    py: 1,
    mt: 1,
    gap: 1,
};

export const actionButtonSx = {
    bgcolor: (theme: Theme) => theme.palette.background.default,
    color: (theme: Theme) => theme.palette.text.primary,
};

export const twoColumnsSx = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, mt: 1 };
