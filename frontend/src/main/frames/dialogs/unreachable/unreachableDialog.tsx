import React from "react";
import AppDialog from '@/common/components/appDialog';
import DialogHeader from '@/common/components/dialogHeader';
import { SlideTransition, ZoomTransition } from "@/common/components/dialogTransitions";
import { Box, Button, DialogContent, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useAppDispatch, useAppSelector } from "@/store";
import { getFrames } from "@/store/entities/frames/frames.slice";
import { getDialogs, getUnreachableFrame, unreachableDialogClosed } from "@/store/ui/frames/frames.slice";
import { useOpenFrameSettings } from "@/main/frames/gallery/useOpenFrameSettings";

const UnreachableDialog: React.FC = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const matches = useMediaQuery(theme.breakpoints.up('sm'));

  const dialog = useAppSelector(getDialogs).unreachable;
  const unreachable = useAppSelector(getUnreachableFrame);
  const frame = useAppSelector(getFrames).find((frame) => frame.id === dialog.frameId);
  const { openSettings, openAnyway } = useOpenFrameSettings();

  const handleClose = () => dispatch(unreachableDialogClosed());

  return (
    <AppDialog
      fullScreen={!matches}
      open={dialog.open && frame !== undefined}
      onClose={handleClose}
      aria-labelledby='unreachable-frame-title'
      maxWidth="xs"
      fullWidth
      slots={{
        transition: matches ? ZoomTransition : SlideTransition
      }}
    >
      <DialogHeader title="Bilderrahmen nicht erreichbar" titleId="unreachable-frame-title" onClose={handleClose} />
      <DialogContent>
        {frame && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 1 }}>
            <Typography component="div" variant="body2" sx={{ color: "text.secondary", display: 'flex', flexDirection: 'column', gap: 1 }}>
              <p style={{ margin: 0 }}>Die Einstellungen von {frame.public_serial_number} konnten nicht geladen werden.</p>
              <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <li>Ist dein Handy im selben WLAN wie der Bilderrahmen?</li>
                {unreachable.permissionDenied && (
                  <li>In Chrome auf das Symbol links neben der Adresse tippen &gt; Website-Einstellungen &gt; „Lokales Netzwerk“ zulassen.</li>
                )}
                <li>Android: Einstellungen &gt; Apps &gt; Chrome (oder dein Browser) &gt; Berechtigungen &gt; „Geräte in der Nähe“ bzw. „Lokales Netzwerk“ erlauben.</li>
              </Box>
            </Typography>
            <Stack spacing={1} sx={{ pt: 1 }}>
              <Button
                fullWidth
                variant='contained'
                loading={unreachable.checkingFrameId === frame.id}
                onClick={() => void openSettings(frame)}
              >
                Erneut prüfen
              </Button>
              <Button
                fullWidth
                onClick={() => { handleClose(); void openAnyway(frame); }}
              >
                Trotzdem öffnen
              </Button>
            </Stack>
          </Box>
        )}
      </DialogContent>
    </AppDialog>
  );
};

export default UnreachableDialog;
