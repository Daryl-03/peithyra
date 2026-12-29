import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DebateSide } from "../model/debate-side";
import { createDebate } from "./create-debate";

const getAccessTokenRaw = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => {
    const actual = await importOriginal<typeof import("next/navigation")>();
    return { ...actual, redirect: vi.fn(actual.redirect) };
});
vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({
    getKindeServerSession: () => ({
        isAuthenticated: async () => true,
        getAccessTokenRaw,
    }),
}));

const fetchMock = vi.fn<typeof fetch>();
const input = {
    proposition: "Une proposition à débattre",
    description:
        "Une description suffisamment longue pour respecter le minimum requis.",
    side: DebateSide.For,
    numberOfTurns: 3,
    turnTimeLimitSeconds: 180,
};
const genericError =
    "Le service est momentanément indisponible. Veuillez réessayer.";

beforeEach(async () => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
    getAccessTokenRaw.mockResolvedValue("test-token");
    vi.spyOn(console, "info").mockImplementation(() => {});
    const actual =
        await vi.importActual<typeof import("next/navigation")>(
            "next/navigation",
        );
    vi.mocked(redirect).mockImplementation(actual.redirect);
    vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("createDebate", () => {
    test("posts validated JSON and redirects to the created debate", async () => {
        const debate = { id: "debate-1", ...input };
        fetchMock.mockResolvedValue(Response.json(debate));

        await expect(
            createDebate({
                ...input,
                proposition: `  ${input.proposition}  `,
            }),
        ).rejects.toThrow("NEXT_REDIRECT");

        expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
            "http://localhost:8080/api/debates",
            {
                method: "POST",
                cache: "no-store",
                headers: expect.any(Headers),
                body: JSON.stringify(input),
            },
        );
        const headers = fetchMock.mock.calls[0][1]?.headers as Headers;
        expect(headers.get("Content-Type")).toBe("application/json");
        expect(headers.get("Authorization")).toBe("Bearer test-token");
        expect(redirect).toHaveBeenCalledExactlyOnceWith(
            "/fr/debates/debate-1",
        );
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test("rejects invalid input before calling the backend", async () => {
        const result = await createDebate({ ...input, numberOfTurns: 0 });
        expect(
            result?.validationErrors?.numberOfTurns?._errors?.length,
        ).toBeGreaterThan(0);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test.each([
        400, 403, 404, 409, 500,
    ])("masks HTTP %i and does not revalidate", async (status) => {
        fetchMock.mockResolvedValue(
            new Response("Internal backend details", { status }),
        );
        expect(await createDebate(input)).toEqual({
            serverError: genericError,
        });
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test.each([
        [401, "UNAUTHORIZED", "/api/auth/login"],
        [403, "ONBOARDING_REQUIRED", "/fr/onboarding"],
    ] as const)("redirects on HTTP %i with %s", async (status, code, location) => {
        fetchMock.mockResolvedValueOnce(Response.json({ code }, { status }));
        await expect(createDebate(input)).rejects.toThrow("NEXT_REDIRECT");
        expect(redirect).toHaveBeenCalledExactlyOnceWith(location);
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test("masks network failures without revalidation", async () => {
        fetchMock.mockRejectedValue(new TypeError("Internal network details"));
        expect(await createDebate(input)).toEqual({
            serverError: genericError,
        });
        expect(console.error).toHaveBeenCalledExactlyOnceWith(
            "backend.fetch_failed",
            {
                method: "POST",
                path: "/api/debates",
                durationMs: expect.any(Number),
                type: "TypeError",
            },
        );
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test("unexpected session errors log only a type and location", async () => {
        getAccessTokenRaw.mockRejectedValueOnce(new TypeError("private"));
        expect(await createDebate(input)).toEqual({
            serverError: genericError,
        });
        expect(console.error).toHaveBeenCalledExactlyOnceWith("action.failed", {
            type: "TypeError",
            frame: expect.stringMatching(/create-debate\.test\.ts:\d+:\d+$/),
        });
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test("does not revalidate if the success response contains malformed JSON", async () => {
        fetchMock.mockResolvedValue(
            new Response("not JSON", {
                status: 200,
                headers: { "X-Request-ID": "req-create" },
            }),
        );
        expect(await createDebate(input)).toEqual({
            serverError: genericError,
        });
        expect(console.info).not.toHaveBeenCalled();
        expect(console.error).toHaveBeenCalledExactlyOnceWith(
            "backend.invalid_response",
            expect.objectContaining({
                type: "SyntaxError",
                requestId: "req-create",
            }),
        );
        expect(revalidatePath).not.toHaveBeenCalled();
    });
});
