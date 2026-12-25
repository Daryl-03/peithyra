"use client";

import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Client } from "@stomp/stompjs";
import { useEffect, useEffectEvent } from "react";
import { z } from "zod";
import { debateIdSchema } from "../model/debate-id";

const readyChanged = z.object({
	type: z.literal("participant_ready_changed"),
    debateId: debateIdSchema,
    participantId: z.uuid(),
    isReady: z.boolean(),
});

export function useDebateEvents(
    debateId: string,
    onReadyChange: (participantId: string, ready: boolean) => void,
) {
    const { accessTokenRaw } = useKindeBrowserClient();
    const update = useEffectEvent(onReadyChange);

    useEffect(() => {
        if (!accessTokenRaw) return;
        const local =
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1";
        const brokerURL =
            process.env.NEXT_PUBLIC_DEBATE_WS_URL ||
            (local ? "ws://localhost:8080/ws" : null);
        if (!brokerURL) return;

        const client = new Client({
            brokerURL,
            connectHeaders: { Authorization: `Bearer ${accessTokenRaw}` },
        });
        client.onConnect = () => {
            client.subscribe(`/topic/debates/${debateId}`, (message) => {
                let payload: unknown;
                try {
                    payload = JSON.parse(message.body);
                } catch {
                    return;
                }
                const event = readyChanged.safeParse(payload);
                if (event.success && event.data.debateId === debateId) {
                    update(event.data.participantId, event.data.isReady);
                }
            });
        };
        client.activate();
        return () => {
            void client.deactivate();
        };
    }, [debateId, accessTokenRaw]);
}
