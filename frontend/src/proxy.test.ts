// @vitest-environment node
import { NextRequest } from "next/server";
import { afterAll, beforeAll, expect, test, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => new Map() }));

const origin = "http://localhost:3000";
const proposal = "/debates/00000000-0000-4000-8000-0000000000ab";

beforeAll(() => {
    vi.stubEnv("KINDE_SITE_URL", origin);
});
afterAll(() => vi.unstubAllEnvs());

async function visit(path: string) {
    const { default: proxy } = await import("./proxy");
    if (typeof proxy !== "function") throw new Error("Missing proxy");
    return proxy(new NextRequest(origin + path));
}

test("un visiteur peut ouvrir la fiche depuis l’Agora sans se connecter", async () => {
    const response = await visit(proposal);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.has("location")).toBe(false);
});

test.each([
    "/debates/new",
    `${proposal}/live`,
])("la route %s reste réservée aux utilisateurs connectés", async (path) => {
    const response = await visit(path);
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe(
        "/api/auth/login",
    );
});
