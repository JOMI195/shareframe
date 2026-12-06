import React, { useState } from "react";
import {
    Box,
    Button,
    Card,
    Divider,
    IconButton,
    ListItemIcon,
    ListItemText,
    Menu,
    MenuItem,
    Stack,
    Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import FilterFramesIcon from '@mui/icons-material/FilterFrames';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import KeyIcon from '@mui/icons-material/Key';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { format, formatDistanceToNowStrict } from "date-fns";
import { de } from "date-fns/locale";
import { useAppDispatch } from "@/store";
import { IFrame } from "@/types";
import { isFrameActive } from "@/common/utils/frame";
import { openRequestOTPDialog, openUnregisterFrameDialog } from "@/store/ui/frames/frames.slice";
import { useOpenFrameSettings } from "./useOpenFrameSettings";

const lastSeenText = (lastSeen: string | null) => {
    if (!lastSeen) return "Noch nie verbunden";
    return `Zuletzt aktiv ${formatDistanceToNowStrict(new Date(lastSeen), { locale: de, addSuffix: true })}`;
};

const FrameCard: React.FC<{ frame: IFrame }> = ({ frame }) => {
    const dispatch = useAppDispatch();
    const { openSettings } = useOpenFrameSettings();
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [opening, setOpening] = useState(false);

    const online = isFrameActive(frame.last_seen);
    const hasAddress = Boolean(frame.local_ip_address);
    const menuId = `frame-actions-${frame.id}`;

    const closeMenu = () => setMenuAnchor(null);

    const handleOpenSettings = async () => {
        setOpening(true);
        try {
            await openSettings(frame);
        } finally {
            setOpening(false);
        }
    };

    return (
        <Card>
            <Stack direction="row" spacing={2} sx={{ alignItems: "center", p: 2, pr: 1 }}>
                <Box
                    aria-hidden
                    sx={(theme) => ({
                        width: 48,
                        height: 48,
                        flexShrink: 0,
                        borderRadius: 2,
                        display: "grid",
                        placeItems: "center",
                        color: online ? "primary.main" : "text.disabled",
                        bgcolor: online ? alpha(theme.palette.primary.main, 0.14) : "action.hover",
                    })}
                >
                    <FilterFramesIcon />
                </Box>
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}
                    >
                        {frame.public_serial_number}
                    </Typography>
                    <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", columnGap: 1 }}>
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                            <Box
                                aria-hidden
                                sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: "50%",
                                    bgcolor: online ? "success.main" : "text.disabled",
                                }}
                            />
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {online ? "Online" : "Offline"}
                            </Typography>
                        </Stack>
                        {!online && (
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                {lastSeenText(frame.last_seen)}
                            </Typography>
                        )}
                    </Stack>
                </Box>
                <IconButton
                    aria-label="Weitere Aktionen"
                    aria-controls={menuAnchor ? menuId : undefined}
                    aria-haspopup="true"
                    aria-expanded={menuAnchor ? "true" : undefined}
                    onClick={(event) => setMenuAnchor(event.currentTarget)}
                    sx={{ width: 44, height: 44, alignSelf: "flex-start" }}
                >
                    <MoreVertIcon />
                </IconButton>
            </Stack>
            <Divider />
            <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{ p: 2, alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}
            >
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                    {hasAddress
                        ? `Hinzugefügt am ${format(new Date(frame.registered_at), "dd.MM.yyyy")}`
                        : "Der Bilderrahmen hat noch keine Adresse gemeldet"}
                </Typography>
                <Button
                    variant="contained"
                    startIcon={<OpenInNewIcon />}
                    disabled={!hasAddress}
                    loading={opening}
                    loadingPosition="start"
                    onClick={() => void handleOpenSettings()}
                    sx={{ minHeight: 40, flexShrink: 0 }}
                >
                    Einstellungen öffnen
                </Button>
            </Stack>
            <Menu
                id={menuId}
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={closeMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
                <MenuItem onClick={() => { closeMenu(); dispatch(openRequestOTPDialog({ frameId: frame.id })); }}>
                    <ListItemIcon><KeyIcon fontSize="small" /></ListItemIcon>
                    <ListItemText>Einmal-Code anzeigen</ListItemText>
                </MenuItem>
                <MenuItem
                    onClick={() => { closeMenu(); dispatch(openUnregisterFrameDialog({ frameId: frame.id })); }}
                    sx={{ color: "error.main" }}
                >
                    <ListItemIcon sx={{ color: "inherit" }}><DeleteIcon fontSize="small" /></ListItemIcon>
                    <ListItemText>Entfernen</ListItemText>
                </MenuItem>
            </Menu>
        </Card>
    );
};

export default FrameCard;
