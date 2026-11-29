import React from 'react';
import { DialogContentText } from '@mui/material';
import ConfirmDialog from '@/common/components/confirmDialog';
import { IOverlayPreset } from '@/types';
import { presetLabel } from '../imageInsert/overlayLabels';

interface DeletePresetDialogProps {
    preset: IOverlayPreset | null;
    onCancel: () => void;
    onConfirm: (preset: IOverlayPreset) => void;
}

const DeletePresetDialog: React.FC<DeletePresetDialogProps> = ({ preset, onCancel, onConfirm }) => (
    <ConfirmDialog
        open={preset !== null}
        title="Vorlage löschen?"
        confirmLabel="Löschen"
        destructive
        onConfirm={() => preset && onConfirm(preset)}
        onCancel={onCancel}
    >
        <DialogContentText sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {preset && (preset.kind === 'text' ? preset.data.text : presetLabel(preset))}
        </DialogContentText>
    </ConfirmDialog>
);

export default DeletePresetDialog;
