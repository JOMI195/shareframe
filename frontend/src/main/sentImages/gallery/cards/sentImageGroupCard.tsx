import React from "react";
import { Avatar, Box, Typography } from "@mui/material";
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GroupIcon from '@mui/icons-material/Group';
import UserAvatar from "@/common/components/userAvatar";
import { ISentImageGroup } from "@/types";
import { countStates } from "../../sentImageGroups";
import { formatSentImageDate } from "../../sentImageStatus";
import SentImageStatusLabel from "../../sentImageStatusLabel";
import SentImageCardShell, { PersonName, PersonRow } from "./sentImageCardShell";
import { SenderRow } from "./sentImageCard";

const MAX_AVATARS = 3;
const AVATAR_SIZE = 28;

interface SentImageGroupCardProps {
    group: ISentImageGroup;
    me: string;
    expanded: boolean;
    onToggle: (group: number) => void;
}

const stackedSx = (index: number) => ({
    ml: index === 0 ? 0 : -1,
    border: "2px solid",
    borderColor: "grey.900",
    boxSizing: "content-box",
});

const SentImageGroupCard: React.FC<SentImageGroupCardProps> = ({ group, me, expanded, onToggle }) => {
    const [first] = group.items;
    const shown = group.items.length > MAX_AVATARS ? group.items.slice(0, MAX_AVATARS - 1) : group.items;
    const hiddenCount = group.items.length - shown.length;
    const states = countStates(group.items);

    return (
        <SentImageCardShell
            sentImage={first}
            onActivate={() => onToggle(group.group)}
            outlined={expanded}
            expanded={expanded}
            overlay={
                <Box
                    aria-hidden
                    sx={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        px: 1,
                        py: 0.25,
                        borderRadius: 4,
                        bgcolor: "rgba(0, 0, 0, 0.6)",
                        color: "common.white",
                    }}
                >
                    <GroupIcon sx={{ fontSize: '1rem' }} />
                    <Typography variant="caption">{group.items.length}</Typography>
                </Box>
            }
            title={
                <Box sx={{ display: 'flex', flexDirection: "column", alignItems: 'flex-start', width: '100%', overflow: 'hidden' }}>
                    <SenderRow sentImage={first} me={me} />
                    <PersonRow
                        avatars={<>
                            {shown.map((sentImage, index) => (
                                <UserAvatar
                                    key={sentImage.id}
                                    username={sentImage.reciever}
                                    url={sentImage.reciever_avatar}
                                    size={AVATAR_SIZE}
                                    sx={stackedSx(index)}
                                />
                            ))}
                            {hiddenCount > 0 && (
                                <Avatar
                                    aria-hidden
                                    sx={{ ...stackedSx(shown.length), width: AVATAR_SIZE, height: AVATAR_SIZE, fontSize: AVATAR_SIZE * 0.4, bgcolor: "grey.700", color: "common.white" }}
                                >
                                    +{hiddenCount}
                                </Avatar>
                            )}
                        </>}
                    >
                        {group.items.map((sentImage, index) => (
                            <React.Fragment key={sentImage.id}>
                                {index > 0 && ", "}
                                <PersonName username={sentImage.reciever} me={me} />
                            </React.Fragment>
                        ))}
                    </PersonRow>
                </Box>
            }
            subtitle={
                <Box sx={{ display: 'flex', flexDirection: "column", justifyContent: 'center', mt: 2 }}>
                    {formatSentImageDate(first)}
                    {states.length === 1 ? (
                        <SentImageStatusLabel state={states[0].state} variant="caption" />
                    ) : (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5 }}>
                            {states.map(({ state, count }) => (
                                <SentImageStatusLabel key={state} state={state} count={count} variant="caption" />
                            ))}
                        </Box>
                    )}
                </Box>
            }
            actionIcon={
                <ExpandMoreIcon
                    aria-hidden
                    sx={{
                        color: "common.white",
                        mr: 1,
                        transition: "transform 150ms",
                        transform: expanded ? "rotate(180deg)" : "none",
                    }}
                />
            }
        />
    );
};

export default SentImageGroupCard;
