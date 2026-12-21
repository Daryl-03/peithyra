import type {
    DebateSide,
    DebateStatus,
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

export type DebateTab = "live" | "join" | "done";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
    return UUID_PATTERN.test(value);
}

const tabByStatus: Record<DebateStatus, DebateTab | null> = {
    ONGOING: "live",
    WAITING_FOR_READY: "live",
    WAITING_FOR_OPPONENT: "join",
    DONE: "done",
    CANCELED: null,
};

export function tabForDebate(debate: DebateSummary) {
    return tabByStatus[debate.status];
}

export function visibleDebates(feed: DebateSummary[]): DebateSummary[] {
    return feed.filter((debate) => tabForDebate(debate) !== null);
}

export function filterByTab(
    feed: DebateSummary[],
    tab: DebateTab,
): DebateSummary[] {
    const rows = feed.filter((debate) => tabForDebate(debate) === tab);
    if (tab !== "live") return rows;
    // Keep the API order within each group, even after loading another page.
    return rows.sort(
        (a, b) =>
            Number(a.status === "WAITING_FOR_READY") -
            Number(b.status === "WAITING_FOR_READY"),
    );
}

export function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");
}

/** Search over the proposition and names, insensitive to case and accents. */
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

/** A single free seat under the list: the one waiting the longest. */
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

/** A direct link takes priority over live pairs, preparing pairs, seats and archives. */
export function selectDebate(
    feed: DebateSummary[],
    preferredId: string | null,
): DebateSummary | null {
    const visible = visibleDebates(feed);
    if (preferredId && isUuid(preferredId)) {
        const explicit = visible.find((debate) => debate.id === preferredId);
        if (explicit) return explicit;
    }
    for (const status of ["ONGOING", "WAITING_FOR_READY"]) {
        const pair = visible
            .filter(
                (debate) => debate.status === status && hasOnePerSide(debate),
            )
            .sort(byNewest)[0];
        if (pair) return pair;
    }
    const seat = visible.find(hasFreeSeat);
    if (seat) return seat;
    const done = visible.filter((debate) => debate.status === "DONE");
    if (done.length > 0) return [...done].sort(byNewest)[0];
    return null;
}

/** Deduplicate a sequence of pages by identifier. */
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
