import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { backendFetch, getPublicJson } from "../apis/backend-fetch";
import { ApiError, DEFAULT_API_ERROR_MESSAGE } from "./api-error";

const { fetchMock } = vi.hoisted(() => ({
    fetchMock: vi.fn<typeof fetch>(),
}));

beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
    // Next.js redirects interrupt execution rather than returning a response.
    redirectMock.mockImplementation((path: string) => {
        throw new Error(`redirect:${path}`);
    });
});

afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

const { getAccessTokenRawMock } = vi.hoisted(() => ({
    getAccessTokenRawMock: vi.fn(),
}));

vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => {
    return {
        getKindeServerSession: vi.fn(() => ({
            getAccessTokenRaw: getAccessTokenRawMock,
        })),
    };
});

const { redirectMock } = vi.hoisted(() => ({
    redirectMock: vi.fn(),
}));

vi.mock("next/navigation", async (importOriginal) => {
    return {
        ...(await importOriginal<typeof import("next/navigation")>()),
        redirect: redirectMock,
    };
});

test("normal case", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    const response = await backendFetch(
        "/identity/me",
        { method: "GET" },
        { redirectOnAuthError: false },
    );

    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(
        `${process.env.BACKEND_URL}/identity/me`,
        {
            cache: "no-store",
            method: "GET",
            headers: expect.any(Headers),
        },
    );

    const options = fetchMock.mock.calls[0][1];

    expect(options?.headers).toBeInstanceOf(Headers);

    const headers = options?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer test-token");
});

test("should redirect on no token error", async () => {
    getAccessTokenRawMock.mockResolvedValue(null);

    await expect(
        backendFetch(
            "/identity/me",
            { method: "GET" },
            { redirectOnAuthError: true },
        ),
    ).rejects.toThrow("redirect:/api/auth/login");
    expect(redirectMock).toHaveBeenCalledExactlyOnceWith("/api/auth/login");
    expect(fetch).not.toHaveBeenCalled();
});

test("returns 401 without fetching when the token is absent and redirects are disabled", async () => {
    getAccessTokenRawMock.mockResolvedValue(null);
    const response = await backendFetch(
        "/identity/me",
        {},
        { redirectOnAuthError: false },
    );
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
});

test("redirects to login when the backend rejects the token", async () => {
    getAccessTokenRawMock.mockResolvedValue("expired-token");
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    await expect(backendFetch("/identity/me")).rejects.toThrow(
        "redirect:/api/auth/login",
    );
    expect(redirectMock).toHaveBeenCalledExactlyOnceWith("/api/auth/login");
    expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("redirects to onboarding when the backend explicitly requires it", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    fetchMock.mockResolvedValue(
        Response.json({ code: "ONBOARDING_REQUIRED" }, { status: 403 }),
    );
    await expect(backendFetch("/identity/me")).rejects.toThrow(
        "redirect:/fr/onboarding",
    );
    expect(redirectMock).toHaveBeenCalledExactlyOnceWith("/fr/onboarding");
});

test.each([
    [401, "UNAUTHORIZED"],
    [403, "ONBOARDING_REQUIRED"],
])("returns HTTP %i unchanged when redirects are disabled", async (status, code) => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    const backendResponse = Response.json({ code }, { status });
    fetchMock.mockResolvedValue(backendResponse);
    const response = await backendFetch(
        "/identity/me",
        {},
        { redirectOnAuthError: false },
    );
    expect(response).toBe(backendResponse);
    expect(await response.json()).toEqual({ code });
    expect(redirectMock).not.toHaveBeenCalled();
});

test("preserves an unrelated 403 and leaves its body readable", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    const body = { code: "FORBIDDEN" };
    const backendResponse = Response.json(body, { status: 403 });
    fetchMock.mockResolvedValue(backendResponse);
    const response = await backendFetch("/identity/me");
    expect(response).toBe(backendResponse);
    expect(await response.json()).toEqual(body);
    expect(redirectMock).not.toHaveBeenCalled();
});

