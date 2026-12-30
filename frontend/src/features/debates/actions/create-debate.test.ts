import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { inLocale } from "@/test/intl";
import { DebateSide } from "../model/debate-side";
import { createDebate } from "./create-debate";
import { joinDebate } from "./join-debate";
import { leaveDebate } from "./leave-debate";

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
    test.each([
        "en",
        "fr",
    ] as const)("posts validated JSON and redirects to the created debate in %s", async (locale) => {
        const debate = { id: "debate-1", ...input };
        fetchMock.mockResolvedValue(Response.json(debate));

        await expect(
            inLocale(locale, () =>
                createDebate({
                    ...input,
                    proposition: `  ${input.proposition}  `,
                }),
            ),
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
            `/${locale}/debates/debate-1`,
        );
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    test.each([
        "en",
        "fr",
    ] as const)("keeps the %s prefix when onboarding is required", async (locale) => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: "ONBOARDING_REQUIRED" }, { status: 403 }),
        );
        await expect(
            inLocale(locale, () => createDebate(input)),
        ).rejects.toThrow("NEXT_REDIRECT");
        expect(redirect).toHaveBeenCalledExactlyOnceWith(
            `/${locale}/onboarding`,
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

    test("redirects to login on HTTP 401", async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: "UNAUTHORIZED" }, { status: 401 }),
        );
        await expect(createDebate(input)).rejects.toThrow("NEXT_REDIRECT");
        expect(redirect).toHaveBeenCalledExactlyOnceWith("/api/auth/login");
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

describe.each(["en", "fr"] as const)("debate actions in %s", (locale) => {
    const debateId = "00000000-0000-4000-8000-000000000001";
    const join = () => joinDebate({ debateId, side: DebateSide.Against });

    test("joining opens the live room", async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        await expect(inLocale(locale, join)).rejects.toThrow("NEXT_REDIRECT");
        expect(redirect).toHaveBeenCalledExactlyOnceWith(
            `/${locale}/debates/${debateId}/live`,
        );
    });

    test("leaving returns to the Agora", async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        await expect(
            inLocale(locale, () => leaveDebate({ debateId })),
        ).rejects.toThrow("NEXT_REDIRECT");
        expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/agora`);
    });

    test("an ongoing debate produces a localized message without redirecting", async () => {
        fetchMock.mockResolvedValueOnce(
            Response.json({ code: "DEBATE_ALREADY_ONGOING" }, { status: 409 }),
        );
        expect(await inLocale(locale, join)).toEqual({
            serverError:
                locale === "en"
                    ? "You’re already in a debate. Finish it before starting another."
                    : "Tu participes déjà à un débat. Termine-le avant d’en lancer un autre.",
        });
        expect(redirect).not.toHaveBeenCalled();
    });
});
