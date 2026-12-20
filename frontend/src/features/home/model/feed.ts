import type { DebateSide } from "@/features/debates/model/debate-summary";
import type { HomeDebate } from "./types";

export type RailTab = "live" | "join" | "done";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
    return UUID_PATTERN.test(value);
}

/** Les débats annulés quittent la liste. */
export function visibleDebates(feed: HomeDebate[]): HomeDebate[] {
    return feed.filter((debate) => debate.status !== "CANCELED");
}

export function filterByTab(feed: HomeDebate[], tab: RailTab): HomeDebate[] {
    const visible = visibleDebates(feed);
    if (tab === "live") {
        return visible.filter((debate) => debate.status === "ONGOING");
    }
    if (tab === "join") {
        return visible.filter(
            (debate) => debate.status === "WAITING_FOR_OPPONENT",
        );
    }
    return visible.filter((debate) => debate.status === "DONE");
}

export function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "");
}

/** Recherche sur la proposition et les noms, insensible à la casse et aux accents. */
export function matchesSearch(debate: HomeDebate, query: string): boolean {
    const normalized = normalizeText(query.trim());
    if (!normalized) return true;
    const haystacks = [
        debate.proposition,
        ...debate.participants.map((participant) => participant.username),
    ];
    return haystacks.some((value) => normalizeText(value).includes(normalized));
}

export function hasFreeSeat(debate: HomeDebate): boolean {
    return (
        debate.status === "WAITING_FOR_OPPONENT" &&
        debate.participants.length < 2
    );
}

export function freeSide(debate: HomeDebate): DebateSide | null {
    if (!hasFreeSeat(debate)) return null;
    const sides = new Set(debate.participants.map((p) => p.side));
    return sides.has("FOR") ? "AGAINST" : "FOR";
}

/** Une seule place libre sous la liste : celle qui attend le plus longtemps. */
export function openSeat(feed: HomeDebate[]): HomeDebate | null {
    const seats = visibleDebates(feed).filter(hasFreeSeat);
    if (seats.length === 0) return null;
    return [...seats].sort(
        (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    )[0];
}

function byNewest(a: HomeDebate, b: HomeDebate): number {
    return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
}

function hasOnePerSide(debate: HomeDebate): boolean {
    const sides = new Set(debate.participants.map((p) => p.side));
    return sides.has("FOR") && sides.has("AGAINST");
}

/**
 * Ordre de sélection : sujet explicite visible conservé, puis un direct par
 * camp (le plus récent), sinon la première place libre de la liste (ordre
 * d'affichage de l'onglet « À rejoindre »), sinon un terminé.
 */
export function selectDebate(
    feed: HomeDebate[],
    preferredId: string | null,
): HomeDebate | null {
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
export function mergePages(pages: HomeDebate[][]): HomeDebate[] {
    const seen = new Set<string>();
    const merged: HomeDebate[] = [];
    for (const page of pages) {
        for (const debate of page) {
            if (seen.has(debate.id)) continue;
            seen.add(debate.id);
            merged.push(debate);
        }
    }
    return merged;
}
