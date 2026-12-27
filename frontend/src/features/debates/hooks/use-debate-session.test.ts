import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { DebateDetails } from "../model/debate-details";
import { useDebateSession } from "./use-debate-session";

const socket = vi.hoisted(() => ({
    subscribe: vi.fn(),
    connect: () => {},
    close: () => {},
}));
vi.mock("@stomp/stompjs", () => ({
    Client: class {
        subscribe = socket.subscribe;
        onConnect = () => {};
        onWebSocketClose = () => {};
        activate() {
            socket.connect = this.onConnect;
            socket.close = this.onWebSocketClose;
        }
        deactivate() {}
    },
}));

const debate: DebateDetails = {
    id: "00000000-0000-4000-8000-000000000001",
    status: "WAITING_FOR_READY",
    proposition: "Un débat",
    description: "",
    creatorId: "a",
    createdAt: new Date().toISOString(),
    participants: [],
    format: { numberOfTurns: 3, turnTimeLimitSeconds: 30 },
};

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

test("la déconnexion ne déclenche aucun polling, la reconnexion et le retour sur l’onglet resynchronisent", async () => {
    vi.useFakeTimers();
    const read = vi.fn(async () => Response.json(debate));
    vi.stubGlobal("fetch", read);
    const { result, unmount } = renderHook(() => useDebateSession(debate));
    await act(async () => socket.connect());
    expect(result.current.connected).toBe(true);
    act(() => socket.close());
    expect(result.current.connected).toBe(false);
    await act(async () => vi.advanceTimersByTimeAsync(60000));
    expect(read).toHaveBeenCalledTimes(1);
    await act(async () => socket.connect());
    expect(read).toHaveBeenCalledTimes(2);
    await act(async () => {
        document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(read).toHaveBeenCalledTimes(3);
    unmount();
    document.dispatchEvent(new Event("visibilitychange"));
    expect(read).toHaveBeenCalledTimes(3);
});

test("une seule vérification à l’expiration même si l’horloge est recalée, puis une par nouvelle intervention", async () => {
    vi.useFakeTimers();
    const current: DebateDetails = {
        ...debate,
        status: "ONGOING",
        activeTurn: {
            turnNumber: 1,
            interventionNumber: 1,
            startedAt: new Date().toISOString(),
        },
    };
    const read = vi.fn(async () => {
        const adjusted = String(Date.now() + 100);
        return Response.json(current, {
            headers: {
                "X-Server-Received-At": adjusted,
                "X-Server-Time": adjusted,
            },
        });
    });
    vi.stubGlobal("fetch", read);
    const { result } = renderHook(() => useDebateSession(current, false));
    await act(async () => vi.advanceTimersByTimeAsync(31200));
    expect(result.current.offset).toBe(100);
    await act(async () => vi.advanceTimersByTimeAsync(60000));
    expect(read).toHaveBeenCalledTimes(1);
    await act(async () => socket.connect());
    act(() =>
        socket.subscribe.mock.calls[0][1]({
            body: JSON.stringify({
                type: "active_turn_changed",
                debateId: current.id,
                turnNumber: 1,
                interventionNumber: 2,
                startedAt: new Date().toISOString(),
            }),
        }),
    );
    await act(async () => vi.advanceTimersByTimeAsync(31200));
    expect(read).toHaveBeenCalledTimes(3);
});