test("preserves a non-JSON 403 instead of failing while reading the error", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    fetchMock.mockResolvedValue(new Response("Forbidden", { status: 403 }));
    const response = await backendFetch("/identity/me");
    expect(response.status).toBe(403);
    expect(await response.text()).toBe("Forbidden");
    expect(redirectMock).not.toHaveBeenCalled();
});

test("returns a backend failure without redirecting", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    const backendResponse = new Response("Unavailable", { status: 500 });
    fetchMock.mockResolvedValue(backendResponse);
    expect(await backendFetch("/identity/me")).toBe(backendResponse);
    expect(redirectMock).not.toHaveBeenCalled();
});

test("wraps network errors in an ApiError preserving the cause", async () => {
    const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
    getAccessTokenRawMock.mockResolvedValue("test-token");
    const error = new TypeError("Failed to fetch");
    fetchMock.mockRejectedValue(error);
    await expect(backendFetch("/identity/me")).rejects.toEqual(
        new ApiError("UNKNOWN_ERROR", DEFAULT_API_ERROR_MESSAGE, 500, {
            cause: error,
        }),
    );
    consoleError.mockRestore();
    expect(redirectMock).not.toHaveBeenCalled();
});

test("preserves request options and headers while using the session token", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    const body = new URLSearchParams({ username: "Camille" });
    const signal = new AbortController().signal;
    await backendFetch("/identity/register", {
        method: "POST",
        body,
        signal,
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: "Bearer old-token",
        },
    });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
        "http://localhost:8080/identity/register",
        {
            method: "POST",
            body,
            signal,
            cache: "no-store",
            headers: expect.any(Headers),
        },
    );
    const headers = fetchMock.mock.calls[0][1]?.headers as Headers;
    expect(headers.get("Content-Type")).toBe(
        "application/x-www-form-urlencoded",
    );
    expect(headers.get("Authorization")).toBe("Bearer test-token");
});

test("public GET requests neither read the session nor send an access token", async () => {
    fetchMock.mockResolvedValue(Response.json({ content: [] }));
    await expect(getPublicJson("/api/debates?page=0")).resolves.toEqual({
        content: [],
    });
    expect(getAccessTokenRawMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
        "http://localhost:8080/api/debates?page=0",
        { cache: "no-cache" },
    );
});

test("a failed public read keeps the HTTP error without a login redirect", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    await expect(getPublicJson("/api/debates")).rejects.toMatchObject({
        status: 401,
    });
    expect(redirectMock).not.toHaveBeenCalled();
});

test("one failure log correlates the request without URLs, bodies or credentials", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(
        Response.json(
            { code: "DEBATE_NOT_FOUND", message: "private body" },
            {
                status: 404,
                headers: { "X-Request-ID": "ref-1" },
            },
        ),
    );
    await expect(
        getPublicJson("/api/debates?beforeId=private"),
    ).rejects.toMatchObject({
        code: "DEBATE_NOT_FOUND",
        requestId: "ref-1",
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith("backend.http_failed", {
        method: "GET",
        path: "/api/debates",
        status: 404,
        requestId: "ref-1",
        code: "DEBATE_NOT_FOUND",
        durationMs: expect.any(Number),
    });
    expect(info).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
});

test("cancelled navigation is silent but timeouts are reported without the raw error", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const cancelled = AbortSignal.abort();
    fetchMock.mockRejectedValueOnce(cancelled.reason);
    await expect(getPublicJson("/api/debates", cancelled)).rejects.toBe(
        cancelled.reason,
    );
    expect(error).not.toHaveBeenCalled();
    const timeout = AbortSignal.abort(
        new DOMException("private", "TimeoutError"),
    );
    fetchMock.mockRejectedValueOnce(timeout.reason);
    await expect(getPublicJson("/api/debates", timeout)).rejects.toBeInstanceOf(
        ApiError,
    );
    expect(error).toHaveBeenCalledExactlyOnceWith("backend.fetch_failed", {
        method: "GET",
        path: "/api/debates",
        durationMs: expect.any(Number),
        type: "TimeoutError",
    });
});

