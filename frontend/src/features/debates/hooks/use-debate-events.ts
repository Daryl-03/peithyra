"use client";

import { Client } from "@stomp/stompjs";
import { useEffect, useEffectEvent, useState } from "react";
import { type DebateEvent, eventSchema } from "../model/conversation";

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
    const [connected, setConnected] = useState(false);
    useEffect(() => {
        if (!debateId) return;
        let closed = false;
        const client = new Client({
            brokerURL: brokerURL(),
            connectionTimeout: 8000,
        });
        client.onConnect = () => {
            if (closed) return;
            client.subscribe(`/topic/debates/${debateId}`, (message) => {
                if (closed) return;
                let data: unknown;
                try {
                    data = JSON.parse(message.body);
                } catch {
                    return;
                }
                const parsed = eventSchema.safeParse(data);
                if (parsed.success && parsed.data.debateId === debateId)
                    receive(parsed.data);
            });
            setConnected(true);
            sync();
        };
        client.onWebSocketClose = () => {
            if (!closed) setConnected(false);
        };
        client.activate();
        return () => {
            closed = true;
            void client.deactivate();
        };
    }, [debateId]);
    useEffect(() => {
        if (!debateId) return;
        const visible = () => {
            if (document.visibilityState === "visible") sync();
        };
        document.addEventListener("visibilitychange", visible);
        const timer = connected ? undefined : window.setInterval(visible, 5000);
        return () => {
            document.removeEventListener("visibilitychange", visible);
            window.clearInterval(timer);
        };
    }, [connected, debateId]);
    return connected && !!debateId;
}
