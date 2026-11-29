import React from "react";
import { Box } from "@mui/material";
import UserAvatar from "@/common/components/userAvatar";
import { ISentImage } from "@/types";
import { formatSentImageDate, getSentImageState } from "../../sentImageStatus";
import SentImageStatusLabel from "../../sentImageStatusLabel";
import SentImageCardShell, { PersonName, PersonRow } from "./sentImageCardShell";

interface SentImageCardProps {
    sentImage: ISentImage;
    me: string;
    hidden: boolean;
    outlined?: boolean;
    onOpen: (sentImage: ISentImage) => void;
}

export const SenderRow: React.FC<{ sentImage: ISentImage; me: string }> = ({ sentImage, me }) => (
    <PersonRow sender avatars={<UserAvatar username={sentImage.sender} url={sentImage.sender_avatar} size={28} />}>
        <PersonName username={sentImage.sender} me={me} />
    </PersonRow>
);

const SentImageCard: React.FC<SentImageCardProps> = ({ sentImage, me, hidden, outlined, onOpen }) => (
    <SentImageCardShell
        sentImage={sentImage}
        onActivate={() => onOpen(sentImage)}
        hidden={hidden}
        outlined={outlined}
        title={
            <Box sx={{ display: 'flex', flexDirection: "column", alignItems: 'flex-start', width: '100%', overflow: 'hidden' }}>
                <SenderRow sentImage={sentImage} me={me} />
                <PersonRow avatars={<UserAvatar username={sentImage.reciever} url={sentImage.reciever_avatar} size={28} />}>
                    <PersonName username={sentImage.reciever} me={me} />
                </PersonRow>
            </Box>
        }
        subtitle={
            <Box sx={{ display: 'flex', flexDirection: "column", justifyContent: 'center', mt: 2 }}>
                {formatSentImageDate(sentImage)}
                <SentImageStatusLabel state={getSentImageState(sentImage)} variant="caption" />
            </Box>
        }
    />
);

export default SentImageCard;
