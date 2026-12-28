"use client";

import { Client } from "@stomp/stompjs";
import { useEffect, useEffectEvent, useState } from "react";
import { type DebateEvent, eventSchema } from "../model/debate-event";

function brokerURL() {
    const { hostname, host, protocol } = window.location;
    if (process.env.NEXT_PUBLIC_DEBATE_WS_URL)
        return process.env.NEXT_PUBLIC_DEBATE_WS_URL;
    if (hostname === "localhost" || hostname === "127.0.0.1")
        return "ws://localhost:8080/ws";
    return `${protocol === "https:" ? "wss" : "ws"}://${host}/ws`;
}

// Every debate topic is public. Personal reactions and all writes use authenticated HTTP.
export function useDebateEvents(
    debateId: string | null,
    onEvent: (event: DebateEvent) => void,
    onSync: () => void,
) {
    const receive = useEffectEvent(onEvent);
    const sync = useEffectEvent(onSync);
    const [connectedId, setConnectedId] = useState<string | null>(null);
    useEffect(() => {
        if (!debateId) return;
        let closed = false;
        let interrupted = false;
        let invalidReported = false;

        function invalidEvent(reason: "json" | "schema" | "debate_mismatch") {
            if (invalidReported) return;
            invalidReported = true;
            console.warn("debate.ws.invalid_event", { debateId, reason });
        }

        function interrupt(reason: "stomp" | "close", code?: number) {
            if (closed || interrupted) return;
            interrupted = true;
            console.warn("debate.ws.interrupted", { debateId, reason, code });
        }

        const client = new Client({
            brokerURL: brokerURL(),
            connectionTimeout: 8000,
        });
        client.onConnect = () => {
            if (closed) return;
            if (interrupted)
                console.info("debate.ws.reconnected", { debateId });
            interrupted = false;
            invalidReported = false;
            client.subscribe(`/topic/debates/${debateId}`, (message) => {
                if (closed) return;
                let data: unknown;
                try {
                    data = JSON.parse(message.body);
                } catch {
                    return invalidEvent("json");
                }
                const parsed = eventSchema.safeParse(data);
                if (!parsed.success) return invalidEvent("schema");
                if (parsed.data.debateId !== debateId)
                    return invalidEvent("debate_mismatch");
                receive(parsed.data);
            });
            setConnectedId(debateId);
            sync();
        };
        client.onStompError = () => interrupt("stomp");
        client.onWebSocketClose = (event) => {
            interrupt("close", event?.code);
            if (!closed) setConnectedId(null);
        };
        const visible = () => {
            if (document.visibilityState === "visible") sync();
        };
        document.addEventListener("visibilitychange", visible);
        client.activate();
        return () => {
            closed = true;
            document.removeEventListener("visibilitychange", visible);
            setConnectedId(null);
            void client.deactivate();
        };
    }, [debateId]);
    return debateId !== null && connectedId === debateId;
}
