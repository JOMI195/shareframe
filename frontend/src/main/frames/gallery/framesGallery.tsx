import React from "react";
import { Button, Skeleton, Stack, Typography } from "@mui/material";
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useAppDispatch, useAppSelector } from "@/store";
import { IFrame } from "@/types";
import { getApi, getFrames } from "@/store/entities/frames/frames.slice";
import { openRegisterFrameDialog, unreachableDialogOpened } from "@/store/ui/frames/frames.slice";
import { fetchframes } from "@/store/entities/frames/frames.actions";
import DataNotFound from "@/common/components/dataNotFound";
import { useMinimumLoading } from "@/hooks/loading/useMinimumLoading";
import FrameCard from "./frameCard";

const FramesGallery: React.FC = () => {
    const dispatch = useAppDispatch();

    const frames: IFrame[] = useAppSelector(getFrames);
    const { loading, failed } = useAppSelector(getApi);
    // Focus refreshes keep the current cards instead of flashing the skeleton.
    const showSkeleton = useMinimumLoading(loading && frames.length === 0);

    if (showSkeleton) {
        return (
            <Stack spacing={2}>
                {[0, 1].map((index) => (
                    <Skeleton key={index} variant="rounded" height={148} />
                ))}
            </Stack>
        );
    }

    if (frames.length === 0) {
        return failed ? (
            <DataNotFound
                notFoundMessage={"Bilderrahmen konnten nicht geladen werden"}
                action={{ label: "Erneut versuchen", onClick: () => dispatch(fetchframes()) }}
            />
        ) : (
            <DataNotFound
                notFoundMessage={"Noch kein Bilderrahmen hinzugefügt"}
                action={{ label: "Ersten Bilderrahmen hinzufügen", onClick: () => dispatch(openRegisterFrameDialog()) }}
            />
        );
    }

    return (
        <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.secondary" }}>
                <InfoOutlinedIcon fontSize="small" />
                <Typography variant="body2" sx={{ flexGrow: 1 }}>
                    Die Einstellungen des Bilderrahmens öffnen sich nur, wenn du im selben WLAN bist.
                </Typography>
                <Button
                    size="small"
                    onClick={() => dispatch(unreachableDialogOpened({ frameId: null }))}
                    sx={{ flexShrink: 0 }}
                >
                    Hilfe
                </Button>
            </Stack>
            {frames.map((frame) => (
                <FrameCard key={frame.id} frame={frame} />
            ))}
            <Typography variant="subtitle2" color="textSecondary" sx={{ textAlign: "center", py: 1 }}>
                {frames.length} Bilderrahmen
            </Typography>
        </Stack>
    );
};

export default FramesGallery;
