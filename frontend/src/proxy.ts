import { withAuth } from "@kinde-oss/kinde-auth-nextjs/middleware";
import type { NextRequest } from "next/dist/server/web/spec-extension/request";

export default withAuth(async function proxy(_req: NextRequest) {}, {
    publicPaths: [
        "/",
        "/agora",
        "/auth/error",
        /^\/api\/agora\/debates\/[^/]+(?:\/messages)?$/,
    ],
    isReturnToCurrentPage: true,
});

export const config = {
    matcher: [
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    ],
};
