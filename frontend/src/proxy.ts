import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";
import type { NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

const localize = createMiddleware(routing);
const authenticate = withAuth({
    publicPaths: [
        // Kinde treats a string as a prefix. Anchor the public routes so
        // making /en public never makes /en/debates/new public too.
        ...routing.locales.map(
            (locale) =>
                new RegExp(
                    `^/${locale}(?:/agora|/contact|/auth/error|/debates/[0-9a-fA-F-]{36})?$`,
                ),
        ),
        /^\/api\/agora\/debates\/[^/]+(?:\/messages)?$/,
    ],
    isReturnToCurrentPage: true,
});

export default async function proxy(request: NextRequest) {
    const [, first] = request.nextUrl.pathname.split("/");
    const api = first === "api";
    // Legacy links first redirect to a localized URL, including its query.
    if (!api && !hasLocale(routing.locales, first)) return localize(request);
    if (typeof authenticate !== "function")
        throw new Error("Invalid Kinde middleware");
    const auth = await authenticate(request);
    if (api || !auth.headers.has("x-middleware-next")) return auth;
    const response = localize(request);
    // Keep cookies refreshed by Kinde on public and protected pages.
    for (const cookie of auth.cookies.getAll()) response.cookies.set(cookie);
    return response;
}
export const config = {
    matcher: [
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    ],
};
