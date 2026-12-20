"use client";

import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Client } from "@stomp/stompjs";
import { useEffect } from "react";

export function useDebateEvents(debateId: string) {
    const { accessTokenRaw } = useKindeBrowserClient();

    useEffect(() => {
        if (!accessTokenRaw) {
            return;
        }
        const stompClient = new Client({
            brokerURL: "ws://localhost:8080/ws",
            connectHeaders: {
                Authorization: `Bearer ${accessTokenRaw}`,
            },
        });
        stompClient.onConnect = () => {
            stompClient.subscribe(`/topic/debates/${debateId}`, (message) => {
                const event = JSON.parse(message.body);
                console.log("Received debate event:", event);
            });
        };
        stompClient.activate();
        return () => {
            void stompClient.deactivate();
        };
    }, [debateId, accessTokenRaw]);
}
