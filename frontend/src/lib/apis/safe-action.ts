import "server-only";

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createSafeActionClient } from "next-safe-action";
import { ApiError } from "./api-error";
import { logUnexpected } from "./diagnostics";

// Only messages explicitly intended for the user may cross the server boundary.
export class ActionError extends Error {}

export const actionClient = createSafeActionClient({
    async handleServerError(error) {
        const t = await getTranslations();
        if (error instanceof ActionError) return error.message;
        if (!(error instanceof ApiError)) {
            logUnexpected("action.failed", error);
            return t("errors.service");
        }
        if (error.status < 500) {
            switch (error.code) {
                case "DEBATE_ALREADY_ONGOING":
                    return t("errors.ongoing");
                case "PROFILE_CONFLICT":
                    return t("errors.profileConflict");
            }
        }
        return t("errors.service");
    },
});

export const authedClient = actionClient.use(async ({ next }) => {
    const { isAuthenticated } = getKindeServerSession();

    if (!(await isAuthenticated())) {
        redirect("/api/auth/login");
    }

    return next();
});
