import { z } from "zod";
export const reactions = {
    AGREE: ["👍", "D’accord"],
    CONVINCING: ["👏", "Convaincant"],
    GOOD_POINT: ["💡", "Bon argument"],
    QUESTIONABLE: ["🤔", "Discutable"],
    SURPRISED: ["😮", "Surpris"],
    DISAGREE: ["👎", "Pas d’accord"],
    SOURCE_NEEDED: ["🔎", "Une source ?"],
    OFF_TOPIC: ["↪️", "Hors sujet"],
    LOVE: ["❤️", "J’adore"],
    LAUGH: ["😂", "Drôle"],
} as const;
export type Reaction = keyof typeof reactions;
export const reactionTypes = Object.keys(reactions) as Reaction[];
export const reactionSchema = z.enum(reactionTypes);
export const reactionCountsSchema = z.partialRecord(reactionSchema, z.int());
