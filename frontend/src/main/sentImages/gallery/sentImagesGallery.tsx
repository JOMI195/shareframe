import React, { useState } from "react";
import { useNavigate } from "react-router";
import { getImageUrl } from "@/assets/endpoints/app/appEndpoints";
import {
    Box,
    ImageList,
    ImageListItem,
    Typography,
    useMediaQuery,
    useTheme,
    Stack,
    Pagination,
    Skeleton
} from "@mui/material";
import { useAppDispatch, useAppSelector } from "@/store";
import {
    getApi as getImagesApi,
    getSentImagesPaginated,
    getSentImagesPaginatedPageSize,
    getSentImagesFilters,
} from "@/store/entities/images/images.slice";
import { getUser } from "@/store/entities/authentication/authentication.slice";
import SendIcon from '@mui/icons-material/Send';
import FilterListOffIcon from '@mui/icons-material/FilterListOff';
import { resetFilters } from "@/store/ui/sentImages/sentImages.slice";
import { ISentImage, ISentImagesFilters } from "@/types";
import FilterControls from "./filters/filters";
import { getDialogs, openPreviewSentImageDialog } from "@/store/ui/sentImages/sentImages.slice";
import DataNotFound from "@/common/components/dataNotFound";
import { fetchSentImagesPaginated, setSentImagesFilters, setSentImagesPaginatedPage } from "@/store/entities/images/images.actions";
import { useMinimumLoading } from "@/hooks/loading/useMinimumLoading";
import { scrollToTop } from "@/common/utils/scroll";
import { groupSentImages } from "../sentImageGroups";
import SentImageCard from "./cards/sentImageCard";
import SentImageGroupCard from "./cards/sentImageGroupCard";

const SKELETON_COLS = 3;

const SentImagesGallery = () => {
    const dispatch = useAppDispatch();
    const user = useAppSelector(getUser);
    const loading = useAppSelector(getImagesApi).loading;
    const sentImagesFailed = useAppSelector(getImagesApi).sentImagesFailed;
    const sentImagesStale = useAppSelector(getImagesApi).sentImagesStale;
    const appliedFilters = useAppSelector(getSentImagesFilters);
    const unfiltered = appliedFilters.status === 'all' && appliedFilters.shipping === 'all' && !appliedFilters.sender && !appliedFilters.receiver;
    const navigate = useNavigate();
    const sentImagesPaginated = useAppSelector(getSentImagesPaginated);
    const showSkeleton = useMinimumLoading(loading && (sentImagesStale || sentImagesPaginated.results.length === 0));
    const theme = useTheme();
    const [expanded, setExpanded] = useState<Set<number>>(new Set());

    const pageSize = useAppSelector(getSentImagesPaginatedPageSize);

    const { filter: filterDialog } = useAppSelector(getDialogs);
    const hideToYouFilter = filterDialog.hideToYouFilter;

    const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const isMediumUp = useMediaQuery(theme.breakpoints.up('md'));

    // Adjust columns based on screen size
    let cols = 3;
    if (isSmallScreen) {
        cols = 1;
    } else if (isMediumUp) {
        cols = 3;
    }

    const currentPage = sentImagesPaginated.page;
    const totalPages = Math.ceil(sentImagesPaginated.count / pageSize);

    const handleImageClick = (sentImage: ISentImage) => {
        dispatch(openPreviewSentImageDialog({ sentImage: sentImage }));
    };

    const toggleGroup = (group: number) => {
        setExpanded((current) => {
            const next = new Set(current);
            if (!next.delete(group)) next.add(group);
            return next;
        });
    };

    const renderCard = (sentImage: ISentImage, outlined = false) => (
        <SentImageCard
            key={sentImage.id}
            sentImage={sentImage}
            me={user.me.username}
            outlined={outlined}
            hidden={hideToYouFilter && sentImage.reciever === user.me.username && sentImage.sender !== user.me.username}
            onOpen={handleImageClick}
        />
    );

    const handlePageChange = (_event: React.ChangeEvent<unknown>, page: number) => {
        dispatch(setSentImagesPaginatedPage(page));
        scrollToTop();
    };

    const handleFiltersChange = (newFilters: ISentImagesFilters) => {
        dispatch(setSentImagesFilters({
            status: newFilters.status,
            shipping: newFilters.shipping,
            sender: newFilters.sender,
            receiver: newFilters.receiver,
        }));

        dispatch(setSentImagesPaginatedPage(1));
    };

    const clearFilters = () => {
        dispatch(resetFilters());
        handleFiltersChange({ status: 'all', shipping: 'all', sender: '', receiver: '' });
    };

    const renderLoadingSkeleton = () => (
        <ImageList cols={cols} gap={8}>
            {[...Array(cols * SKELETON_COLS)].map((_, index) => (
                <ImageListItem key={index}>
                    <Skeleton
                        variant="rectangular"
                        width="100%"
                        height={200}
                        sx={{
                            borderRadius: 1,
                            backgroundColor: theme.palette.action.hover
                        }}
                    />
                </ImageListItem>
            ))}
        </ImageList>
    );

    const renderPagination = (showCount = false) => {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2 }}>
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
                            <>
                                <Typography variant="subtitle2" color="textSecondary" sx={{
                                    textAlign: "center"
                                }}>
                                    {sentImagesPaginated.count} geteilte{sentImagesPaginated.count !== 1 ? " Fotos" : "s Foto"}
                                </Typography>
                                <Typography variant="caption" color="textSecondary" sx={{
                                    textAlign: "center"
                                }}>
                                    (Abgelaufene Aktivität wird nach 14 Tagen gelöscht)
                                </Typography>
                            </>
                        )}
                    </>
                )}
            </Box>
        );
    }

    return (
        <Stack spacing={2}>
            <FilterControls
                onFiltersChange={handleFiltersChange}
                disabled={showSkeleton}
            />
            {isSmallScreen && currentPage > 1 && renderPagination()}
            {showSkeleton ? renderLoadingSkeleton() : sentImagesPaginated.results.length !== 0 ? (
                <ImageList cols={cols} gap={8}>
                    {groupSentImages(sentImagesPaginated.results).flatMap((group) => {
                        if (group.items.length === 1) return [renderCard(group.items[0])];
                        const isExpanded = expanded.has(group.group);
                        return [
                            <SentImageGroupCard
                                key={`group-${group.group}`}
                                group={group}
                                me={user.me.username}
                                expanded={isExpanded}
                                onToggle={toggleGroup}
                            />,
                            ...(isExpanded ? group.items.map((sentImage) => renderCard(sentImage, true)) : []),
                        ];
                    })}
                </ImageList>
            ) : (
                sentImagesFailed ? (
                    <DataNotFound
                        notFoundMessage={"Aktivitäten konnten nicht geladen werden"}
                        action={{ label: "Erneut versuchen", onClick: () => dispatch(fetchSentImagesPaginated(currentPage, pageSize, appliedFilters)) }}
                    />
                ) : unfiltered ? (
                    <DataNotFound
                        notFoundMessage={"Noch keine gesendeten oder erhaltenen Fotos"}
                        action={{ label: "Foto senden", icon: <SendIcon />, onClick: () => navigate("/" + getImageUrl()) }}
                    />
                ) : (
                    <DataNotFound
                        notFoundMessage={"Keine Aktivitäten zu diesen Filtern"}
                        action={{ label: "Filter zurücksetzen", icon: <FilterListOffIcon />, onClick: clearFilters }}
                    />
                )
            )}

            {renderPagination(true)}
        </Stack >
    );
};

export default SentImagesGallery;