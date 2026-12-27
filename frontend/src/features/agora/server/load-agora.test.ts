import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDebatesPage } from "@/features/debates/api/api";
import type { DebateDetailsDTO } from "@/features/debates/api/debate-details-dto";
import type { DebateSummaryDTO } from "@/features/debates/api/debate-summary-dto";
import { loadAgora } from "./load-agora";

const api = "http://localhost:8080";
const list = `${api}/api/debates?page=0&size=60`;
const first = "00000000-0000-4000-8000-000000000001";
const second = "00000000-0000-4000-8000-000000000002";
const fetchMock = vi.fn<typeof fetch>();

function summary(id: string): DebateSummaryDTO {
    return {
        id,
        proposition: `Proposition ${id}`,
        status: "ONGOING",
        createdAt: "2026-01-01T10:00:00Z",
        participantViewList: [
            { id: "alice", username: "Alice", side: "FOR" },
            { id: "bob", username: "Bob", side: "AGAINST" },
        ],
    };
}

function details(id: string, status: DebateDetailsDTO["status"] = "ONGOING") {
    const { participantViewList, ...row } = summary(id);
    return Response.json({
        ...row,
        status,
        description: `Contexte de ${id}`,
        format: { numberOfTurns: 3, turnTimeLimitSeconds: 90 },
        creatorId: "alice",
        participants: participantViewList.map((p) => ({ ...p, isReady: true })),
    } satisfies DebateDetailsDTO);
}

function page(content: DebateSummaryDTO[], page = 0, total = content.length) {
    const size = page === 0 ? 60 : 20;
    return Response.json({
        content,
        page,
        size,
        totalPages: Math.ceil(total / size),
        totalElements: total,
    });
}

beforeEach(() => {
    vi.stubEnv("BACKEND_URL", api);
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
});

test("l’accueil ne lit que les résumés publics, avec le créateur lorsqu’il est présent", async () => {
    fetchMock.mockResolvedValueOnce(
        page([{ ...summary(first), creatorId: "alice" }]),
    );
    const { feed } = await getDebatesPage();
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(list, {
        cache: "no-cache",
    });
    expect(feed[0]).toMatchObject({
        creatorId: "alice",
        participants: summary(first).participantViewList,
    });
});

test("l’Agora déduplique la liste et enrichit uniquement le direct le plus récent", async () => {
    const recent = { ...summary(second), createdAt: "2026-01-02T10:00:00Z" };
    fetchMock
        .mockResolvedValueOnce(page([summary(first), summary(first), recent]))
        .mockResolvedValueOnce(details(second));
    const view = await loadAgora();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(`${api}/api/debates/${second}`, {
        cache: "no-cache",
    });
    expect(view.debates.map((d) => d.id)).toEqual([first, second]);
    expect(view.debates[0].creatorId).toBeUndefined();
    expect(view.debates[1].creatorId).toBe("alice");
    expect(view.debates[1].participants).toEqual(recent.participantViewList);
    expect(view.selectedDebate?.id).toBe(second);
    expect(view.selectedDebate).toMatchObject({
        description: `Contexte de ${second}`,
        format: { numberOfTurns: 3, turnTimeLimitSeconds: 90 },
    });
    expect(view.notice).toBeNull();
});

test("après les 60 premiers sujets, la page 3 reprend à 61 sans sauter de sujet", async () => {
    const rows = Array.from({ length: 60 }, (_, i) => summary(String(i + 1)));
    fetchMock
        .mockResolvedValueOnce(page(rows, 0, 61))
        .mockResolvedValueOnce(page([summary("61")], 3, 61));
    const initial = await getDebatesPage();
    expect(initial.feed).toHaveLength(60);
    expect(initial.nextPageIndex).toBe(3);
    const rest = await getDebatesPage(3);
    expect(fetchMock).toHaveBeenLastCalledWith(
        `${api}/api/debates?page=3&size=20`,
        { cache: "no-cache" },
    );
    expect(rest.feed[0].id).toBe("61");
    expect(rest.nextPageIndex).toBeNull();
});

