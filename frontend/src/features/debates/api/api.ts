import "server-only";

import { notFound } from "next/navigation";
import { ApiError } from "@/lib/apis/api-error";
import { backendFetch, getPublicJson } from "@/lib/apis/backend-fetch";
import type { CreateDebateInput } from "../model/create-debate-schema";
import type { DebateDetails } from "../model/debate-details";
import type { DebateSide } from "../model/debate-side";
import type { DebateDetailsDTO } from "./debate-details-dto";
import { toDebateSummary } from "./debate-mapper";
import type { DebatePageDTO } from "./debate-summary-dto";

const PAGE_SIZE = 20;
const INITIAL_PAGES = 3;

export function fetchDebate(
    debateId: string,
    signal?: AbortSignal,
): Promise<DebateDetails> {
    return getPublicJson<DebateDetailsDTO>(
        `/api/debates/${encodeURIComponent(debateId)}`,
        signal,
    );
}

// The first request covers three pages. Further reads use the smaller page size.
export async function getDebatesPage(page = 0) {
    const size = page === 0 ? PAGE_SIZE * INITIAL_PAGES : PAGE_SIZE;
    const data = await getPublicJson<DebatePageDTO>(
        `/api/debates?page=${page}&size=${size}`,
    );
    const next = page === 0 ? INITIAL_PAGES : page + 1;
    return {
        feed: data.content.map(toDebateSummary),
        total: data.totalElements,
        nextPageIndex: data.page + 1 < data.totalPages ? next : null,
    };
}

export async function getDebateById(debateId: string) {
    try {
        return await fetchDebate(debateId);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) notFound();
        throw error;
    }
}

export async function joinDebate(
    debateId: string,
    side: DebateSide,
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

export async function createDebate(
    input: CreateDebateInput,
): Promise<{ id: string }> {
    const response = await backendFetch("/api/debates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
    });
    if (!response.ok) throw await ApiError.fromResponse(response);
    return response.json();
}

export async function leaveDebate(debateId: string): Promise<void> {
    const response = await backendFetch(`/api/debates/${debateId}/leave`, {
        method: "POST",
    });
    if (!response.ok) throw await ApiError.fromResponse(response);
}
