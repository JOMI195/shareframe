import { ISentImage, ISentImageGroup } from "@/types";
import { getSentImageState, SentImageState } from "./sentImageStatus";

const STATE_ORDER: SentImageState[] = ['scheduled', 'active', 'expired'];

export const groupSentImages = (sentImages: ISentImage[]): ISentImageGroup[] => {
    const groups = new Map<number, ISentImage[]>();
    for (const sentImage of sentImages) {
        const items = groups.get(sentImage.group);
        if (items) items.push(sentImage);
        else groups.set(sentImage.group, [sentImage]);
    }
    return [...groups].map(([group, items]) => ({ group, items }));
};

export const countStates = (
    sentImages: ISentImage[],
    now: number = Date.now(),
): { state: SentImageState; count: number }[] => {
    const states = sentImages.map((sentImage) => getSentImageState(sentImage, now));
    return STATE_ORDER
        .map((state) => ({ state, count: states.filter((other) => other === state).length }))
        .filter(({ count }) => count > 0);
};
