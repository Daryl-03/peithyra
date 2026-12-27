import { z } from "zod";
import { activeTurnSchema } from "./active-turn";
import { debateIdSchema } from "./debate-id";
import { reactionCountsSchema } from "./reaction";

const instant = z.iso.datetime({ offset: true });
const base = z.object({ debateId: debateIdSchema });
const status = z.enum([
    "WAITING_FOR_READY",
    "WAITING_FOR_OPPONENT",
    "ONGOING",
    "DONE",
    "CANCELED",
]);
export const eventSchema = z.discriminatedUnion("type", [
    base.extend({ type: z.literal("participants_changed"), newStatus: status }),
    base.extend({
        type: z.literal("participant_ready_changed"),
        participantId: z.uuid(),
        isReady: z.boolean(),
    }),
    base.extend({
        type: z.literal("debate_status_changed"),
        newStatus: status,
        changedAt: instant,
    }),
    base.extend({
        type: z.literal("active_turn_changed"),
        ...activeTurnSchema.shape,
    }),
    base.extend({
        type: z.literal("message_sent"),
        messageId: z.uuid(),
        userId: z.uuid(),
        content: z.string(),
        createdAt: instant,
    }),
    base.extend({
        type: z.literal("reaction_changed"),
        messageId: z.uuid(),
        changes: reactionCountsSchema,
    }),
]);
export type DebateEvent = z.infer<typeof eventSchema>;
export type ChatEvent = Extract<
    DebateEvent,
    { type: "message_sent" | "reaction_changed" }
>;
