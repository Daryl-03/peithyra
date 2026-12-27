import { expect, test } from "vitest";
import { remainingTime } from "./active-turn";
import { applyChatEvent, type Message, mergeMessages } from "./conversation";
import { eventSchema } from "./debate-event";

const message: Message = {
    id: "00000000-0000-4000-8000-000000000003",
    userId: "00000000-0000-4000-8000-000000000002",
    debateId: "00000000-0000-4000-8000-000000000001",
    createdAt: "2026-03-01T14:01:00.123456Z",
    content: "Bonjour",
    reactions: { counts: { LOVE: 1 }, myReaction: "LOVE" },
};

test("un doublon du direct conserve la réaction personnelle de l’historique", () => {
    const current = [message];
    const next = applyChatEvent(current, {
        ...message,
        messageId: message.id,
        type: "message_sent",
    });
    expect(next).toBe(current);
});

test("l’ordre du fil conserve les microsecondes et départage les égalités par UUID", () => {
    const earlier = {
        ...message,
        createdAt: "2026-03-01T14:01:00.123455Z",
        id: "c",
    };
    const same = { ...message, id: "b" };
    const merged = mergeMessages([same], [message, same, earlier]);
    expect(merged).toEqual([earlier, message, same]);
});

test("un remplacement public modifie les compteurs sans deviner qui a réagi", () => {
    const event = {
        type: "reaction_changed" as const,
        messageId: message.id,
        debateId: message.debateId,
        changes: { LOVE: -1, AGREE: 1 },
    };
    expect(eventSchema.safeParse(event).success).toBe(true);
    expect(applyChatEvent([message], event)[0].reactions).toEqual({
        counts: { AGREE: 1 },
        myReaction: "LOVE",
    });
    expect(
        eventSchema.safeParse({ ...event, changes: { UNKNOWN: 1 } }).success,
    ).toBe(false);
});

test("le compteur affiche les minutes et les secondes restantes", () => {
    expect(remainingTime(74)).toBe("01:14");
    expect(remainingTime(0)).toBe("00:00");
});
