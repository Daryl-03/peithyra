import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ApiError, DEFAULT_API_ERROR_MESSAGE } from "@/lib/apis/api-error";
import { getDebateById, getLatestDebates } from "./api";
import type { DebateDetailsDTO } from "./debate-details-dto";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("getLatestDebates", () => {
    test("should extract the debate summary response correctly", async () => {
        fetchMock.mockResolvedValue(
            new Response(
                JSON.stringify({
                    content: [
                        {
                            id: "a1b2c3d4e5f6g7h8i9j0",
                            proposition: "Test Proposition",
                            status: "WAITING_FOR_OPPONENT",
                            createdAt: "2023-01-01T00:00:00Z",
                            participantViewList: [
                                {
                                    id: 1,
                                    username: "user1",
                                    side: "FOR",
                                },
                            ],
                        },
                    ],
                    page: 0,
                    size: 5,
                    totalElements: 0,
                    totalPages: 0,
                }),
                {
                    status: 200,
                    headers: {
                        "Content-Type": "application/json",
                    },
                },
            ),
        );

        const debates = await getLatestDebates(5);
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
            "http://localhost:8080/api/debates?size=5",
            { cache: "no-cache" },
        );
        expect(debates).toHaveLength(1);
        expect(debates[0]).toEqual({
            id: "a1b2c3d4e5f6g7h8i9j0",
            proposition: "Test Proposition",
            status: "WAITING_FOR_OPPONENT",
            createdAt: "2023-01-01T00:00:00Z",
            participants: [
                {
                    id: 1,
                    username: "user1",
                    side: "FOR",
                },
            ],
        });
    });

    test("should throw an error when the fetch fails", async () => {
        fetchMock.mockResolvedValue(
            new Response(null, {
                status: 500,
                statusText: "Internal Server Error",
            }),
        );

        await expect(getLatestDebates(5)).rejects.toEqual(
            new ApiError("UNKNOWN_ERROR", DEFAULT_API_ERROR_MESSAGE, 500),
        );
    });
});

describe("getDebateById", () => {
    const debateId = "a1b2c3d4e5f6g7h8i9j0";

    test("should request the debate by ID and return its details", async () => {
        const debate: DebateDetailsDTO = {
            id: debateId,
            proposition: "Test Proposition",
            description: "Test description",
            status: "WAITING_FOR_OPPONENT",
            format: {
                numberOfTurns: 3,
                turnTimeLimitSeconds: 120,
            },
            createdAt: "2026-11-09T12:00:00Z",
            creatorId: "user-1",
            participants: [
                {
                    id: "user-1",
                    username: "user1",
                    side: "FOR",
                    isReady: false,
                },
            ],
        };
        fetchMock.mockResolvedValue(Response.json(debate));

        await expect(getDebateById(debateId)).resolves.toEqual(debate);
        expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
            `http://localhost:8080/api/debates/${debateId}`,
            { cache: "no-cache" },
        );
    });

    test("should trigger Next.js notFound when the backend returns 404", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
        await expect(getDebateById(debateId)).rejects.toMatchObject({
            digest: "NEXT_HTTP_ERROR_FALLBACK;404",
        });
    });

    test("should reject with an ApiError when the backend returns 500", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
        await expect(getDebateById(debateId)).rejects.toEqual(
            new ApiError("UNKNOWN_ERROR", DEFAULT_API_ERROR_MESSAGE, 500),
        );
    });

    test("should wrap a backend request failure and preserve its cause", async () => {
        const error = new TypeError("Network request failed");
        fetchMock.mockRejectedValue(error);

        await expect(getDebateById(debateId)).rejects.toMatchObject({
            name: "ApiError",
            code: "UNKNOWN_ERROR",
            status: 500,
            cause: error,
        });
    });

    test("should reject when the response is not valid JSON", async () => {
        fetchMock.mockResolvedValue(
            new Response("invalid JSON", { status: 200 }),
        );

        await expect(getDebateById(debateId)).rejects.toBeInstanceOf(
            SyntaxError,
        );
    });
});
