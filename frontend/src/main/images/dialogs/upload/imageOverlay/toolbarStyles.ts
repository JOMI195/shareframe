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

export const panelSx = { mt: 2, p: 1, pt: 0.5, border: 2, borderColor: 'primary.main', borderRadius: 1 };

export const chipGroupSx = { display: 'flex', flexWrap: 'wrap', gap: 1 };
