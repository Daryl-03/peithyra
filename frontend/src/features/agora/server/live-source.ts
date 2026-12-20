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
 * Avec un lien direct, le détail et la liste sont indépendants.
 * Sans identifiant, la sélection dépend du premier lot de résultats.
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

    const requestedId = preferredId && isUuid(preferredId) ? preferredId : null;
    const requestedDetail = requestedId ? readDebateDetails(requestedId) : null;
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
    let notice: string | null = null;
    let selectedId: string | null =
        requestedId ?? selectDebate(feed, null)?.id ?? null;
    let stage: DebateStage | null = null;
    // Si le sujet a disparu, on autorise une seule tentative de repli.
    for (let attempt = 0; selectedId && attempt < 2; attempt++) {
        const outcome: DetailOutcome = await (attempt === 0 && requestedDetail
            ? requestedDetail
            : readDebateDetails(selectedId));
        const listed = feed.some(
            (d) => d.id === selectedId && isConsultable(d.status),
        );
        if (outcome.kind === "ok" && isConsultable(outcome.details.status)) {
            const summary = toDebateSummary(outcome.details);
            feed = listed
                ? feed.map((d) => (d.id === summary.id ? summary : d))
                : mergePages([[summary], feed]);
            stage = provisionalStage(outcome.details);
            break;
        }
        if (outcome.kind === "error" && listed) {
            notice = "Le détail du débat n’a pas pu être chargé.";
            break;
        }
        if (outcome.kind === "error")
            notice = "Le débat demandé n'a pas pu être chargé.";
        else if (outcome.kind === "missing")
            notice = "Le débat demandé n'est plus disponible.";
        else notice = "Le débat demandé n'est pas ouvert à la consultation.";
        feed = feed.filter((d) => d.id !== selectedId);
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
