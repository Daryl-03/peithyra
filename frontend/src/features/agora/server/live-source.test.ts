import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { DebateDetailsDTO } from "@/features/debates/api/debate-details-dto";
import type { DebateSummaryDTO } from "@/features/debates/api/debate-summary-dto";
import { loadAgoraView } from "./live-source";

const BACKEND = "http://localhost:8080";
const UUID_A = "00000000-0000-4000-8000-00000000000a";
const UUID_B = "00000000-0000-4000-8000-00000000000b";
const UUID_C = "00000000-0000-4000-8000-00000000000c";

const fetchMock = vi.fn<typeof fetch>();

function summary(
    id: string,
    overrides: Partial<DebateSummaryDTO> = {},
): DebateSummaryDTO {
    return {
        id,
        proposition: `Proposition ${id.slice(-1)}`,
        status: "ONGOING",
        createdAt: "2026-01-01T10:00:00.000Z",
        participantViewList: [
            { id: "u1", username: "alice", side: "FOR" },
            { id: "u2", username: "bob", side: "AGAINST" },
        ],
        ...overrides,
    };
}

function details(
    id: string,
    overrides: Partial<DebateDetailsDTO> = {},
): DebateDetailsDTO {
    return {
        id,
        proposition: `Proposition ${id.slice(-1)}`,
        description: "Description du débat.",
        status: "ONGOING",
        format: { numberOfTurns: 3, turnTimeLimitSeconds: 120 },
        createdAt: "2026-01-01T10:00:00.000Z",
        creatorId: "u1",
        participants: [
            { id: "u1", username: "alice", side: "FOR", isReady: true },
            { id: "u2", username: "bob", side: "AGAINST", isReady: true },
        ],
        ...overrides,
    };
}

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json",
            "X-Request-ID": "req-test",
        },
    });
}

function errorResponse(status: number): Response {
    return jsonResponse(
        { code: "BACKEND_ERROR", message: "Erreur du backend." },
        status,
    );
}

function page(
    content: DebateSummaryDTO[],
    overrides: Partial<{
        page: number;
        size: number;
        totalPages: number;
        totalElements: number;
    }> = {},
) {
    return {
        content,
        page: 0,
        size: 20,
        totalPages: 1,
        totalElements: content.length,
        ...overrides,
    };
}

/**
 * Route de test : les URL avec paramètre servent la liste paginée (indexée
 * par `page`), les autres servent le détail (identifiant en dernier segment).
 */
function route(
    listPages: Record<number, Response>,
    detail: Record<string, Response>,
) {
    return async (input: RequestInfo | URL): Promise<Response> => {
        const url = String(input);
        if (url.includes("?")) {
            const pageParam = new URL(url).searchParams.get("page") ?? "0";
            return listPages[Number(pageParam)] ?? errorResponse(500);
        }
        const id = url.split("/").pop() ?? "";
        return detail[id] ?? errorResponse(404);
    };
}

function requestedUrls(): string[] {
    return fetchMock.mock.calls.map(([input]) => String(input));
}

function listUrls(): string[] {
    return requestedUrls().filter((url) => url.includes("?"));
}

function detailUrls(): string[] {
    return requestedUrls().filter((url) => !url.includes("?"));
}

beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_URL", BACKEND);
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("loadAgoraView", () => {
    test("reads the list page by page without a status filter and enriches the selected debate", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page(
                            [
                                summary(UUID_A, {
                                    createdAt: "2026-01-02T10:00:00.000Z",
                                }),
                                summary(UUID_B),
                            ],
                            { totalElements: 2 },
                        ),
                    ),
                },
                {
                    [UUID_A]: jsonResponse(
                        details(UUID_A, {
                            createdAt: "2026-01-02T10:00:00.000Z",
                        }),
                    ),
                },
            ),
        );

        const view = await loadAgoraView();

        // Contrat de liste : page/size uniquement, jamais de filtre de statut.
        expect(fetchMock).toHaveBeenCalledWith(
            `${BACKEND}/api/debates?page=0&size=20`,
            { cache: "no-cache" },
        );
        expect(listUrls()).toEqual([`${BACKEND}/api/debates?page=0&size=20`]);
        expect(listUrls().every((url) => !url.includes("status"))).toBe(true);

        // Vue de base du mode réel : rien n'est simulé.
        expect(view.preview).toBe(false);
        expect(view.scenario).toBe("real");
        expect(Number.isNaN(Date.parse(view.nowIso))).toBe(false);
        expect(view.timeZone.length).toBeGreaterThan(0);
        expect(view.turnsById).toEqual({});
        expect(view.notice).toBeNull();

        // Sélection dérivée : le direct par camp le plus récent (A).
        expect(view.selectedId).toBe(UUID_A);

        // Le détail du sujet sélectionné enrichit la ligne ; les autres gardent
        // le résumé, sans `creatorId` que le DTO de résumé n'expose pas.
        expect(view.feed).toHaveLength(2);
        expect(view.feed[0]).toStrictEqual({
            id: UUID_A,
            proposition: "Proposition a",
            status: "ONGOING",
            createdAt: "2026-01-02T10:00:00.000Z",
            creatorId: "u1",
            participants: [
                { id: "u1", username: "alice", side: "FOR" },
                { id: "u2", username: "bob", side: "AGAINST" },
            ],
        });
        expect(view.feed[1].creatorId).toBeUndefined();

        // Scène provisoire : aucune indication inventée.
        expect(view.stage).toEqual({
            status: "ONGOING",
            description: "Description du débat.",
            format: { numberOfTurns: 3, turnTimeLimitSeconds: 120 },
            turns: null,
            deadlineIso: null,
            speakerId: null,
            typing: false,
            messages: [],
            reactionPalette: [],
        });

        // Une seule lecture de détail ; pas de place libre ; pagination du contrat.
        expect(detailUrls()).toEqual([`${BACKEND}/api/debates/${UUID_A}`]);
        expect(view.seat).toBeNull();
        expect(view.pagination).toEqual({ loaded: 2, total: 2 });
        expect(view.nextPageIndex).toBeNull();
        expect(view.error).toBeUndefined();
    });

    test("deduplicates a later page and selects the newest live debate", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], {
                            totalPages: 2,
                            totalElements: 2,
                        }),
                    ),
                    1: jsonResponse(
                        page(
                            [
                                summary(UUID_A, { proposition: "Doublon" }),
                                summary(UUID_B, {
                                    createdAt: "2026-01-02T10:00:00.000Z",
                                }),
                            ],
                            { page: 1, totalPages: 2, totalElements: 2 },
                        ),
                    ),
                },
                {
                    [UUID_B]: jsonResponse(
                        details(UUID_B, {
                            createdAt: "2026-01-02T10:00:00.000Z",
                        }),
                    ),
                },
            ),
        );

        const view = await loadAgoraView();

        expect(listUrls()).toHaveLength(2);
        // La première occurrence gagne : la ligne de A garde sa proposition.
        expect(view.feed.map((debate) => debate.id)).toEqual([UUID_A, UUID_B]);
        expect(view.feed[0].proposition).toBe("Proposition a");
        // Le direct le plus récent (B) est sélectionné et enrichi.
        expect(view.selectedId).toBe(UUID_B);
        expect(view.feed[1].creatorId).toBe("u1");
        expect(detailUrls()).toEqual([`${BACKEND}/api/debates/${UUID_B}`]);
        expect(view.pagination).toEqual({ loaded: 2, total: 2 });
        expect(view.nextPageIndex).toBeNull();
    });

    test("limits the initial search to three pages and offers the next one", async () => {
        const waitingSeat = summary(UUID_B, {
            status: "WAITING_FOR_OPPONENT",
            participantViewList: [{ id: "u1", username: "alice", side: "FOR" }],
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page(
                            [
                                summary(UUID_A, {
                                    createdAt: "2026-01-03T10:00:00.000Z",
                                }),
                            ],
                            { totalPages: 5, totalElements: 100 },
                        ),
                    ),
                    1: jsonResponse(
                        page([waitingSeat], {
                            page: 1,
                            totalPages: 5,
                            totalElements: 100,
                        }),
                    ),
                    2: jsonResponse(
                        page([summary(UUID_C, { status: "DONE" })], {
                            page: 2,
                            totalPages: 5,
                            totalElements: 100,
                        }),
                    ),
                },
                {
                    [UUID_A]: jsonResponse(
                        details(UUID_A, {
                            createdAt: "2026-01-03T10:00:00.000Z",
                        }),
                    ),
                },
            ),
        );

        const view = await loadAgoraView();

        expect(listUrls()).toEqual([
            `${BACKEND}/api/debates?page=0&size=20`,
            `${BACKEND}/api/debates?page=1&size=20`,
            `${BACKEND}/api/debates?page=2&size=20`,
        ]);
        expect(view.feed).toHaveLength(3);
        expect(view.selectedId).toBe(UUID_A);
        expect(view.pagination).toEqual({ loaded: 3, total: 100 });
        expect(view.nextPageIndex).toBe(3);
        // La place libre du débat en attente est signalée sous la liste.
        expect(view.seat?.id).toBe(UUID_B);
    });

    test("yields a clean error state when the first page fails", async () => {
        fetchMock.mockImplementation(route({ 0: errorResponse(500) }, {}));

        const view = await loadAgoraView();

        expect(view.error).toBe(true);
        expect(view.feed).toEqual([]);
        expect(view.selectedId).toBeNull();
        expect(view.stage).toBeNull();
        expect(view.seat).toBeNull();
        expect(view.pagination).toBeNull();
        expect(listUrls()).toHaveLength(1);
        expect(detailUrls()).toHaveLength(0);
    });

    test("keeps the loaded sample when an intermediate page fails", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], {
                            totalPages: 3,
                            totalElements: 3,
                        }),
                    ),
                    1: errorResponse(500),
                },
                { [UUID_A]: jsonResponse(details(UUID_A)) },
            ),
        );

        const view = await loadAgoraView();

        expect(view.error).toBeUndefined();
        expect(listUrls()).toHaveLength(2);
        expect(view.feed.map((debate) => debate.id)).toEqual([UUID_A]);
        expect(view.selectedId).toBe(UUID_A);
        expect(view.pagination).toEqual({ loaded: 1, total: 3 });
        expect(view.nextPageIndex).toBe(1);
    });

    test("keeps a requested debate present in the list", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page(
                            [
                                summary(UUID_A),
                                summary(UUID_B, {
                                    createdAt: "2026-01-02T10:00:00.000Z",
                                }),
                            ],
                            { totalElements: 2 },
                        ),
                    ),
                },
                {
                    [UUID_B]: jsonResponse(
                        details(UUID_B, {
                            createdAt: "2026-01-02T10:00:00.000Z",
                        }),
                    ),
                },
            ),
        );

        const view = await loadAgoraView(UUID_B);

        expect(view.selectedId).toBe(UUID_B);
        expect(detailUrls()).toEqual([`${BACKEND}/api/debates/${UUID_B}`]);
        expect(view.feed[1].creatorId).toBe("u1");
        expect(view.feed[0].creatorId).toBeUndefined();
        expect(view.stage?.status).toBe("ONGOING");
    });

    test("prepends a requested debate outside the list and selects it", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                { [UUID_B]: jsonResponse(details(UUID_B)) },
            ),
        );

        const view = await loadAgoraView(UUID_B);

        // Le détail hors liste n'est lu qu'une fois : la scène le réutilise.
        expect(detailUrls()).toEqual([`${BACKEND}/api/debates/${UUID_B}`]);
        expect(view.feed.map((debate) => debate.id)).toEqual([UUID_B, UUID_A]);
        expect(view.feed[0]).toStrictEqual({
            id: UUID_B,
            proposition: "Proposition b",
            status: "ONGOING",
            createdAt: "2026-01-01T10:00:00.000Z",
            creatorId: "u1",
            participants: [
                { id: "u1", username: "alice", side: "FOR" },
                { id: "u2", username: "bob", side: "AGAINST" },
            ],
        });
        expect(view.selectedId).toBe(UUID_B);
        expect(view.stage?.description).toBe("Description du débat.");
        expect(view.notice).toBeNull();
    });

    test("signals a 404 absence without redirecting", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                {
                    [UUID_B]: errorResponse(404),
                    [UUID_A]: jsonResponse(details(UUID_A)),
                },
            ),
        );

        const view = await loadAgoraView(UUID_B);

        expect(view.notice).toBe("Le débat demandé n'est plus disponible.");
        // Le sujet demandé n'est pas ajouté ; la sélection retombe sur la liste.
        expect(view.feed.map((debate) => debate.id)).toEqual([UUID_A]);
        expect(view.selectedId).toBe(UUID_A);
        expect(view.stage?.status).toBe("ONGOING");
    });

    test("signals a requested canceled debate", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                {
                    [UUID_B]: jsonResponse(
                        details(UUID_B, { status: "CANCELED" }),
                    ),
                    [UUID_A]: jsonResponse(details(UUID_A)),
                },
            ),
        );

        const view = await loadAgoraView(UUID_B);

        expect(view.notice).toBe(
            "Le débat demandé n'est pas ouvert à la consultation.",
        );
        expect(view.feed.map((debate) => debate.id)).toEqual([UUID_A]);
        expect(view.selectedId).toBe(UUID_A);
    });

    test("signals a detail-read failure for the requested debate", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                {
                    [UUID_B]: errorResponse(500),
                    [UUID_A]: jsonResponse(details(UUID_A)),
                },
            ),
        );

        const view = await loadAgoraView(UUID_B);

        expect(view.notice).toBe("Le débat demandé n'a pas pu être chargé.");
        expect(view.selectedId).toBe(UUID_A);
        // L'échec du détail demandé ne rend pas la liste inexploitable.
        expect(view.error).toBeUndefined();
    });

    test("ignores a non-UUID identifier", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                { [UUID_A]: jsonResponse(details(UUID_A)) },
            ),
        );

        const view = await loadAgoraView("pas-un-uuid");

        expect(requestedUrls().some((url) => url.includes("pas-un-uuid"))).toBe(
            false,
        );
        expect(detailUrls()).toEqual([`${BACKEND}/api/debates/${UUID_A}`]);
        expect(view.selectedId).toBe(UUID_A);
        expect(view.notice).toBeNull();
    });

    test("keeps the list usable when the selected debate detail fails", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([summary(UUID_A)], { totalElements: 1 }),
                    ),
                },
                { [UUID_A]: errorResponse(500) },
            ),
        );

        const view = await loadAgoraView();

        // La scène retombe sur son état générique ; la ligne garde le résumé.
        expect(view.stage).toBeNull();
        expect(view.feed).toHaveLength(1);
        expect(view.feed[0]).toStrictEqual({
            id: UUID_A,
            proposition: "Proposition a",
            status: "ONGOING",
            createdAt: "2026-01-01T10:00:00.000Z",
            participants: [
                { id: "u1", username: "alice", side: "FOR" },
                { id: "u2", username: "bob", side: "AGAINST" },
            ],
        });
        expect(view.error).toBeUndefined();
        expect(view.pagination).toEqual({ loaded: 1, total: 1 });
    });

    test("renders an empty collection without a detail call", async () => {
        fetchMock.mockImplementation(
            route(
                {
                    0: jsonResponse(
                        page([], { totalPages: 0, totalElements: 0 }),
                    ),
                },
                {},
            ),
        );

        const view = await loadAgoraView();

        expect(listUrls()).toHaveLength(1);
        expect(detailUrls()).toHaveLength(0);
        expect(view.feed).toEqual([]);
        expect(view.selectedId).toBeNull();
        expect(view.stage).toBeNull();
        expect(view.seat).toBeNull();
        expect(view.pagination).toBeNull();
        expect(view.nextPageIndex).toBeNull();
        expect(view.notice).toBeNull();
        expect(view.error).toBeUndefined();
    });

    test("yields an error state when the network read fails", async () => {
        fetchMock.mockRejectedValue(new Error("réseau indisponible"));

        const view = await loadAgoraView();

        expect(view.error).toBe(true);
        expect(view.feed).toEqual([]);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test("offers the single free seat below the list", async () => {
        const waiting = summary(UUID_A, {
            status: "WAITING_FOR_OPPONENT",
            participantViewList: [{ id: "u1", username: "alice", side: "FOR" }],
            createdAt: "2026-01-02T10:00:00.000Z",
        });
        fetchMock.mockImplementation(
            route(
                { 0: jsonResponse(page([waiting], { totalElements: 1 })) },
                {
                    [UUID_A]: jsonResponse(
                        details(UUID_A, {
                            status: "WAITING_FOR_OPPONENT",
                            participants: [
                                {
                                    id: "u1",
                                    username: "alice",
                                    side: "FOR",
                                    isReady: true,
                                },
                            ],
                            createdAt: "2026-01-02T10:00:00.000Z",
                        }),
                    ),
                },
            ),
        );

        const view = await loadAgoraView();

        expect(view.seat?.id).toBe(UUID_A);
        expect(view.seat?.participants).toEqual([
            { id: "u1", username: "alice", side: "FOR" },
        ]);
        expect(view.selectedId).toBe(UUID_A);
        expect(view.stage?.status).toBe("WAITING_FOR_OPPONENT");
    });
});
