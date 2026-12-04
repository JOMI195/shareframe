import React, { useState } from "react";
import {
    Box,
    Card,
    CardContent,
    Typography,
    useTheme,
    Pagination,
    Stack,
    Skeleton,
    Grid,
    CardActions,
    Tooltip,
    IconButton,
    Chip,
    Button,
    useMediaQuery,
} from "@mui/material";
import { useAppDispatch, useAppSelector } from "@/store";
import { IFrame } from "@/types";
import DeleteIcon from '@mui/icons-material/Delete';
import KeyIcon from '@mui/icons-material/Key';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { getApi, getFrames } from "@/store/entities/frames/frames.slice";
import { getUnreachableFrame, openRegisterFrameDialog, openRequestOTPDialog, openUnregisterFrameDialog, unreachableDialogOpened } from "@/store/ui/frames/frames.slice";
import { fetchframes } from "@/store/entities/frames/frames.actions";
import { isFrameActive } from "@/common/utils/frame";
import DataNotFound from "@/common/components/dataNotFound";
import { useMinimumLoading } from "@/hooks/loading/useMinimumLoading";
import { scrollToTop } from "@/common/utils/scroll";
import { useOpenFrameSettings } from "./useOpenFrameSettings";

const ITEMS_PER_PAGE = 6;

