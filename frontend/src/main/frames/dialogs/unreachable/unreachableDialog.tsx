import React from "react";
import AppDialog from '@/common/components/appDialog';
import DialogHeader from '@/common/components/dialogHeader';
import { SlideTransition, ZoomTransition } from "@/common/components/dialogTransitions";
import { Box, Button, DialogContent, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useAppDispatch, useAppSelector } from "@/store";
import { getFrames } from "@/store/entities/frames/frames.slice";
import { getDialogs, unreachableDialogClosed } from "@/store/ui/frames/frames.slice";
import { useOpenFrameSettings } from "@/main/frames/gallery/useOpenFrameSettings";
import { useNavigate } from "react-router";
import { getHelpUrl } from "@/assets/endpoints/app/appEndpoints";

const UnreachableDialog: React.FC = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const matches = useMediaQuery(theme.breakpoints.up('sm'));

  const dialog = useAppSelector(getDialogs).unreachable;
  const frame = useAppSelector(getFrames).find((frame) => frame.id === dialog.frameId);
  const { openSettings, openAnyway } = useOpenFrameSettings();
  const navigate = useNavigate();

  const title = frame ? "Bilderrahmen nicht erreichbar" : "Hilfe zum Öffnen";

  const handleClose = () => dispatch(unreachableDialogClosed());

  // Navigate first: closing pops the dialog's history entry, which would undo a navigation started earlier.
  const openHelp = async () => {
    await navigate(`/${getHelpUrl()}`);
    handleClose();
  };

  return (
    <AppDialog
      fullScreen={!matches}
      open={dialog.open && (dialog.frameId === null || frame !== undefined)}
      onClose={handleClose}
      aria-labelledby='unreachable-frame-title'
      maxWidth="xs"
      fullWidth
      slots={{
        transition: matches ? ZoomTransition : SlideTransition
      }}
    >
      <DialogHeader title={title} titleId="unreachable-frame-title" onClose={handleClose} />
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 1 }}>
          <Typography component="div" variant="body2" sx={{ color: "text.secondary", display: 'flex', flexDirection: 'column', gap: 1 }}>
            <p style={{ margin: 0 }}>
              {frame
                ? `Dein Browser blockiert den Zugriff auf ${frame.public_serial_number} im lokalen Netzwerk.`
                : "Die Einstellungen des Bilderrahmens laufen auf dem Bilderrahmen selbst. Wenn sie sich nicht öffnen:"}
            </p>
            <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <li>Ist dein Handy im selben WLAN wie der Bilderrahmen?</li>
              <li>In Chrome auf das Symbol links neben der Adresse tippen &gt; Website-Einstellungen &gt; „Lokales Netzwerk“ zulassen.</li>
              <li>Android: Einstellungen &gt; Apps &gt; Chrome (oder dein Browser) &gt; Berechtigungen &gt; „Geräte in der Nähe“ bzw. „Lokales Netzwerk“ erlauben.</li>
            </Box>
          </Typography>
          <Stack spacing={1} sx={{ pt: 1 }}>
            {frame ? (
              <>
                <Button fullWidth variant='contained' onClick={() => void openSettings(frame)}>
                  Erneut versuchen
                </Button>
                <Button fullWidth onClick={() => void openAnyway(frame)}>
                  Trotzdem öffnen
                </Button>
              </>
            ) : (
              <Button fullWidth variant='contained' onClick={handleClose}>
                Verstanden
              </Button>
            )}
            <Button fullWidth onClick={() => void openHelp()}>
              Zur Hilfe mit Anleitung
            </Button>
          </Stack>
        </Box>
      </DialogContent>
    </AppDialog>
  );
};

export default UnreachableDialog;
