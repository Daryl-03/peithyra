import { z } from "zod";
export const reactions = {
    AGREE: "👍",
    CONVINCING: "👏",
    GOOD_POINT: "💡",
    QUESTIONABLE: "🤔",
    SURPRISED: "😮",
    DISAGREE: "👎",
    SOURCE_NEEDED: "🔎",
    OFF_TOPIC: "↪️",
    LOVE: "❤️",
    LAUGH: "😂",
} as const;
export type Reaction = keyof typeof reactions;
export const reactionTypes = Object.keys(reactions) as Reaction[];
export const reactionSchema = z.enum(reactionTypes);
export const reactionCountsSchema = z.partialRecord(reactionSchema, z.int());
