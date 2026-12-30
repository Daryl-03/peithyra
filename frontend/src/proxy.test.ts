// @vitest-environment node
import { NextRequest } from "next/server";
import { afterAll, beforeAll, expect, test, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => new Map() }));
const origin = "http://localhost:3000";
const id = "00000000-0000-4000-8000-0000000000ab";
beforeAll(() => vi.stubEnv("KINDE_SITE_URL", origin));
afterAll(() => vi.unstubAllEnvs());

async function visit(path: string, headers: Record<string, string> = {}) {
    const { default: proxy } = await import("./proxy");
    return proxy(new NextRequest(origin + path, { headers }));
}

test.each([
    "en",
    "fr",
])("public pages in %s keep the URL language", async (locale) => {
    for (const path of [
        "",
        "/agora",
        "/contact",
        "/auth/error",
        `/debates/${id}`,
    ]) {
        const response = await visit(`/${locale}${path}`, {
            cookie: "NEXT_LOCALE=fr",
            "accept-language": "en-US",
        });
        expect(response.headers.has("location")).toBe(false);
        expect(
            response.headers.get("x-middleware-request-x-next-intl-locale"),
        ).toBe(locale);
    }
});
test.each([
    "en",
    "fr",
])("protected routes in %s still require authentication", async (locale) => {
    for (const path of ["/debates/new", `/debates/${id}/live`, "/onboarding"]) {
        const response = await visit(`/${locale}${path}`);
        expect(response.status).toBe(307);
        expect(new URL(response.headers.get("location") ?? "").pathname).toBe(
            "/api/auth/login",
        );
    }
});
test.each([
    ["/", "de", "", "/en"],
    ["/contact", "fr-CA, en;q=0.8", "", "/fr/contact"],
    [`/agora?debate=${id}`, "en-US", "fr", `/fr/agora?debate=${id}`],
    [`/?debate=${id}`, "fr", "en", `/en?debate=${id}`],
    [`/debates/${id}`, "fr", "es", `/fr/debates/${id}`],
])("legacy URL %s keeps its destination", async (path, language, cookie, expected) => {
    const response = await visit(path, {
        "accept-language": language,
        cookie: `NEXT_LOCALE=${cookie}`,
    });
    expect(response.headers.get("location")).toBe(origin + expected);
});
test.each([
    "/api/auth/login",
    "/api/auth/kinde_callback",
    `/api/agora/debates/${id}`,
    `/api/agora/debates/${id}/messages?limit=30`,
])("never prefixes %s", async (path) => {
    const response = await visit(path);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.has("location")).toBe(false);
});