test.each([
    true,
    false,
])("un lien direct déclenche les deux lectures en parallèle, sujet dans la liste = %s", async (listed) => {
    let finish!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
        finish = resolve;
    });
    fetchMock.mockImplementation(async (url) =>
        url === list ? pending : details(second),
    );
    const request = loadAgora(second);
    expect(fetchMock).toHaveBeenCalledWith(list, { cache: "no-cache" });
    expect(fetchMock).toHaveBeenCalledWith(`${api}/api/debates/${second}`, {
        cache: "no-cache",
    });
    finish(page(listed ? [summary(first), summary(second)] : [summary(first)]));
    const view = await request;
    expect(view.selectedDebate?.id).toBe(second);
    expect(view.debates.map((d) => d.id)).toEqual(
        listed ? [first, second] : [second, first],
    );
    expect(view.selectedDebate).toMatchObject({
        description: `Contexte de ${second}`,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
});

test.each([
    [404, "plus disponible"],
    [500, "pas pu être chargé"],
    [200, "pas ouvert à la consultation"],
] as const)("lien indisponible (%i) — sélection d’un autre sujet", async (status, notice) => {
    fetchMock.mockImplementation(async (url) => {
        if (url === list) return page([summary(first)]);
        if (String(url).endsWith(first)) return details(first);
        return status === 200
            ? details(second, "CANCELED")
            : new Response(null, { status });
    });
    const view = await loadAgora(second);
    expect(view.selectedDebate?.id).toBe(first);
    expect(view.requestedDebateId).toBe(second);
    expect(view.notice).toContain(notice);
    expect(view.debates.map((d) => d.id)).toEqual([first]);
    expect(view.selectedDebate).toMatchObject({
        description: `Contexte de ${first}`,
    });
});

test("un sujet retiré entre les deux lectures est écarté et le repli est borné", async () => {
    fetchMock
        .mockResolvedValueOnce(page([summary(first), summary(second)]))
        .mockResolvedValueOnce(new Response(null, { status: 404 }))
        .mockResolvedValueOnce(new Response(null, { status: 404 }));
    const view = await loadAgora();
    expect(view.debates).toEqual([]);
    expect(view.selectedDebate).toBeNull();
    expect(view.notice).toContain("plus disponible");
    expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("si le détail échoue temporairement, le résumé reste consultable", async () => {
    fetchMock
        .mockResolvedValueOnce(page([summary(first)]))
        .mockResolvedValueOnce(new Response(null, { status: 503 }));
    const view = await loadAgora();
    expect(view.selectedDebate?.id).toBe(first);
    expect(view.debates[0].participants).toHaveLength(2);
    expect(view.selectedDebate).not.toHaveProperty("description");
    expect(view.notice).toContain("détail");
});

test("un identifiant invalide ne provoque aucune lecture supplémentaire", async () => {
    fetchMock.mockResolvedValueOnce(page([]));
    const view = await loadAgora("invalide");
    expect(view.debates).toEqual([]);
    expect(view.selectedDebate).toBeNull();
    expect(view.nextPageIndex).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("les erreurs de liste restent distinctes d’une liste vide", async () => {
    fetchMock
        .mockResolvedValueOnce(new Response(null, { status: 500 }))
        .mockRejectedValueOnce(new TypeError("hors ligne"));
    await expect(loadAgora()).rejects.toMatchObject({
        status: 500,
    });
    await expect(loadAgora()).rejects.toMatchObject({
        status: 500,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("la fiche actualise une place qui vient d’être prise sans perdre le débat", async () => {
    const open = {
        ...summary(first),
        status: "WAITING_FOR_OPPONENT" as const,
        participantViewList: summary(first).participantViewList.slice(0, 1),
    };
    fetchMock
        .mockResolvedValueOnce(page([open]))
        .mockResolvedValueOnce(details(first, "WAITING_FOR_READY"));
    const view = await loadAgora();
    expect(view.selectedDebate?.id).toBe(first);
    expect(view.debates[0].status).toBe("WAITING_FOR_READY");
    expect(view.debates[0].participants).toEqual(
        summary(first).participantViewList,
    );
    expect(view.notice).toBeNull();
});

test("les tours de toutes les cartes sont disponibles sans charger chaque fiche", async () => {
    const done = {
        ...summary(first),
        status: "DONE" as const,
        numberOfTurns: 4,
        currentTurnNumber: null,
    };
    const live = { ...summary(second), numberOfTurns: 3, currentTurnNumber: 2 };
    fetchMock.mockResolvedValueOnce(page([done, live]));
    const { feed } = await getDebatesPage();
    expect(feed[0].rounds).toEqual({ total: 4 });
    expect(feed[1].rounds).toEqual({ total: 3, current: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
});
