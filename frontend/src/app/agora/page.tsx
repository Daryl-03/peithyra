import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { Metadata } from "next";
import {
    AgoraError,
    AgoraExperience,
} from "@/features/agora/components/agora-experience";
import { readFeedWithSelection } from "@/features/debates/api/public-feed";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Agora | Peithyra" };

export default async function AgoraPage({
    searchParams,
}: {
    searchParams: Promise<{ debate?: string | string[] }>;
}) {
    const [{ debate }, authenticated] = await Promise.all([
        searchParams,
        getKindeServerSession().isAuthenticated(),
    ]);
    // La lecture est publique. Le rendu membre reste conditionné au profil.
    const [view] = await Promise.all([
        readFeedWithSelection(typeof debate === "string" ? debate : null).catch(
            () => null,
        ),
        authenticated ? requireOnboardedUser() : null,
    ]);
    return (
        <div className="ph flex min-h-dvh w-full flex-col">
            {view ? (
                <AgoraExperience authenticated={!!authenticated} view={view} />
            ) : (
                <AgoraError authenticated={!!authenticated} />
            )}
        </div>
    );
}
