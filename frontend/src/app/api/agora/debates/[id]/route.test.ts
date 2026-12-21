import { beforeEach, expect, test, vi } from "vitest";
import { fetchDebate } from "@/features/debates/api/api";
import { ApiError } from "@/lib/apis/api-error";
import { GET } from "./route";

vi.mock("@/features/debates/api/api", () => ({ fetchDebate: vi.fn() }));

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
    vi.mocked(fetchDebate).mockReset();
});

test("identifiant invalide, aucun appel au backend", async () => {
    const result = await GET(request, {
        params: Promise.resolve({ id: "oops" }),
    });
    expect(result.status).toBe(400);
    expect(fetchDebate).not.toHaveBeenCalled();
});

test("une seule lecture publique avec annulation et sans stockage", async () => {
    vi.mocked(fetchDebate).mockResolvedValueOnce(debate);
    const result = await GET(request, { params });
    expect(fetchDebate).toHaveBeenCalledExactlyOnceWith(id, request.signal);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual(debate);
});

test("un débat annulé ne renvoie pas son contenu", async () => {
    vi.mocked(fetchDebate).mockResolvedValueOnce({
        ...debate,
        status: "CANCELED",
    });
    const result = await GET(request, { params });
    expect(result.status).toBe(410);
    expect(await result.text()).toBe("");
});

test.each([
    [404, 404],
    [503, 502],
])("un échec backend %i ne divulgue pas son message", async (code, status) => {
    vi.mocked(fetchDebate).mockRejectedValueOnce(
        new ApiError("error", "private", code),
    );
    const result = await GET(request, { params });
    expect(result.status).toBe(status);
    expect(await result.text()).toBe("");
});
