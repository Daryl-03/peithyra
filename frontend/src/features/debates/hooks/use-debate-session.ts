import { useEffect, useEffectEvent, useRef, useState } from "react";
import { reportReadFailure } from "../api/read-diagnostics";
import type { DebateDetails } from "../model/debate-details";
import type { DebateEvent } from "../model/debate-event";
import { useDebateEvents } from "./use-debate-events";
import { useMessageHistory } from "./use-message-history";

function isTerminal(debate: DebateDetails) {
    return debate.status === "CANCELED" || debate.status === "DONE";
}

// Mount once per debate id. The proposal observes membership without reading the chat.
export function useDebateSession(initial: DebateDetails, withChat = true) {
    const [debate, setDebate] = useState(initial);
    const [offset, setOffset] = useState(0);
    const [failed, setFailed] = useState(false);
    const pending = useRef<AbortController | null>(null);
    const id = initial.id;
    const history = useMessageHistory(
        withChat && (debate.status === "ONGOING" || debate.status === "DONE")
            ? id
            : null,
    );

    useEffect(() => {
        setDebate(initial);
        return () => pending.current?.abort();
    }, [initial]);

    async function reload() {
        pending.current?.abort();
        const controller = new AbortController();
        pending.current = controller;
        const sentAt = Date.now();
        let response: Response | undefined;
        try {
            response = await fetch(`/api/agora/debates/${id}`, {
                signal: controller.signal,
                cache: "no-store",
            });
            if (controller.signal.aborted) return;
            if (response.status === 404 || response.status === 410) {
                setDebate((d) => ({
                    ...d,
                    status: "CANCELED",
                    activeTurn: null,
                }));
                return;
            }
            if (!response.ok) throw new Error();
            // Exclude the backend read time when estimating the clock offset.
            const receivedAt = Number(
                response.headers.get("X-Server-Received-At"),
            );
            const repliedAt = Number(response.headers.get("X-Server-Time"));
            if (receivedAt && repliedAt)
                setOffset(
                    Math.round(
                        (receivedAt - sentAt + (repliedAt - Date.now())) / 2,
                    ),
                );
            const next: DebateDetails = await response.json();
            if (next.id !== id) throw new Error();
            if (controller.signal.aborted) return;
            setFailed(false);
            setDebate((d) => (isTerminal(d) ? d : next));
            if (next.status === "DONE") history.refreshSoon();
        } catch {
            if (controller.signal.aborted) return;
            reportReadFailure("sync", id, response);
            setFailed(true);
        } finally {
            if (pending.current === controller) pending.current = null;
        }
    }
    function ready(participantId: string, isReady: boolean) {
        setDebate((d) =>
            d.status !== "WAITING_FOR_READY"
                ? d
                : {
                      ...d,
                      participants: d.participants.map((p) =>
                          p.id === participantId ? { ...p, isReady } : p,
                      ),
                  },
        );
    }
    function receive(event: DebateEvent) {
        if (
            event.type === "message_sent" ||
            event.type === "reaction_changed"
        ) {
            if (withChat) history.receive(event);
            return;
        }
        // Keep a pending membership refresh when a readiness event races it.
        if (event.type === "participant_ready_changed") {
            ready(event.participantId, event.isReady);
            if (pending.current) void reload();
            return;
        }
        // Never let an older snapshot overwrite a newer transition.
        pending.current?.abort();
        setFailed(false);
        switch (event.type) {
            case "participants_changed":
                void reload();
                break;
            case "active_turn_changed": {
                const { turnNumber, interventionNumber, startedAt } = event;
                setDebate((d) => {
                    const previous = d.activeTurn;
                    if (
                        isTerminal(d) ||
                        (previous &&
                            (previous.turnNumber > turnNumber ||
                                (previous.turnNumber === turnNumber &&
                                    previous.interventionNumber >=
                                        interventionNumber)))
                    )
                        return d;
                    return {
                        ...d,
                        status: "ONGOING",
                        activeTurn: {
                            turnNumber,
                            interventionNumber,
                            startedAt,
                        },
                    };
                });
                break;
            }
            case "debate_status_changed":
                if (
                    event.newStatus === "DONE" ||
                    event.newStatus === "CANCELED"
                ) {
                    setDebate((d) => ({
                        ...d,
                        status: event.newStatus,
                        activeTurn: null,
                    }));
                    if (event.newStatus === "DONE") history.refreshSoon();
                } else if (!debate.activeTurn) void reload();
        }
    }

    const connected = useDebateEvents(
        isTerminal(debate) ? null : id,
        receive,
        () => {
            void reload();
            history.sync();
        },
    );

    // A terminal event or a handover may be missed during a network interruption.
    const recover = useEffectEvent(() => void reload());
    const checkedDeadline = useRef<number | null>(null);
    const turn = debate.activeTurn;
    const deadline = turn
        ? Date.parse(turn.startedAt) + debate.format.turnTimeLimitSeconds * 1000
        : 0;
    useEffect(() => {
        if (
            !deadline ||
            debate.status !== "ONGOING" ||
            checkedDeadline.current === deadline
        )
            return;
        const delay = deadline - offset - Date.now() + 1200;
        // A clock correction on the same expired turn must not restart this timer.
        const timeout = window.setTimeout(
            () => {
                checkedDeadline.current = deadline;
                recover();
            },
            Math.max(0, delay),
        );
        return () => window.clearTimeout(timeout);
    }, [deadline, offset, debate.status]);

    function confirm(participantId: string, value: boolean) {
        ready(participantId, value);
        if (!connected || pending.current) void reload();
    }

    return {
        debate,
        offset,
        connected,
        failed,
        reload,
        ready: confirm,
        history,
    };
}
export type DebateSession = ReturnType<typeof useDebateSession>;
