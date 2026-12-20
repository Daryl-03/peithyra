import "server-only";
import { ApiError } from "@/lib/apis/api-error";
import type { DebateSummary } from "../model/debate-summary";
import { mergePages } from "../model/feed";
import type { DebateDetailsDTO } from "./debate-details-dto";
import type { DebateSummaryDTO } from "./debate-summary-dto";

/** Contrats de liste acceptés : page/size uniquement (ARCHITECTURE.md). */
const PAGE_SIZE = 20;
/** Recherche initiale limitée à 3 pages de 20 ; le reste via « Charger la suite ». */
const MAX_INITIAL_PAGES = 3;

export type DebatePageDTO = {
    content: DebateSummaryDTO[];
    page: number;
    size: number;
    totalPages: number;
    totalElements: number;
};

async function requestJson<T>(path: string, query = ""): Promise<T> {
    const url = `${process.env.BACKEND_URL}${path}${query}`;
    const startedAt = performance.now();
    const response = await fetch(url, { cache: "no-cache" }).catch(
        (error: unknown) => {
            throw ApiError.fromUnknown(error);
        },
    );
    console.info("Backend HTTP response", {
        method: "GET",
        path,
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
        requestId: response.headers.get("X-Request-ID"),
    });
    if (!response.ok) throw await ApiError.fromResponse(response);
    return (await response.json()) as T;
}

export function fetchPublicDebate(debateId: string) {
    return requestJson<DebateDetailsDTO>(
        `/api/debates/${encodeURIComponent(debateId)}`,
    );
}

export function fetchDebatesPage(page?: number, size = PAGE_SIZE) {
    const query =
        page === undefined ? `?size=${size}` : `?page=${page}&size=${size}`;
    return requestJson<DebatePageDTO>("/api/debates", query);
}

export function toDebateSummary(
    item: DebateSummaryDTO | DebateDetailsDTO,
): DebateSummary {
    const { id, createdAt, creatorId, proposition, status } = item;
    const participants =
        "participantViewList" in item
            ? item.participantViewList
            : item.participants;
    return {
        id,
        createdAt,
        proposition,
        status,
        ...(creatorId ? { creatorId } : {}),
        participants: participants.map(({ id, username, side }) => ({
            id,
            username,
            side,
        })),
    };
}

/** Même échantillon initial sur les deux pages. Seule l’Agora charge le détail. */
export async function readPublicFeed() {
    const first = await fetchDebatesPage(0);
    const pages = [first.content.map(toDebateSummary)];
    let { totalElements: total, totalPages } = first;
    while (pages.length < Math.min(totalPages, MAX_INITIAL_PAGES)) {
        try {
            const next = await fetchDebatesPage(pages.length);
            pages.push(next.content.map(toDebateSummary));
            total = next.totalElements;
            totalPages = next.totalPages;
        } catch {
            // L’Agora pourra reprendre à la première page manquante.
            break;
        }
    }
    return {
        feed: mergePages(pages),
        total,
        nextPageIndex: pages.length < totalPages ? pages.length : null,
    };
}
