import "server-only";

import type { DebateDetailsDTO } from "@/features/debates/api/debate-details-dto";
import {
    fetchPublicDebate,
    readPublicFeed,
    toDebateSummary,
} from "@/features/debates/api/public-feed";
import type { DebateStatus } from "@/features/debates/model/debate-summary";
import {
    isUuid,
    mergePages,
    openSeat,
    selectDebate,
} from "@/features/debates/model/feed";
import type { DebateStage } from "@/features/debates/model/types";
import { ApiError } from "@/lib/apis/api-error";
import type { AgoraView } from "../model/types";

type DetailOutcome =
    | { kind: "ok"; details: DebateDetailsDTO }
    /** Absence contrôlée : l’Agora ne bascule jamais en `notFound()`. */
    | { kind: "missing" }
    | { kind: "error" };

/**
 * Lecture du détail d'un sujet : absence contrôlée sur 404. Le détail du
 * sujet sélectionné n'est lu qu'une fois ; jamais une lecture par ligne.
 */
async function readDebateDetails(debateId: string): Promise<DetailOutcome> {
    try {
        const details = await fetchPublicDebate(debateId);
        return { kind: "ok", details };
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            return { kind: "missing" };
        }
        return { kind: "error" };
    }
}

/** Seuls les débats non annulés sont consultables depuis l’Agora. */
function isConsultable(status: DebateStatus): boolean {
    return status !== "CANCELED";
}

/**
 * Scène provisoire (ARCHITECTURE.md « Ce que le flux ne fournit pas encore ») :
 * le détail ne porte ni messages, ni tour actif, ni échéance, ni indicateur de
 * saisie, ni réactions. Les indications inconnues restent vides, jamais
 * fabriquées ; seules la description et le format du détail sont affichés.
 */
function provisionalStage(details: DebateDetailsDTO): DebateStage {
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
 * Agora en données réelles : liste paginée (une page à la fois, 3
 * pages au maximum), sélection dérivée côté serveur, détail unique du sujet
 * sélectionné. Aucun appel STOMP, aucune écriture.
 */
export async function loadAgoraView(
    preferredId?: string | null,
): Promise<AgoraView> {
    const base = {
        preview: false,
        scenario: "real",
        nowIso: new Date().toISOString(),
        timeZone: resolvedTimeZone(),
        turnsById: {},
    } satisfies Omit<
        AgoraView,
        "feed" | "selectedId" | "stage" | "seat" | "pagination"
    >;

    let sample: Awaited<ReturnType<typeof readPublicFeed>>;
    try {
        sample = await readPublicFeed();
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

    let { feed } = sample;
    const { total, nextPageIndex } = sample;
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
                feed = mergePages([[toDebateSummary(outcome.details)], feed]);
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
        selectedId = selectDebate(feed, null)?.id ?? null;
    }

    // Un sujet a pu être retiré entre le chargement de la liste et celui
    // du détail. Dans ce cas, essayer au plus un autre sujet.
    let stage: DebateStage | null = null;
    for (let attempt = 0; selectedId && attempt < 2; attempt++) {
        const outcome: DetailOutcome = detailsCache
            ? { kind: "ok", details: detailsCache }
            : await readDebateDetails(selectedId);
        if (outcome.kind === "error") {
            notice = "Le détail du débat n’a pas pu être chargé.";
            break;
        }
        if (outcome.kind === "ok" && isConsultable(outcome.details.status)) {
            const details = outcome.details;
            feed = feed.map((d) =>
                d.id === details.id ? toDebateSummary(details) : d,
            );
            stage = provisionalStage(details);
            break;
        }
        feed = feed.filter((d) => d.id !== selectedId);
        notice = "Le débat demandé n’est plus disponible.";
        selectedId = selectDebate(feed, null)?.id ?? null;
    }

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
