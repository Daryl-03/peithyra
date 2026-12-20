import "server-only";

import type { DebateDetailsDTO } from "@/features/debates/api/debate-details-dto";
import type { DebateSummaryDTO } from "@/features/debates/api/debate-summary-dto";
import type { DebateStatus } from "@/features/debates/model/debate-summary";
import { ApiError } from "@/lib/apis/api-error";
import {
    isUuid,
    mergePages,
    openSeat,
    selectDebate,
    visibleDebates,
} from "../model/feed";
import type { HomeDebate, HomeStage, HomeViewState } from "../model/types";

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

type DetailOutcome =
    | { kind: "ok"; details: DebateDetailsDTO }
    /** Absence contrôlée : la home ne bascule jamais en `notFound()`. */
    | { kind: "missing" }
    | { kind: "error" };

/** Même modèle de lecture que `features/debates/api/api.ts` (journal, cache). */
async function requestJson<T>(url: string, path: string): Promise<T> {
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

/** Une page de la liste publique ; aucun filtre de statut n'existe au contrat. */
export async function fetchDebatesPage(page: number): Promise<DebatePageDTO> {
    return requestJson<DebatePageDTO>(
        `${process.env.BACKEND_URL}/api/debates?page=${page}&size=${PAGE_SIZE}`,
        "/api/debates",
    );
}

/**
 * Lecture du détail d'un sujet : absence contrôlée sur 404. Le détail du
 * sujet sélectionné n'est lu qu'une fois ; jamais une lecture par ligne.
 */
async function readDebateDetails(debateId: string): Promise<DetailOutcome> {
    try {
        const details = await requestJson<DebateDetailsDTO>(
            `${process.env.BACKEND_URL}/api/debates/${debateId}`,
            `/api/debates/${debateId}`,
        );
        return { kind: "ok", details };
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            return { kind: "missing" };
        }
        return { kind: "error" };
    }
}

/** Résumé de liste → modèle accueil (`participantViewList` → `participants`). */
export function summaryToHomeDebate(item: DebateSummaryDTO): HomeDebate {
    return {
        id: item.id,
        proposition: item.proposition,
        status: item.status,
        createdAt: item.createdAt,
        participants: item.participantViewList.map((participant) => ({
            id: participant.id,
            username: participant.username,
            side: participant.side,
        })),
    };
}

/** Détail → modèle accueil ; enrichit la ligne de résumé déjà chargée. */
function detailsToHomeDebate(item: DebateDetailsDTO): HomeDebate {
    return {
        id: item.id,
        proposition: item.proposition,
        status: item.status,
        createdAt: item.createdAt,
        creatorId: item.creatorId,
        participants: item.participants.map((participant) => ({
            id: participant.id,
            username: participant.username,
            side: participant.side,
        })),
    };
}

/** Seuls les débats non annulés sont consultables depuis la home. */
function isConsultable(status: DebateStatus): boolean {
    return status !== "CANCELED";
}

/**
 * Scène provisoire (ARCHITECTURE.md « Ce que le flux ne fournit pas encore ») :
 * le détail ne porte ni messages, ni tour actif, ni échéance, ni indicateur de
 * saisie, ni réactions. Les indications inconnues restent vides, jamais
 * fabriquées ; seules la description et le format du détail sont affichés.
 */
function provisionalStage(details: DebateDetailsDTO): HomeStage {
    return {
        status: details.status,
        description: details.description,
        format: {
            numberOfTurns: details.format.numberOfTurns,
            turnTimeLimitSeconds: details.format.turnTimeLimitSeconds,
        },
        turns: null,
        deadlineIso: null,
        speakerId: null,
        typing: false,
        messages: [],
        reactionPalette: [],
    };
}

function resolvedTimeZone(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
        return "UTC";
    }
}

/**
 * Vue d'accueil en données réelles : liste paginée (une page à la fois, 3
 * pages au maximum), sélection dérivée côté serveur, détail unique du sujet
 * sélectionné. Aucun appel STOMP, aucune écriture.
 */
