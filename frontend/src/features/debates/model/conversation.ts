import { z } from "zod";
import type { ChatEvent } from "./debate-event";
import { debateIdSchema } from "./debate-id";
import {
    reactionCountsSchema,
    reactionSchema,
    reactionTypes,
} from "./reaction";
export const messageCursorSchema = z.object({
    createdAt: z.iso.datetime({ offset: true }),
    id: z.uuid(),
});
const message = messageCursorSchema.extend({
    debateId: debateIdSchema,
    userId: z.uuid(),
    content: z.string(),
    reactions: z.object({
        counts: reactionCountsSchema,
        myReaction: reactionSchema.nullable(),
    }),
});
export const historySchema = z.object({
    messages: z.array(message),
    nextCursor: messageCursorSchema.nullable(),
});
export type Message = z.infer<typeof message>;
export type MessageCursor = z.infer<typeof messageCursorSchema>;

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
