import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { Header } from "@/components/layout/header";
import { getDebateById } from "@/features/debates/api/api";
import { CreateDebateButton } from "@/features/debates/components/creation/create-debate-button";
import { DebatesLink } from "@/features/debates/components/debates-link";
import { DebateReadyPanel } from "@/features/debates/components/participation/debate-ready-panel";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Salle d’attente | Peithyra" };

export default async function DebateRoomPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) notFound();
    const [profile, debate] = await Promise.all([
        requireOnboardedUser(),
        getDebateById(id.data).catch((error) => {
            unstable_rethrow(error);
            return null;
        }),
    ]);
    if (debate?.status === "WAITING_FOR_OPPONENT")
        redirect(`/debates/${id.data}`);
    if (debate?.status === "CANCELED") redirect("/agora");
    if (debate?.status === "ONGOING" || debate?.status === "DONE")
        redirect(`/agora?debate=${id.data}`);

    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            <Header
                authenticated
                menu={
                    <Link href={`/debates/${id.data}`}>
                        Voir la proposition
                    </Link>
                }
            >
                <CreateDebateButton authenticated />
            </Header>
            <main className="mx-auto flex w-full max-w-[874px] flex-col items-center pb-8 md:px-6 lg:items-start">
                <DebatesLink />
                {debate ? (
                    <DebateReadyPanel
                        key={debate.id}
                        debate={debate}
                        viewerId={profile.id}
                    />
                ) : (
                    <p
                        role="alert"
                        className="w-full py-10 text-center text-muted-foreground"
                    >
                        Impossible de charger le débat. Réessayez plus tard.
                    </p>
                )}
            </main>
        </div>
    );
}