export async function loadHomeView(
    preferredId?: string | null,
): Promise<HomeViewState> {
    const base = {
        preview: false,
        scenario: "real",
        nowIso: new Date().toISOString(),
        timeZone: resolvedTimeZone(),
        turnsById: {},
    } satisfies Omit<
        HomeViewState,
        "feed" | "selectedId" | "stage" | "seat" | "pagination"
    >;

    // 1. Liste paginée : page 0, puis les pages suivantes dans la limite de
    // la recherche initiale. Une page intermédiaire manquante ne rend pas la
    // liste inexploitable : l'échantillon chargé reste utilisable.
    let pages: HomeDebate[][] = [];
    let total = 0;
    let totalPages = 0;
    try {
        const first = await fetchDebatesPage(0);
        pages = [first.content.map(summaryToHomeDebate)];
        total = first.totalElements;
        totalPages = first.totalPages;
        for (
            let page = 1;
            page < Math.min(totalPages, MAX_INITIAL_PAGES);
            page += 1
        ) {
            try {
                const next = await fetchDebatesPage(page);
                pages.push(next.content.map(summaryToHomeDebate));
                total = next.totalElements;
                totalPages = next.totalPages;
            } catch {
                break;
            }
        }
    } catch {
        // Échec de la liste : état d'erreur propre (« Réessayer »), jamais
        // rendu comme une liste vide.
        return {
            ...base,
            feed: [],
            selectedId: null,
            stage: null,
            seat: null,
            pagination: null,
            error: true,
        };
    }

    let feed = mergePages(pages);

    // 2. Sélection `?debate=` : UUID validé, statut vérifié, lecture ciblée
    // hors liste. Une absence contrôlée remplace une redirection.
    let notice: string | null = null;
    let detailsCache: DebateDetailsDTO | null = null;
    let selectedId: string | null = null;
    if (preferredId && isUuid(preferredId)) {
        const inFeed = feed.find(
            (debate) =>
                debate.id === preferredId && isConsultable(debate.status),
        );
        if (inFeed) {
            selectedId = preferredId;
        } else {
            const outcome = await readDebateDetails(preferredId);
            if (
                outcome.kind === "ok" &&
                isConsultable(outcome.details.status)
            ) {
                feed = mergePages([
                    [detailsToHomeDebate(outcome.details)],
                    feed,
                ]);
                detailsCache = outcome.details;
                selectedId = preferredId;
            } else if (outcome.kind === "ok") {
                notice = "Le débat demandé n'est pas ouvert à la consultation.";
            } else if (outcome.kind === "missing") {
                notice = "Le débat demandé n'est plus disponible.";
            } else {
                notice = "Le débat demandé n'a pas pu être chargé.";
            }
        }
    }

    // 3. Sélection dérivée quand aucun sujet explicite n'est retenu : mêmes
    // règles que la liste côté client.
    if (!selectedId) {
        selectedId = selectDebate(visibleDebates(feed), null)?.id ?? null;
    }

    // 4. Détail du sujet sélectionné : une seule lecture, réutilisée si le
    // sujet vient de `?debate=`. Échec ou absence : la liste reste utilisable
    // et la scène retombe sur son état générique, sans indication inventée.
    let stage: HomeStage | null = null;
    if (selectedId) {
        const outcome: DetailOutcome = detailsCache
            ? { kind: "ok", details: detailsCache }
            : await readDebateDetails(selectedId);
        if (outcome.kind === "ok") {
            const details = outcome.details;
            feed = feed.map((debate) =>
                debate.id === details.id
                    ? detailsToHomeDebate(details)
                    : debate,
            );
            stage = provisionalStage(details);
        }
    }

    // 5. Pagination : échantillon unique chargé ; la page suivante est
    // proposée quand la collection n'est pas épuisée.
    const nextPageIndex = pages.length < totalPages ? pages.length : null;

    return {
        ...base,
        feed,
        selectedId,
        stage,
        seat: openSeat(feed),
        pagination: total > 0 ? { loaded: feed.length, total } : null,
        nextPageIndex,
        notice,
    };
}
