import React from "react";
import { Box, Stack, Typography, TypographyProps } from "@mui/material";

const FrameStatusBadge: React.FC<{ online: boolean; variant?: TypographyProps["variant"] }> = ({ online, variant = "body2" }) => (
    <Stack component="span" direction="row" spacing={0.75} sx={{ alignItems: "center", display: "inline-flex" }}>
        <Box
            component="span"
            aria-hidden
            sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: online ? "success.main" : "text.disabled",
            }}
        />
        <Typography component="span" variant={variant} sx={{ fontWeight: 500 }}>
            {online ? "Online" : "Offline"}
        </Typography>
    </Stack>
);

export default FrameStatusBadge;
