import type {
    DebateSide,
    DebateSummary,
} from "@/features/debates/model/debate-summary";
import type { DebateDetails } from "./debate-details";

export type DebateFeed = {
    feed: DebateSummary[];
    total: number;
    nextPageIndex: number | null;
    selectedId: string | null;
    details: Pick<DebateDetails, "description" | "format"> | null;
    notice: string | null;
};

export type RailTab = "live" | "join" | "done";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
    return UUID_PATTERN.test(value);
}

/** Les débats annulés quittent la liste. */
export function visibleDebates(feed: DebateSummary[]): DebateSummary[] {
    return feed.filter((debate) => debate.status !== "CANCELED");
}

export function filterByTab(
    feed: DebateSummary[],
    tab: RailTab,
): DebateSummary[] {
    const status =
        tab === "live"
            ? "ONGOING"
            : tab === "join"
              ? "WAITING_FOR_OPPONENT"
              : "DONE";
    return feed.filter((debate) => debate.status === status);
}

export function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");
}

/** Recherche sur la proposition et les noms, insensible à la casse et aux accents. */
export function matchesSearch(debate: DebateSummary, query: string): boolean {
    const normalized = normalizeText(query.trim());
    if (!normalized) return true;
    const haystacks = [
        debate.proposition,
        ...debate.participants.map((participant) => participant.username),
    ];
    return haystacks.some((value) => normalizeText(value).includes(normalized));
}

export function hasFreeSeat(debate: DebateSummary): boolean {
    return (
        debate.status === "WAITING_FOR_OPPONENT" &&
        debate.participants.length === 1
    );
}

export function freeSide(debate: DebateSummary): DebateSide | null {
    if (!hasFreeSeat(debate)) return null;
    return debate.participants[0].side === "FOR" ? "AGAINST" : "FOR";
}

/** Une seule place libre sous la liste : celle qui attend le plus longtemps. */
export function openSeat(feed: DebateSummary[]): DebateSummary | null {
    const seats = feed.filter(hasFreeSeat);
    if (seats.length === 0) return null;
    return [...seats].sort(
        (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    )[0];
}

function byNewest(a: DebateSummary, b: DebateSummary): number {
    return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
}

function hasOnePerSide(debate: DebateSummary): boolean {
    const sides = new Set(debate.participants.map((p) => p.side));
    return (
        debate.participants.length === 2 &&
        sides.has("FOR") &&
        sides.has("AGAINST")
    );
}

/**
 * Ordre de sélection : sujet explicite visible conservé, puis un direct par
 * camp (le plus récent), sinon la première place libre de la liste (ordre
 * d'affichage de l'onglet « À rejoindre »), sinon un terminé.
 */
export function selectDebate(
    feed: DebateSummary[],
    preferredId: string | null,
): DebateSummary | null {
    const visible = visibleDebates(feed);
    if (preferredId && isUuid(preferredId)) {
        const explicit = visible.find((debate) => debate.id === preferredId);
        if (explicit) return explicit;
    }
    const ongoing = visible.filter(
        (debate) => debate.status === "ONGOING" && hasOnePerSide(debate),
    );
    if (ongoing.length > 0) {
        return [...ongoing].sort(byNewest)[0];
    }
    const seat = visible.find(hasFreeSeat);
    if (seat) return seat;
    const done = visible.filter((debate) => debate.status === "DONE");
    if (done.length > 0) return [...done].sort(byNewest)[0];
    return null;
}

/** Déduplication d'une suite de pages par identifiant. */
export function mergePages(pages: DebateSummary[][]): DebateSummary[] {
    const seen = new Set<string>();
    const merged: DebateSummary[] = [];
    for (const page of pages) {
        for (const debate of page) {
            if (seen.has(debate.id)) continue;
            seen.add(debate.id);
            merged.push(debate);
        }
    }
    return merged;
}
