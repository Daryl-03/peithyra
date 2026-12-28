import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

vi.mock("@kinde-oss/kinde-auth-nextjs/server", () => ({}));

const backend = vi.fn<typeof fetch>();

const id = "00000000-0000-4000-8000-0000000000ab";
const request = new Request(`http://localhost/api/agora/debates/${id}`);
const params = Promise.resolve({ id: id.toUpperCase() });
const debate = {
    id,
    proposition: "Un sujet",
    creatorId: "alice",
    description: "Contexte",
    status: "ONGOING" as const,
    participants: [],
    createdAt: "2026-01-01",
    format: { numberOfTurns: 3, turnTimeLimitSeconds: 60 },
};

beforeEach(() => {
    vi.stubGlobal("fetch", backend);
    vi.stubEnv("BACKEND_URL", "http://localhost:8080");
});

afterEach(() => {
    backend.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

test("identifiant invalide, aucun appel au backend", async () => {
    const result = await GET(request, {
        params: Promise.resolve({ id: "oops" }),
    });
    expect(result.status).toBe(400);
    expect(backend).not.toHaveBeenCalled();
});

test("une seule lecture publique avec annulation et sans stockage", async () => {
    backend.mockResolvedValueOnce(
        Response.json(debate, {
            headers: {
                "X-Server-Received-At": "1767225600123",
                "X-Server-Time": "1767225600234",
                "X-Request-ID": "req-1",
                "Set-Cookie": "internal=value",
            },
        }),
    );
    const result = await GET(request, { params });
    expect(backend).toHaveBeenCalledExactlyOnceWith(
        `http://localhost:8080/api/debates/${id}`,
        expect.objectContaining({ signal: request.signal }),
    );
    expect(result.headers.get("X-Server-Received-At")).toBe("1767225600123");
    expect(result.headers.get("X-Server-Time")).toBe("1767225600234");
    expect(result.headers.get("X-Request-ID")).toBe("req-1");
    expect(result.headers.has("Set-Cookie")).toBe(false);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual(debate);
});

test("ne remplace pas les horodatages absents par ceux de Next.js", async () => {
    backend.mockResolvedValueOnce(Response.json(debate));
    const result = await GET(request, { params });
    expect(result.headers.has("X-Server-Received-At")).toBe(false);
    expect(result.headers.has("X-Server-Time")).toBe(false);
    expect(await result.json()).toEqual(debate);
});

test("un débat annulé ne renvoie pas son contenu", async () => {
    backend.mockResolvedValueOnce(
        Response.json({ ...debate, status: "CANCELED" }),
    );
    const result = await GET(request, { params });
    expect(result.status).toBe(410);
    expect(await result.text()).toBe("");
});

test.each([
    [404, 404],
    [503, 502],
])("un échec backend %i ne divulgue pas son message", async (code, status) => {
    backend.mockResolvedValueOnce(
        Response.json(
            { code: "error", message: "private" },
            {
                status: code,
                headers: { "X-Request-ID": "req-2", "Set-Cookie": "secret" },
            },
        ),
    );
    const result = await GET(request, { params });
    expect(result.headers.get("X-Request-ID")).toBe("req-2");
    expect(result.headers.has("Set-Cookie")).toBe(false);
    expect(result.status).toBe(status);
    expect(await result.text()).toBe("");
});

test("un JSON de débat invalide conserve la référence dans le 502 sans exposer le contenu", async () => {
    backend.mockResolvedValueOnce(
        new Response('{"private":', {
            headers: {
                "X-Request-ID": "req-bad-debate",
                "Set-Cookie": "secret",
                "X-Server-Time": "1234",
            },
        }),
    );
    const result = await GET(request, { params });
    expect(result.status).toBe(502);
    expect(result.headers.get("X-Request-ID")).toBe("req-bad-debate");
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    expect(result.headers.has("Set-Cookie")).toBe(false);
    expect(result.headers.has("X-Server-Time")).toBe(false);
    expect(await result.text()).toBe("");
});
