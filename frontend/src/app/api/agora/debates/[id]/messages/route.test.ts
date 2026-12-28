import { beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

const { authenticated, backendFetch, getPublicJsonWithHeaders } = vi.hoisted(
    () => ({
        authenticated: vi.fn(),
        backendFetch: vi.fn(),
        getPublicJsonWithHeaders: vi.fn(),
    }),
);
vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({
    getKindeServerSession: () => ({ isAuthenticated: authenticated }),
}));
vi.mock("@/lib/apis/backend-fetch", () => ({
    backendFetch,
    getPublicJsonWithHeaders,
}));

const id = "00000000-0000-4000-8000-000000000001";
const params = Promise.resolve({ id });
const url = `http://localhost/api/agora/debates/${id}/messages`;
const page = { messages: [], nextCursor: null };
beforeEach(() => vi.resetAllMocks());

test("la lecture anonyme préserve la précision du curseur", async () => {
    const query = `beforeId=${id}&beforeCreatedAt=2026-01-01T00%3A00%3A00.123456Z`;
    const request = new Request(`${url}?${query}`);
    authenticated.mockResolvedValue(false);
    getPublicJsonWithHeaders.mockResolvedValue({
        data: page,
        headers: new Headers({
            "X-Request-ID": "req-1",
            "Set-Cookie": "secret",
        }),
    });
    const response = await GET(request, { params });
    expect(getPublicJsonWithHeaders).toHaveBeenCalledExactlyOnceWith(
        `/api/debates/${id}/messages?limit=30&${query}`,
        request.signal,
    );
    expect(response.headers.get("X-Request-ID")).toBe("req-1");
    expect(response.headers.has("Set-Cookie")).toBe(false);
    expect(await response.json()).toEqual(page);
    expect(backendFetch).not.toHaveBeenCalled();
});

test("le lecteur connecté reçoit ses réactions sans cache partagé", async () => {
    authenticated.mockResolvedValue(true);
    backendFetch.mockResolvedValue(
        Response.json(page, { headers: { "X-Request-ID": "req-2" } }),
    );
    const request = new Request(url);
    const response = await GET(request, { params });
    expect(backendFetch).toHaveBeenCalledExactlyOnceWith(
        `/api/debates/${id}/messages?limit=30`,
        { signal: request.signal },
        { redirectOnAuthError: false },
    );
    expect(response.headers.get("X-Request-ID")).toBe("req-2");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(getPublicJsonWithHeaders).not.toHaveBeenCalled();
});

test("un curseur incomplet est refusé avant tout appel distant", async () => {
    const response = await GET(new Request(`${url}?beforeId=${id}`), {
        params,
    });
    expect(response.status).toBe(400);
    expect(authenticated).not.toHaveBeenCalled();
});

test("le refus authentifié conserve uniquement la référence et le statut", async () => {
    authenticated.mockResolvedValue(true);
    backendFetch.mockResolvedValue(
        Response.json(
            { message: "private" },
            {
                status: 403,
                headers: { "X-Request-ID": "req-3", "Set-Cookie": "secret" },
            },
        ),
    );
    const response = await GET(new Request(url), { params });
    expect(response.headers.get("X-Request-ID")).toBe("req-3");
    expect(response.headers.has("Set-Cookie")).toBe(false);
    expect(response.status).toBe(403);
    expect(await response.text()).toBe("");
});
