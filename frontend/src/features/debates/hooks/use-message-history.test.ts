import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useMessageHistory } from "./use-message-history";

const debateId = "00000000-0000-4000-8000-000000000001";
const message = (number: number) => ({
    id: debateId.slice(0, -1) + number,
    userId: debateId,
    debateId,
    createdAt: `2026-03-01T14:01:00.12345${number}Z`,
    content: String(number),
    reactions: { counts: {}, myReaction: null },
});
const page = (numbers: number[], more = false) => {
    const messages = numbers.map(message);
    const { id, createdAt } = messages[messages.length - 1];
    return Response.json({
        messages,
        nextCursor: more ? { id, createdAt } : null,
    });
};
const get = vi.fn();
beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", get);
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    get.mockReset();
});

test("une reconnexion comble plusieurs pages manquées sans perdre la position dans le passé", async () => {
    get.mockResolvedValueOnce(page([3], true))
        .mockResolvedValueOnce(page([2, 1]))
        .mockResolvedValueOnce(page([6, 5], true))
        .mockResolvedValueOnce(page([4, 3], true));
    const { result } = renderHook(() => useMessageHistory(debateId));
    await act(() => vi.advanceTimersByTimeAsync(300));
    await act(async () => {
        await result.current.loadOlder?.();
    });
    expect(get.mock.calls[1][0]).toContain(
        "beforeCreatedAt=2026-03-01T14%3A01%3A00.123453Z",
    );
    await act(async () => {
        result.current.sync();
    });
    expect(result.current.messages.map((m) => m.content)).toEqual([
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
    ]);
    expect(result.current.loadOlder).toBeUndefined();
    expect(get).toHaveBeenCalledTimes(4);
});

test("l’historique conserve un nouveau message arrivé pendant la lecture sans rejouer les réactions", async () => {
    const reading = Promise.withResolvers<Response>();
    get.mockReturnValueOnce(reading.promise);
    get.mockResolvedValueOnce(
        Response.json({
            messages: [
                {
                    ...message(1),
                    reactions: { counts: { AGREE: 1 }, myReaction: null },
                },
            ],
            nextCursor: null,
        }),
    );
    const { result } = renderHook(() => useMessageHistory(debateId));
    act(() => result.current.sync());
    const live = message(2);
    act(() => {
        result.current.receive({
            ...live,
            type: "message_sent",
            messageId: live.id,
        });
        result.current.receive({
            debateId,
            type: "reaction_changed",
            messageId: message(1).id,
            changes: { AGREE: 1 },
        });
    });
    await act(async () => {
        reading.resolve(page([1]));
    });
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(result.current.messages.map((m) => m.content)).toEqual(["1", "2"]);
    expect(result.current.messages[0].reactions.counts).toEqual({ AGREE: 1 });
    expect(get).toHaveBeenCalledTimes(2);
});

test("une réponse illisible garde sa référence sans journaliser le message", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
        get.mockResolvedValueOnce(
            Response.json(
                { messages: [{ content: "private" }] },
                { headers: { "X-Request-ID": "ref-history" } },
            ),
        );
        const { result } = renderHook(() => useMessageHistory(debateId));
        await act(() => vi.advanceTimersByTimeAsync(300));
        expect(result.current.error).toBe(true);
        expect(warn).toHaveBeenCalledExactlyOnceWith("debate.history_failed", {
            debateId,
            status: 200,
            requestId: "ref-history",
            reason: "invalid_data",
        });
    } finally {
        warn.mockRestore();
    }
});
