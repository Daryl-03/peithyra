import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { Metadata } from "next";
import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { getDebateById } from "@/features/debates/api/api";
import { DebateProposal } from "@/features/debates/components/participation/debate-proposal";
import { DebateRoom } from "@/features/debates/components/participation/debate-room";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { getCurrentProfile } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Proposition | Peithyra" };

export default async function DebatePage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) notFound();

    const authenticated = await getKindeServerSession().isAuthenticated();
    const [state, debate] = await Promise.all([
        authenticated ? getCurrentProfile() : null,
        getDebateById(id.data).catch((error) => {
            unstable_rethrow(error);
            return null;
        }),
    ]);
    if (debate?.status === "CANCELED") redirect("/agora");
    const profile = state?.status === "ready" ? state.profile : null;

    return (
        <DebateRoom
            authenticated={!!authenticated}
            username={profile?.username}
        >
            {debate && state?.status !== "error" ? (
                <DebateProposal debate={debate} viewerId={profile?.id} />
            ) : (
                <p
                    role="alert"
                    className="w-full py-10 text-center text-muted-foreground"
                >
                    Impossible de charger le débat. Réessayez plus tard.
                </p>
            )}
        </DebateRoom>
    );
}