const FramesGallery: React.FC = () => {
    const dispatch = useAppDispatch();
    const theme = useTheme();

    const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const { openSettings } = useOpenFrameSettings();
    const unreachable = useAppSelector(getUnreachableFrame);

    const frames: IFrame[] = useAppSelector(getFrames);
    const loading = useAppSelector(getApi).loading;
    const framesFailed = useAppSelector(getApi).failed;
    // Focus refreshes keep the current cards instead of flashing the skeleton.
    const showSkeleton = useMinimumLoading(loading && frames.length === 0);

    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(frames.length / ITEMS_PER_PAGE);
    const currentFrames = frames.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const unregisterFrameButtonClickHandle = (frame: IFrame) => {
        dispatch(openUnregisterFrameDialog({ frameId: frame.id }))
    }

    const handlePageChange = (
        _event: React.ChangeEvent<unknown>,
        page: number
    ) => {
        setCurrentPage(page);
        scrollToTop();
    };

    const renderLoadingSkeletonCard = () => (
        <Card
            sx={{
                position: "relative",
                width: "100%",
                paddingTop: "100%",
                boxSizing: "border-box",
            }}
        >
            <Skeleton
                variant="rectangular"
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    borderRadius: 1,
                    backgroundColor: theme.palette.action.hover,
                }}
            />
        </Card>
    );

    const renderFrameCard = (frame: IFrame) => {
        const hasConnection = isFrameActive(frame.last_seen);
        const ipAddress = frame.local_ip_address;

        return (
            <Card>
                <CardContent
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        p: 2,
                    }}
                >
                    <Typography variant="subtitle2" sx={{ mt: 1 }}>
                        {frame.public_serial_number}
                    </Typography>
                </CardContent>
                <CardActions>
                    <Box sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        height: "100%",
                        width: "100%"
                    }}>
                        <Stack
                            direction="column"
                            spacing={1}
                            sx={{
                                width: "100%",
                                px: 2
                            }}>
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{
                                    justifyContent: "space-between",
                                    alignItems: "center"
                                }}>
                                <Typography>
                                    Status:
                                </Typography>
                                <Chip
                                    icon={hasConnection ? <WifiIcon /> : <WifiOffIcon />}
                                    label={hasConnection ? "Online" : "Offline"}
                                    color={hasConnection ? "success" : "default"}
                                    size="small"
                                    sx={{
                                        height: "28px"
                                    }}
                                />
                            </Stack>
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{
                                    justifyContent: "space-between",
                                    alignItems: "center"
                                }}>
                                <Box>
                                    <Typography>
                                        Einstellungen
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                        {ipAddress ? "Nur im selben WLAN erreichbar" : "Der Bilderrahmen hat noch keine Adresse gemeldet"}
                                    </Typography>
                                </Box>
                                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                                {unreachable.frameId === frame.id && (
                                    <Tooltip title={"Nicht erreichbar – Hilfe anzeigen"}>
                                        <IconButton
                                            color="error"
                                            aria-label="Bilderrahmen nicht erreichbar"
                                            onClick={() => dispatch(unreachableDialogOpened({ frameId: frame.id }))}
                                            sx={{ width: 44, height: 44 }}
                                        >
                                            <ErrorOutlineIcon />
                                        </IconButton>
                                    </Tooltip>
                                )}
                                <Tooltip title={"Einstellungen des Bilderrahmens öffnen"}>
                                    <span>
                                    <Button
                                        variant="outlined"
                                        color="primary"
                                        size="small"
                                        onClick={() => void openSettings(frame)}
                                        disabled={(ipAddress === null || ipAddress === undefined) ? true : false}
                                        loading={unreachable.checkingFrameId === frame.id}
                                        startIcon={<OpenInNewIcon />}
                                        sx={{ minHeight: 36 }}
                                    >
                                        {"Öffnen"}
                                    </Button>
                                    </span>
                                </Tooltip>
                                </Stack>
                            </Stack>
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{
                                    justifyContent: "center",
                                    alignItems: "center"
                                }}>
                                <Tooltip title={"Bilderrahmen entfernen"}>
                                    <IconButton
                                        onClick={() => { unregisterFrameButtonClickHandle(frame) }}
                                        aria-label="Bilderrahmen entfernen"
                                        color="error"
                                        sx={{ width: 44, height: 44 }}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title={"Einmal-Code für den Bilderrahmen anzeigen"}>
                                    <IconButton
                                        aria-label="Einmal-Code anzeigen"
                                        sx={{ width: 44, height: 44 }}
                                        onClick={() => dispatch(openRequestOTPDialog({ frameId: frame.id }))}
                                    >
                                        <KeyIcon />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        </Stack>
                    </Box>
                </CardActions>
            </Card>
        );
    };

    const renderPagination = (showCount = false) => {
        return (
            <Box
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    py: 2,
                }}
            >
                {showSkeleton ? (
                    <Skeleton width={200} height={40} />
                ) : (
                    <>
                        {totalPages > 1 && (
                            <Pagination
                                count={totalPages}
                                page={currentPage}
                                onChange={handlePageChange}
                                color="primary"
                                size="medium"
                                showFirstButton={!isSmallScreen}
                                showLastButton={!isSmallScreen}
                            />
                        )}

                        {showCount && (
                            <Typography variant="subtitle2" color="textSecondary" sx={{
                                textAlign: "center"
                            }}>
                                {frames.length} Bilderrahmen
                            </Typography>
                        )}
                    </>
                )}
            </Box>
        );
    }

    return (
        <Stack spacing={2}>
            {isSmallScreen && currentPage > 1 && renderPagination()}
            <Box>
                {showSkeleton ? (
                    <Grid container spacing={2}>
                        {Array.from({ length: ITEMS_PER_PAGE }).map((_, index) => (
                            <Grid
                                key={index}
                                size={{
                                    xs: 12,
                                    md: 4
                                }}>
                                {renderLoadingSkeletonCard()}
                            </Grid>
                        ))}
                    </Grid>
                ) : currentFrames.length !== 0 ? (
                    <Grid container spacing={2}>
                        {currentFrames
                            .map((frame) => (
                                <Grid
                                    key={frame.id}
                                    size={{
                                        xs: 12,
                                        md: 4
                                    }}>
                                    {renderFrameCard(frame)}
                                </Grid>
                            ))}
                    </Grid>
                ) : (
                    framesFailed ? (
                        <DataNotFound
                            notFoundMessage={"Bilderrahmen konnten nicht geladen werden"}
                            action={{ label: "Erneut versuchen", onClick: () => dispatch(fetchframes()) }}
                        />
                    ) : (
                        <DataNotFound
                            notFoundMessage={"Noch kein Bilderrahmen hinzugefügt"}
                            action={{ label: "Ersten Bilderrahmen hinzufügen", onClick: () => dispatch(openRegisterFrameDialog()) }}
                        />
                    )
                )}
            </Box>

            {renderPagination(true)}
        </Stack>
    );
};

export default FramesGallery;
