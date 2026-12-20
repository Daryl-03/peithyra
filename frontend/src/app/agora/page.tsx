import type { Metadata } from "next";

import { HomeExperience } from "@/features/home/components/home-experience";
import { loadHomeView } from "@/features/home/server/live-source";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Agora | Peithyra" };

export default async function AgoraPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    // Règle d'accès de `/agora` : membre onboardé (sinon redirection gérée
    // par `requireOnboardedUser`).
    await requireOnboardedUser();

    const params = await searchParams;
    const debateParam =
        typeof params.debate === "string" ? params.debate : undefined;

    // Accueil partagé avec `/`, en données réelles. La création reste via
    // `NewDebateDialog`, présent dans l'en-tête membre de l'accueil ; la
    // liste et la fiche du débat restent accessibles depuis la scène.
    const view = await loadHomeView(debateParam ?? null);
    return <HomeExperience view={view} />;
}
