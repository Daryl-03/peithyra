import { beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

const { authenticated, backendFetch, getPublicJson } = vi.hoisted(() => ({
    authenticated: vi.fn(),
    backendFetch: vi.fn(),
    getPublicJson: vi.fn(),
}));
vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({
    getKindeServerSession: () => ({ isAuthenticated: authenticated }),
}));
vi.mock("@/lib/apis/backend-fetch", () => ({ backendFetch, getPublicJson }));

const id = "00000000-0000-4000-8000-000000000001";
const params = Promise.resolve({ id });
const url = `http://localhost/api/agora/debates/${id}/messages`;
const page = { messages: [], nextCursor: null };
beforeEach(() => vi.resetAllMocks());

test("la lecture anonyme préserve la précision du curseur", async () => {
    const query = `beforeId=${id}&beforeCreatedAt=2026-01-01T00%3A00%3A00.123456Z`;
    const request = new Request(`${url}?${query}`);
    authenticated.mockResolvedValue(false);
    getPublicJson.mockResolvedValue(page);
    const response = await GET(request, { params });
    expect(getPublicJson).toHaveBeenCalledExactlyOnceWith(
        `/api/debates/${id}/messages?limit=30&${query}`,
        request.signal,
    );
    expect(await response.json()).toEqual(page);
    expect(backendFetch).not.toHaveBeenCalled();
});

test("le lecteur connecté reçoit ses réactions sans cache partagé", async () => {
    authenticated.mockResolvedValue(true);
    backendFetch.mockResolvedValue(Response.json(page));
    const request = new Request(url);
    const response = await GET(request, { params });
    expect(backendFetch).toHaveBeenCalledExactlyOnceWith(
        `/api/debates/${id}/messages?limit=30`,
        { signal: request.signal },
        { redirectOnAuthError: false },
    );
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(getPublicJson).not.toHaveBeenCalled();
});

test("un curseur incomplet est refusé avant tout appel distant", async () => {
    const response = await GET(new Request(`${url}?beforeId=${id}`), {
        params,
    });
    expect(response.status).toBe(400);
    expect(authenticated).not.toHaveBeenCalled();
});
