import "server-only";
import { ApiError } from "@/lib/apis/api-error";
import type { DebateSummary } from "../model/debate-summary";
import {
    type DebateFeed,
    isUuid,
    mergePages,
    selectDebate,
} from "../model/feed";
import type { DebateDetailsDTO } from "./debate-details-dto";
import type { DebateSummaryDTO } from "./debate-summary-dto";

const PAGE_SIZE = 20;
/** La première lecture regroupe trois pages. La suite se charge par lots de 20. */
const INITIAL_PAGES = 3;

type DebatePageDTO = {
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

function toDebateSummary(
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

export async function readPublicFeed(page = 0) {
    const size = page === 0 ? PAGE_SIZE * INITIAL_PAGES : PAGE_SIZE;
    const data = await requestJson<DebatePageDTO>(
        "/api/debates",
        `?page=${page}&size=${size}`,
    );
    const next = page === 0 ? INITIAL_PAGES : page + 1;
    return {
        feed: mergePages([data.content.map(toDebateSummary)]),
        total: data.totalElements,
        nextPageIndex: data.page + 1 < data.totalPages ? next : null,
    };
}

// Une fiche indisponible ne doit pas empêcher la consultation des autres débats.
async function readDetail(id: string) {
    try {
        const debate = await fetchPublicDebate(id);
        return debate.status === "CANCELED" ? "canceled" : debate;
    } catch (error) {
        return error instanceof ApiError && error.status === 404
            ? "missing"
            : "error";
    }
}

const notices = {
    missing: "Le débat demandé n'est plus disponible.",
    canceled: "Le débat demandé n'est pas ouvert à la consultation.",
    error: "Le débat demandé n'a pas pu être chargé.",
};

export async function readFeedWithSelection(
    preferredId?: string | null,
): Promise<DebateFeed> {
    const requested = preferredId && isUuid(preferredId) ? preferredId : null;
    // Un lien direct permet de demander la fiche sans attendre la liste.
    const pending = requested ? readDetail(requested) : null;
    const { feed, total, nextPageIndex } = await readPublicFeed();
    let selectedId: string | null =
        requested ?? selectDebate(feed, null)?.id ?? null;
    let notice: string | null = null;
    let details: DebateFeed["details"] = null;

    // Si le sujet a disparu, essayer au plus un autre débat.
    for (let attempt = 0; selectedId && attempt < 2; attempt++) {
        const result = await (attempt === 0 && pending
            ? pending
            : readDetail(selectedId));
        const index = feed.findIndex((debate) => debate.id === selectedId);
        if (typeof result !== "string") {
            const summary = toDebateSummary(result);
            if (index === -1) feed.unshift(summary);
            else feed[index] = summary;
            details = {
                description: result.description,
                format: result.format,
            };
            break;
        }
        if (
            result === "error" &&
            index >= 0 &&
            feed[index].status !== "CANCELED"
        ) {
            notice = "Le détail du débat n’a pas pu être chargé.";
            break;
        }
        notice = notices[result];
        if (index >= 0) feed.splice(index, 1);
        selectedId = selectDebate(feed, null)?.id ?? null;
    }

    return { feed, total, nextPageIndex, selectedId, details, notice };
}
