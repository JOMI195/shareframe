import React from "react";
import AppDialog from '@/common/components/appDialog';
import DialogHeader from '@/common/components/dialogHeader';
import { SlideTransition, ZoomTransition } from "@/common/components/dialogTransitions";
import { Box, DialogContent, IconButton, Stack, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useAppDispatch, useAppSelector } from "@/store";
import { getFrames } from "@/store/entities/frames/frames.slice";
import { frameInfoDialogClosed, getDialogs, openFramesAlertSnackbar } from "@/store/ui/frames/frames.slice";
import { isFrameActive } from "@/common/utils/frame";
import { copyToClipboard } from "@/common/utils/clipboard/clipboard";
import FrameStatusBadge from "@/main/frames/common/frameStatusBadge";

const InfoRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <Box>
    <Typography component="dt" variant="caption" sx={{ color: "text.secondary" }}>
      {label}
    </Typography>
    <Typography component="dd" variant="body1" sx={{ m: 0 }}>
      {children}
    </Typography>
  </Box>
);

const FrameInfoDialog: React.FC = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const matches = useMediaQuery(theme.breakpoints.up('sm'));

  const dialog = useAppSelector(getDialogs).info;
  const frame = useAppSelector(getFrames).find((frame) => frame.id === dialog.frameId);

  const handleClose = () => dispatch(frameInfoDialogClosed());

  const handleCopy = async (value: string, label: string) => {
    const ok = await copyToClipboard(value);
    dispatch(openFramesAlertSnackbar(
      ok
        ? { message: `${label} kopiert`, severity: "success" }
        : { message: "Kopieren fehlgeschlagen", severity: "error" }
    ));
  };

  const copyable = (value: string, label: string) => (
    <Stack component="span" direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
      <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
        {value}
      </Box>
      <Tooltip title={`${label} kopieren`}>
        <IconButton
          aria-label={`${label} kopieren`}
          onClick={() => void handleCopy(value, label)}
          sx={{ width: 44, height: 44, my: -1 }}
        >
          <ContentCopyIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );

  return (
    <AppDialog
      fullScreen={!matches}
      open={dialog.open && frame !== undefined}
      onClose={handleClose}
      aria-labelledby='frame-info-title'
      maxWidth="xs"
      fullWidth
      slots={{
        transition: matches ? ZoomTransition : SlideTransition
      }}
    >
      <DialogHeader title="Info" titleId="frame-info-title" onClose={handleClose} />
      <DialogContent>
        {frame && (
          <Stack component="dl" spacing={2} sx={{ m: 0, p: 1 }}>
            <InfoRow label="Seriennummer">
              {copyable(frame.public_serial_number, "Seriennummer")}
            </InfoRow>
            <InfoRow label="Status">
              <FrameStatusBadge online={isFrameActive(frame.last_seen)} variant="body1" />
            </InfoRow>
            <InfoRow label="Zuletzt aktiv">
              {frame.last_seen
                ? format(new Date(frame.last_seen), "dd.MM.yyyy, HH:mm 'Uhr'", { locale: de })
                : "Noch nie verbunden"}
            </InfoRow>
            <InfoRow label="Hinzugefügt am">
              {format(new Date(frame.registered_at), "dd.MM.yyyy")}
            </InfoRow>
            <InfoRow label="Adresse im WLAN">
              {frame.local_ip_address ? copyable(frame.local_ip_address, "Adresse") : "Noch nicht gemeldet"}
            </InfoRow>
            {frame.version && (
              <InfoRow label="Software-Version">
                {frame.version}
              </InfoRow>
            )}
          </Stack>
        )}
      </DialogContent>
    </AppDialog>
  );
};

export default FrameInfoDialog;
