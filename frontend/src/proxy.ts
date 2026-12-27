import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";
import type { NextRequest } from "next/dist/server/web/spec-extension/request";

export default withAuth(async function proxy(_req: NextRequest) {}, {
    publicPaths: [
        "/",
        "/agora",
        "/contact",
        "/auth/error",
        // Only the proposal is public. The page validates the UUID with Zod.
        /^\/debates\/[0-9a-f-]{36}$/i,
        /^\/api\/agora\/debates\/[^/]+(?:\/messages)?$/,
    ],
    isReturnToCurrentPage: true,
});

export const config = {
    matcher: [
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    ],
};
