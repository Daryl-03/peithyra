import "server-only";

import { notFound } from "next/navigation";
import { ApiError } from "@/lib/apis/api-error";
import { backendFetch } from "@/lib/apis/backend-fetch";
import {
    fetchDebatesPage,
    fetchPublicDebate,
    toDebateSummary,
} from "./public-feed";

export async function getLatestDebates(limit: number) {
    const data = await fetchDebatesPage(undefined, limit);
    return data.content.map(toDebateSummary);
}

export async function getDebateById(debateId: string) {
    try {
        return await fetchPublicDebate(debateId);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
    }
}

export async function joinDebate(
    debateId: string,
    side: "FOR" | "AGAINST",
): Promise<void> {
    const response = await backendFetch(`/api/debates/${debateId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side }),
    });

    if (!response.ok) throw await ApiError.fromResponse(response);
}

export async function setReadyStatus(
    debateId: string,
    ready: boolean,
): Promise<void> {
    const response = await backendFetch(`/api/debates/${debateId}/ready`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ready }),
    });

    if (!response.ok) throw await ApiError.fromResponse(response);
}
