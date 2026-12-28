import {
    useCallback,
    useEffect,
    useEffectEvent,
    useRef,
    useState,
} from "react";
import { reportReadFailure } from "../api/read-diagnostics";
import {
    applyChatEvent,
    historySchema,
    type Message,
    type MessageCursor,
    mergeMessages,
} from "../model/conversation";
import type { ChatEvent } from "../model/debate-event";
import type { Reaction } from "../model/reaction";

async function readPage(
    id: string,
    signal: AbortSignal,
    before?: MessageCursor | null,
) {
    const query = before
        ? "?" +
          new URLSearchParams({
              beforeId: before.id,
              beforeCreatedAt: before.createdAt,
          })
        : "";
    let response: Response | undefined;
    try {
        response = await fetch(`/api/agora/debates/${id}/messages${query}`, {
            signal,
            cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const page = historySchema.parse(await response.json());
        if (page.messages.some((m) => m.debateId !== id)) throw new Error();
        return page;
    } catch (error) {
        if (!signal.aborted) reportReadFailure("history", id, response);
        throw error;
    }
}

export function useMessageHistory(id: string | null) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [cursor, setCursor] = useState<MessageCursor | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const request = useRef<AbortController | null>(null);
    const older = useRef(false);
    const lastSync = useRef<string | undefined>(undefined);
    const changedDuringRead = useRef(false);
    const refreshTimer = useRef<number | undefined>(undefined);

    function refreshSoon() {
        if (!id) return;
        window.clearTimeout(refreshTimer.current);
        refreshTimer.current = window.setTimeout(() => void read(), 250);
    }

    async function read(before?: MessageCursor | null) {
        if (!id) return;
        window.clearTimeout(refreshTimer.current);
        if (request.current) {
            changedDuringRead.current = true;
            return;
        }
        const controller = new AbortController();
        request.current = controller;
        changedDuringRead.current = false;
        older.current = !!before;
        setLoading(true);
        setError(false);
        try {
            const { signal } = controller;
            let page = await readPage(id, signal, before);
            const incoming = [...page.messages];
            // After a long disconnect, bridge the gap to the last snapshot.
            const boundary = before ? undefined : lastSync.current;
            while (
                boundary &&
                page.nextCursor &&
                !page.messages.some((m) => m.id === boundary)
            ) {
                const cursor = page.nextCursor;
                page = await readPage(id, signal, cursor);
                if (page.nextCursor?.id === cursor.id) {
                    console.warn("debate.history_cursor_stalled", {
                        debateId: id,
                    });
                    throw new Error();
                }
                incoming.push(...page.messages);
            }
            if (signal.aborted) return;
            setMessages((previous) => mergeMessages(previous, incoming));
            if (!boundary) setCursor(page.nextCursor);
            if (!before) lastSync.current = incoming[0]?.id;
            if (changedDuringRead.current) refreshSoon();
        } catch {
            if (!controller.signal.aborted) setError(true);
        } finally {
            if (request.current === controller) {
                request.current = null;
                setLoading(false);
            }
        }
    }

    // Give the subscription a chance to start before the first read.
    // A slow or unavailable socket must never block the conversation.
    const loadLatest = useEffectEvent(refreshSoon);
    useEffect(() => {
        if (!id) return;
        loadLatest();
        return () => {
            request.current?.abort();
            request.current = null;
            window.clearTimeout(refreshTimer.current);
        };
    }, [id]);

    function receive(event: ChatEvent) {
        // Messages merge by id. Deltas might already be in the snapshot; reconcile
        // instead of applying them twice to the returned counts.
        if (event.type === "reaction_changed" && request.current)
            changedDuringRead.current = true;
        setMessages((previous) => applyChatEvent(previous, event));
    }
    const select = useCallback(
        (messageId: string, type: Reaction | null, localOnly: boolean) => {
            setMessages((previous) =>
                previous.map((message) => {
                    if (message.id !== messageId) return message;
                    const { myReaction } = message.reactions;
                    const counts = { ...message.reactions.counts };
                    if (localOnly && type !== myReaction) {
                        if (myReaction)
                            counts[myReaction] = Math.max(
                                0,
                                (counts[myReaction] ?? 0) - 1,
                            );
                        if (type) counts[type] = (counts[type] ?? 0) + 1;
                    }
                    return {
                        ...message,
                        reactions: { counts, myReaction: type },
                    };
                }),
            );
            if (request.current) changedDuringRead.current = true;
        },
        [],
    );
    return {
        messages,
        loading,
        error,
        receive,
        select,
        refreshSoon,
        sync: () => void read(),
        retry: () => read(older.current ? cursor : null),
        loadOlder: cursor ? () => read(cursor) : undefined,
    };
}
