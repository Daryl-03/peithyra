import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { HomeExperience } from "@/features/home/components/home-experience";
import { loadHomeView } from "@/features/home/server/live-source";

export default async function Home({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = await searchParams;
    const ui = typeof params.ui === "string" ? params.ui : undefined;
    const debateParam =
        typeof params.debate === "string" ? params.debate : undefined;

    // Démonstration isolée : développement local explicitement activé et
    // paramètre présent. Les exemples sont lus côté serveur uniquement et
    // aucun identifiant fictif n'est envoyé au service réel.
    if (
        process.env.NODE_ENV === "development" &&
        process.env.PEITHYRA_UI_PREVIEW === "1" &&
        ui
    ) {
        const { loadDemoView } = await import(
            "@/features/home/server/demo-source"
        );
        return <HomeExperience view={loadDemoView(ui, debateParam ?? null)} />;
    }

    await connection();

    const { isAuthenticated } = getKindeServerSession();

    // Règle d'accès de `/` : pour un membre, l'accueil est Agora.
    if (await isAuthenticated()) {
        redirect("/agora");
    }

    // Accueil visiteur : même expérience qu'Agora, données réelles, aucune
    // redirection. La lecture du détail reste publique au contrat.
    const view = await loadHomeView(debateParam ?? null);
    return <HomeExperience view={view} />;
}
