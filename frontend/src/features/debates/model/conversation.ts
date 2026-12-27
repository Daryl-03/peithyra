import { z } from "zod";
import type { DebateDetails } from "./debate-details";
import { debateIdSchema } from "./debate-id";

const instant = z.iso.datetime({ offset: true });
export const activeTurnSchema = z.object({
    turnNumber: z.int().positive(),
    interventionNumber: z.int().positive(),
    startedAt: instant,
});
export type ActiveTurn = z.infer<typeof activeTurnSchema>;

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
const counts = z.partialRecord(reactionSchema, z.int());

export const messageCursorSchema = z.object({
    createdAt: instant,
    id: z.uuid(),
});
const message = messageCursorSchema.extend({
    debateId: debateIdSchema,
    userId: z.uuid(),
    content: z.string(),
    reactions: z.object({ counts, myReaction: reactionSchema.nullable() }),
});
export const historySchema = z.object({
    messages: z.array(message),
    nextCursor: messageCursorSchema.nullable(),
});
export type Message = z.infer<typeof message>;
export type MessageCursor = z.infer<typeof messageCursorSchema>;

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
        changes: counts,
    }),
]);
export type DebateEvent = z.infer<typeof eventSchema>;
export type ChatEvent = Extract<
    DebateEvent,
    { type: "message_sent" | "reaction_changed" }
>;

export function speaker(debate: DebateDetails) {
    const turn = debate.activeTurn;
    if (!turn) return;
    const side = turn.interventionNumber % 2 ? "FOR" : "AGAINST";
    return debate.participants.find((p) => p.side === side);
}

export function remainingTime(seconds: number) {
    return [Math.floor(seconds / 60), seconds % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
}

// Compare the full precision of the server timestamp, then the UUID, as in the cursor.
function compareMessages(a: Message, b: Message) {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (diff) return diff;
    const fraction = (s: string) =>
        (s.match(/\.(\d+)/)?.[1] ?? "").padEnd(9, "0");
    return (
        fraction(a.createdAt).localeCompare(fraction(b.createdAt)) ||
        a.id.localeCompare(b.id)
    );
}
export function mergeMessages(current: Message[], incoming: Message[]) {
    const byId = new Map(current.map((m) => [m.id, m]));
    for (const item of incoming) byId.set(item.id, item);
    return [...byId.values()].sort(compareMessages);
}
export function applyChatEvent(
    messages: Message[],
    event: ChatEvent,
): Message[] {
    if (event.type === "message_sent") {
        if (messages.some((m) => m.id === event.messageId)) return messages;
        const { messageId: id, userId, debateId, createdAt, content } = event;
        return mergeMessages(messages, [
            {
                id,
                userId,
                debateId,
                createdAt,
                content,
                reactions: { counts: {}, myReaction: null },
            },
        ]);
    }
    return messages.map((m) => {
        if (m.id !== event.messageId) return m;
        const counts = { ...m.reactions.counts };
        for (const type of reactionTypes) {
            const delta = event.changes[type];
            if (!delta) continue;
            const next = (counts[type] ?? 0) + delta;
            if (next > 0) counts[type] = next;
            else delete counts[type];
        }
        return { ...m, reactions: { ...m.reactions, counts } };
    });
}
