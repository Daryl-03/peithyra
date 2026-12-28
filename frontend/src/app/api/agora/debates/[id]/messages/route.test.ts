import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

const { authenticated, token } = vi.hoisted(() => ({
    authenticated: vi.fn(),
    token: vi.fn(),
}));
vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({
    getKindeServerSession: () => ({
        isAuthenticated: authenticated,
        getAccessTokenRaw: token,
    }),
}));

const backend = vi.fn<typeof fetch>();
const id = "00000000-0000-4000-8000-000000000001";
const params = Promise.resolve({ id });
const url = `http://localhost/api/agora/debates/${id}/messages`;
const upstream = `http://localhost:8080/api/debates/${id}/messages?limit=30`;
const page = { messages: [], nextCursor: null };

beforeEach(() => {
    vi.stubGlobal("fetch", backend);
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
    token.mockResolvedValue("test-token");
});

afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

test("la lecture anonyme préserve la précision du curseur", async () => {
    const query = `beforeId=${id}&beforeCreatedAt=2026-01-01T00%3A00%3A00.123456Z`;
    const request = new Request(`${url}?${query}`);
    authenticated.mockResolvedValue(false);
    backend.mockResolvedValueOnce(
        Response.json(page, {
            headers: { "X-Request-ID": "req-1", "Set-Cookie": "secret" },
        }),
    );
    const response = await GET(request, { params });
    expect(backend).toHaveBeenCalledExactlyOnceWith(`${upstream}&${query}`, {
        cache: "no-cache",
        signal: request.signal,
    });
    expect(response.headers.get("X-Request-ID")).toBe("req-1");
    expect(response.headers.has("Set-Cookie")).toBe(false);
    expect(await response.json()).toEqual(page);
    expect(token).not.toHaveBeenCalled();
});

test("le lecteur connecté reçoit ses réactions sans cache partagé", async () => {
    authenticated.mockResolvedValue(true);
    backend.mockResolvedValueOnce(
        Response.json(page, { headers: { "X-Request-ID": "req-2" } }),
    );
    const request = new Request(url);
    const response = await GET(request, { params });
    expect(backend).toHaveBeenCalledExactlyOnceWith(upstream, {
        signal: request.signal,
        cache: "no-store",
        headers: expect.any(Headers),
    });
    const headers = backend.mock.calls[0][1]?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer test-token");
    expect(response.headers.get("X-Request-ID")).toBe("req-2");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual(page);
});

test("un curseur incomplet est refusé avant tout appel distant", async () => {
    const response = await GET(new Request(`${url}?beforeId=${id}`), {
        params,
    });
    expect(response.status).toBe(400);
    expect(authenticated).not.toHaveBeenCalled();
    expect(backend).not.toHaveBeenCalled();
});

test("le refus authentifié conserve uniquement la référence et le statut", async () => {
    authenticated.mockResolvedValue(true);
    backend.mockResolvedValueOnce(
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

test.each([
    false,
    true,
])("un historique JSON invalide conserve la référence du 502 (connecté : %s)", async (signedIn) => {
    authenticated.mockResolvedValue(signedIn);
    backend.mockResolvedValueOnce(
        new Response("private invalid JSON", {
            headers: {
                "X-Request-ID": "req-bad-history",
                "Set-Cookie": "secret",
            },
        }),
    );
    const result = await GET(new Request(url), { params });
    expect(result.status).toBe(502);
    expect(result.headers.get("X-Request-ID")).toBe("req-bad-history");
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(result.headers.has("Set-Cookie")).toBe(false);
    expect(await result.text()).toBe("");
});
