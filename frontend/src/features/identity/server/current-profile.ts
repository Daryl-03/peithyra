import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/apis/api-error";
import { getAuthenticatedJsonWithHeaders } from "@/lib/apis/backend-fetch";
import { logUnexpected } from "@/lib/apis/diagnostics";

const profileSchema = z.object({
    id: z.uuid(),
    username: z.string(),
});

type ProfileState =
    | { status: "ready"; profile: z.infer<typeof profileSchema> }
    | { status: "missing" | "unauthorized" | "error" };

export async function getCurrentProfile(): Promise<ProfileState> {
    try {
        // Onboarding must inspect a missing profile without redirecting to itself.
        const result = await getAuthenticatedJsonWithHeaders(
            "/identity/me",
            { cache: "no-store", signal: AbortSignal.timeout(10000) },
            { redirectOnAuthError: false },
        );

        if ("error" in result) {
            const { error } = result;
            if (error.status === 401) return { status: "unauthorized" };
            if (error.status === 403 && error.code === "ONBOARDING_REQUIRED")
                return { status: "missing" };
            return { status: "error" };
        }

        const profile = profileSchema.parse(result.data);

        return { status: "ready", profile };
    } catch (error) {
        if (!(error instanceof ApiError))
            logUnexpected("profile.read_failed", error);
        return { status: "error" };
    }
}

export async function requireOnboardedUser() {
    await connection();

    const result = await getCurrentProfile();

    if (result.status === "unauthorized") redirect("/api/auth/login");
    // The Kinde completion endpoint has no locale prefix. Resolve the saved
    // locale on the next page request just like the redirect to /agora.
    if (result.status === "missing") redirect("/onboarding");
    if (result.status === "ready") return result.profile;

    throw new Error("Unable to load the current profile");
}