test("the logger and the caller share one parsed error and leave the raw response readable", async () => {
    getAccessTokenRawMock.mockResolvedValue("test-token");
    const upstream = Response.json(
        { code: "PROFILE_CONFLICT", message: "private" },
        { status: 409, headers: { "X-Request-ID": "req-conflict" } },
    );
    fetchMock.mockResolvedValueOnce(upstream);
    const parse = vi.spyOn(Response.prototype, "json");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await backendFetch("/identity/register", {
        method: "POST",
    });
    const error = await ApiError.fromResponse(response);

    expect(parse).toHaveBeenCalledTimes(1);
    expect(error).toMatchObject({
        requestId: "req-conflict",
        code: "PROFILE_CONFLICT",
        status: 409,
        message: DEFAULT_API_ERROR_MESSAGE,
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith("backend.http_failed", {
        method: "POST",
        path: "/identity/register",
        status: 409,
        code: error.code,
        requestId: error.requestId,
        durationMs: expect.any(Number),
    });
    expect(response.bodyUsed).toBe(false);
});

test("malformed public JSON produces one sanitized failure log with the upstream ID", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(
        new Response("private invalid JSON", {
            headers: { "X-Request-ID": "req-decode" },
        }),
    );

    await expect(
        getPublicJson("/api/debates?beforeId=private"),
    ).rejects.toMatchObject({
        name: "ApiError",
        code: "INVALID_BACKEND_JSON",
        requestId: "req-decode",
        status: 502,
        message: DEFAULT_API_ERROR_MESSAGE,
    });
    expect(info).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith("backend.invalid_response", {
        method: "GET",
        path: "/api/debates",
        status: 200,
        requestId: "req-decode",
        durationMs: expect.any(Number),
        type: "SyntaxError",
    });
});

function interruptBody(status: number, reason: DOMException) {
    const controller = new AbortController();
    const response = new Response("partial", {
        status,
        headers: { "X-Request-ID": "req-abort" },
    });
    vi.spyOn(response, "json").mockImplementation(async () => {
        controller.abort(reason);
        // Fetch may reject a timed-out body with AbortError instead of the signal's reason.
        throw new DOMException("private body", "AbortError");
    });
    fetchMock.mockResolvedValueOnce(response);
    return controller.signal;
}

test.each([
    200, 500,
])("navigation cancellation while reading HTTP %i is silent", async (status) => {
    const reason = new DOMException("navigation", "AbortError");
    const signal = interruptBody(status, reason);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await expect(getPublicJson("/api/debates", signal)).rejects.toBe(reason);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
});

test.each([
    200, 500,
])("timeout while reading HTTP %i is logged once with the upstream ID", async (status) => {
    const signal = interruptBody(
        status,
        new DOMException("private", "TimeoutError"),
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await expect(getPublicJson("/api/debates", signal)).rejects.toMatchObject({
        name: "ApiError",
        requestId: "req-abort",
    });
    expect(info).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith("backend.invalid_response", {
        method: "GET",
        path: "/api/debates",
        status,
        durationMs: expect.any(Number),
        type: "TimeoutError",
        requestId: "req-abort",
    });
});

test("a failed body stream keeps the reference without reporting a JSON syntax error", async () => {
    const response = Response.json(
        {},
        { headers: { "X-Request-ID": "req-stream" } },
    );
    vi.spyOn(response, "json").mockRejectedValue(
        new TypeError("private stream details"),
    );
    fetchMock.mockResolvedValueOnce(response);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(getPublicJson("/api/debates")).rejects.toMatchObject({
        status: 502,
        requestId: "req-stream",
        code: "BACKEND_READ_FAILED",
        message: DEFAULT_API_ERROR_MESSAGE,
    });
    expect(error).toHaveBeenCalledExactlyOnceWith(
        "backend.invalid_response",
        expect.objectContaining({ type: "TypeError", requestId: "req-stream" }),
    );
});
