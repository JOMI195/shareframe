import React from "react";
import { Box, ImageListItem, ImageListItemBar, Typography, useTheme } from "@mui/material";
import SendIcon from '@mui/icons-material/Send';
import AuthenticatedImage from "@/common/components/authenticatedImage";
import { getVariantUrl } from "@/common/utils/images";
import { onActivateKey } from "@/common/utils/keyboard";
import { ISentImage } from "@/types";

const MEDIA_BASE_URL = import.meta.env.VITE_API_MEDIA_BASE_URL;

export const PersonName: React.FC<{ username: string; me: string }> = ({ username, me }) => (
    <Box
        component="span"
        sx={username === me ? { fontWeight: 700, color: "secondary.main" } : undefined}
    >
        {username === me ? 'Du' : username}
    </Box>
);

interface PersonRowProps {
    sender?: boolean;
    avatars: React.ReactNode;
    children: React.ReactNode;
}

export const PersonRow: React.FC<PersonRowProps> = ({ sender = false, avatars, children }) => (
    <Box sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
        {/* The receiver row keeps the icon's width so both rows stay aligned. */}
        {sender ? <SendIcon sx={{ fontSize: '1rem' }} /> : <Box sx={{ width: '1rem', flexShrink: 0 }} />}
        <Box sx={{ display: "flex", ml: 1, flexShrink: 0 }}>{avatars}</Box>
        <Typography noWrap component="span" sx={{ ml: 1 }}>{children}</Typography>
    </Box>
);

interface SentImageCardShellProps {
    sentImage: ISentImage;
    onActivate: () => void;
    title: React.ReactNode;
    subtitle: React.ReactNode;
    hidden?: boolean;
    outlined?: boolean;
    expanded?: boolean;
    actionIcon?: React.ReactNode;
    overlay?: React.ReactNode;
}

const SentImageCardShell: React.FC<SentImageCardShellProps> = ({
    sentImage, onActivate, title, subtitle, hidden = false, outlined = false, expanded, actionIcon, overlay,
}) => {
    const theme = useTheme();

    return (
        <ImageListItem>
            {/* Named by its visible text: sender or receiver, date and status. */}
            <Box
                onClick={onActivate}
                role="button"
                tabIndex={0}
                aria-expanded={expanded}
                onKeyDown={(event) => onActivateKey(event, onActivate)}
                sx={{
                    cursor: "pointer",
                    height: "100%",
                    borderRadius: 1,
                    display: "flex",
                    flexDirection: "column",
                    position: "relative",
                    ...(outlined && {
                        "&::after": {
                            content: '""',
                            position: "absolute",
                            inset: 0,
                            borderRadius: 1,
                            border: `2px solid ${theme.palette.secondary.main}`,
                            pointerEvents: "none",
                        },
                    }),
                }}
            >
                <AuthenticatedImage
                    url={`${MEDIA_BASE_URL}${getVariantUrl(sentImage.image, "thumbnail")}`}
                    alt=""
                    style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: theme.shape.borderRadius,
                    }}
                    hideToYouFilter={hidden}
                />
                {overlay}
                <ImageListItemBar
                    sx={{ borderBottomLeftRadius: 1, borderBottomRightRadius: 1 }}
                    title={title}
                    subtitle={subtitle}
                    actionIcon={actionIcon}
                />
            </Box>
        </ImageListItem>
    );
};

export default SentImageCardShell;
