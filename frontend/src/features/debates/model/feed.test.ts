import { describe, expect, test } from "vitest";
import type {
    DebateSummary,
    ParticipantSummary,
} from "@/features/debates/model/debate-summary";
import { debateIdSchema } from "./debate-id";
import {
    filterByTab,
    freeSide,
    hasFreeSeat,
    mergeDebates,
    openSeat,
    searchDebates,
    selectDebate,
    tabForDebate,
    visibleDebates,
} from "./feed";

const BOTH_SIDES: ParticipantSummary[] = [
    { id: "u1", username: "alice", side: "FOR" },
    { id: "u2", username: "bob", side: "AGAINST" },
];

let sequence = 0;

function makeDebate(overrides: Partial<DebateSummary> = {}): DebateSummary {
    sequence += 1;
    return {
        id:
            overrides.id ??
            `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
        proposition: overrides.proposition ?? `Proposition ${sequence}`,
        status: overrides.status ?? "ONGOING",
        createdAt: overrides.createdAt ?? "2026-01-01T10:00:00.000Z",
        participants: overrides.participants ?? BOTH_SIDES,
    };
}

describe("debateIdSchema", () => {
    test("canonicalizes UUIDs from links", () => {
        expect(
            debateIdSchema.parse("00000000-0000-4000-8000-00000000000A"),
        ).toBe("00000000-0000-4000-8000-00000000000a");
    });
    test.each([
        "",
        "pas-un-uuid",
        "0000000000004000800000000000000a",
        "0000000g-0000-4000-8000-00000000000a",
        "00000000-0000-4000-1000-000000000001",
    ])("rejects invalid UUID %s", (id) => {
        expect(debateIdSchema.safeParse(id).success).toBe(false);
    });
});

describe("visibleDebates", () => {
    test("drops canceled debates", () => {
        const kept = makeDebate({ status: "ONGOING" });
        const canceled = makeDebate({ status: "CANCELED" });
        const waiting = makeDebate({ status: "WAITING_FOR_OPPONENT" });
        expect(visibleDebates([kept, canceled, waiting])).toEqual([
            kept,
            waiting,
        ]);
    });
});

describe("filterByTab", () => {
    test("groups debates by tab and hides canceled ones", () => {
        const live = makeDebate({ status: "ONGOING" });
        const join = makeDebate({ status: "WAITING_FOR_OPPONENT" });
        const done = makeDebate({ status: "DONE" });
        const canceled = makeDebate({ status: "CANCELED" });
        const ready = makeDebate({ status: "WAITING_FOR_READY" });
        const feed = [ready, join, done, live, canceled];
        expect(filterByTab(feed, "live")).toEqual([live, ready]);
        expect(tabForDebate(ready)).toBe("live");
        expect(hasFreeSeat(ready)).toBe(false);
        expect(filterByTab(feed, "join")).toEqual([join]);
        expect(filterByTab(feed, "done")).toEqual([done]);
    });
});

describe("searchDebates", () => {
    function matchesSearch(debate: DebateSummary, query: string) {
        return searchDebates([debate], query).length === 1;
    }
    test("trims and strips accents from both user names and input", () => {
        const debate = makeDebate({
            participants: [{ ...BOTH_SIDES[0], username: "Maël" }],
        });
        expect(searchDebates([makeDebate(), debate], "  MAEL ")).toEqual([
            debate,
        ]);
    });

    test("keeps every debate for an empty query", () => {
        expect(matchesSearch(makeDebate(), "")).toBe(true);
        expect(matchesSearch(makeDebate(), "   ")).toBe(true);
    });

    test("ignores case and accents on the proposition", () => {
        const debate = makeDebate({ proposition: "École obligatoire ?" });
        expect(matchesSearch(debate, "ecole")).toBe(true);
        expect(matchesSearch(debate, "ÉCOLE")).toBe(true);
        expect(matchesSearch(debate, "obligatoire")).toBe(true);
        expect(matchesSearch(debate, "lycée")).toBe(false);
    });

    test("also matches participant usernames", () => {
        const debate = makeDebate();
        expect(matchesSearch(debate, "bob")).toBe(true);
        expect(matchesSearch(debate, "alice")).toBe(true);
        expect(matchesSearch(debate, "charlie")).toBe(false);
    });
});

describe("hasFreeSeat / freeSide", () => {
    test("free seat when a single participant waits for an opponent", () => {
        const debate = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [{ id: "u1", username: "alice", side: "FOR" }],
        });
        expect(hasFreeSeat(debate)).toBe(true);
        expect(freeSide(debate)).toBe("AGAINST");
    });

    test("no seat when both sides are full", () => {
        const debate = makeDebate({ status: "WAITING_FOR_OPPONENT" });
        expect(hasFreeSeat(debate)).toBe(false);
        expect(freeSide(debate)).toBeNull();
    });

    test("a live or finished debate offers no seat", () => {
        const live = makeDebate({ status: "ONGOING" });
        const done = makeDebate({ status: "DONE", participants: [] });
        expect(hasFreeSeat(live)).toBe(false);
        expect(hasFreeSeat(done)).toBe(false);
        expect(freeSide(done)).toBeNull();
    });
});

describe("openSeat", () => {
    test("a missing opponent requires exactly one participant", () => {
        const empty = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [],
        });
        expect(hasFreeSeat(empty)).toBe(false);
        expect(openSeat([empty])).toBeNull();
    });
    test("picks the seat waiting the longest", () => {
        const recent = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        const oldest = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
            createdAt: "2026-01-01T10:00:00.000Z",
        });
        expect(openSeat([recent, oldest])?.id).toBe(oldest.id);
    });

    test("on a date tie, the smallest id", () => {
        const a = makeDebate({
            id: "00000000-0000-4000-8000-00000000000a",
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
        });
        const b = makeDebate({
            id: "00000000-0000-4000-8000-00000000000b",
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
        });
        expect(openSeat([b, a])?.id).toBe(a.id);
    });

    test("ignores a canceled debate even with a free seat", () => {
        const canceled = makeDebate({
            status: "CANCELED",
            participants: [],
        });
        expect(openSeat([canceled])).toBeNull();
    });

    test("null when no free seat", () => {
        expect(openSeat([makeDebate()])).toBeNull();
        expect(openSeat([])).toBeNull();
    });
});

describe("selectDebate", () => {
    test("prioritizes live debates, then preparing pairs, and respects direct links", () => {
        const ready = makeDebate({
            status: "WAITING_FOR_READY",
            createdAt: "2026-03-01T10:00:00Z",
        });
        const live = makeDebate();
        const open = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
        });
        expect(selectDebate([ready, live], null)).toBe(live);
        expect(selectDebate([ready, live], ready.id)).toBe(ready);
        expect(selectDebate([open, ready], null)).toBe(ready);
        expect(selectDebate([ready], null)).toBe(ready);
    });

    test("keeps an explicit visible subject", () => {
        const older = makeDebate({
            status: "ONGOING",
            createdAt: "2026-01-01T10:00:00.000Z",
        });
        const newer = makeDebate({
            status: "ONGOING",
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        expect(selectDebate([newer, older], older.id)?.id).toBe(older.id);
    });

    test("ignores an unknown or non-UUID explicit id", () => {
        const live = makeDebate({ status: "ONGOING" });
        expect(
            selectDebate([live], "00000000-0000-4000-8000-0000000000ff")?.id,
        ).toBe(live.id);
        expect(selectDebate([live], "pas-un-uuid")?.id).toBe(live.id);
    });

    test("ignores an explicitly requested canceled debate", () => {
        const canceled = makeDebate({ status: "CANCELED" });
        const live = makeDebate({ status: "ONGOING" });
        expect(selectDebate([canceled, live], canceled.id)?.id).toBe(live.id);
    });

    test("otherwise the newest live debate with both sides", () => {
        const older = makeDebate({
            status: "ONGOING",
            createdAt: "2026-01-01T10:00:00.000Z",
        });
        const newer = makeDebate({
            status: "ONGOING",
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        expect(selectDebate([older, newer], null)?.id).toBe(newer.id);
    });

    test("on a date tie, the live debate with the larger id", () => {
        const a = makeDebate({
            id: "00000000-0000-4000-8000-00000000000a",
            status: "ONGOING",
        });
        const b = makeDebate({
            id: "00000000-0000-4000-8000-00000000000b",
            status: "ONGOING",
        });
        expect(selectDebate([a, b], null)?.id).toBe(b.id);
    });

    test("a live debate without both sides is skipped", () => {
        const solo = makeDebate({
            status: "ONGOING",
            participants: [{ id: "u1", username: "alice", side: "FOR" }],
        });
        const seat = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
        });
        expect(selectDebate([solo, seat], null)?.id).toBe(seat.id);
    });

    test("without a live debate, the first free seat in list order", () => {
        const first = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        const second = makeDebate({
            status: "WAITING_FOR_OPPONENT",
            participants: [BOTH_SIDES[0]],
            createdAt: "2026-01-01T10:00:00.000Z",
        });
        expect(selectDebate([first, second], null)?.id).toBe(first.id);
    });

    test("without a free seat, the newest finished debate", () => {
        const older = makeDebate({
            status: "DONE",
            createdAt: "2026-01-01T10:00:00.000Z",
        });
        const newer = makeDebate({
            status: "DONE",
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        expect(selectDebate([older, newer], null)?.id).toBe(newer.id);
    });

    test("null when nothing is consultable", () => {
        expect(selectDebate([], null)).toBeNull();
        expect(
            selectDebate([makeDebate({ status: "CANCELED" })], null),
        ).toBeNull();
    });
});

describe("mergeDebates", () => {
    test("a new status replaces an older row in place, including a direct link beyond page one", () => {
        const a = makeDebate({ status: "WAITING_FOR_READY" });
        const b = makeDebate();
        const c = makeDebate();
        const updated = { ...a, status: "ONGOING" as const };
        expect(mergeDebates([a, b], [c, updated])).toEqual([updated, b, c]);
        expect(a.status).toBe("WAITING_FOR_READY");
    });

    test("preserves order and handles duplicates in a single page", () => {
        const a = makeDebate();
        const b = makeDebate();
        expect(mergeDebates([], [a, a, b])).toEqual([a, b]);
        expect(mergeDebates([a], [])).toEqual([a]);
    });
});
