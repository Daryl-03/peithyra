import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { Metadata } from "next";
import { AgoraExperience } from "@/features/agora/components/agora-experience";
import { AgoraHeader } from "@/features/agora/components/agora-header";
import { parseCreationMode } from "@/features/agora/model/creation";
import { loadAgoraView } from "@/features/agora/server/live-source";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Agora | Peithyra" };

async function readView(ui: unknown, debate: unknown) {
    const preferredId = typeof debate === "string" ? debate : null;
    if (
        process.env.NODE_ENV === "development" &&
        process.env.PEITHYRA_UI_PREVIEW === "1" &&
        typeof ui === "string" &&
        ui
    ) {
        const { loadDemoView } = await import(
            "@/features/agora/server/demo-source"
        );
        return loadDemoView(ui, preferredId);
    }
    return loadAgoraView(preferredId);
}

export default async function AgoraPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const [params, authenticated] = await Promise.all([
        searchParams,
        getKindeServerSession().isAuthenticated(),
    ]);
    const create = authenticated ? parseCreationMode(params.create) : undefined;
    // La lecture est publique. Le rendu membre reste conditionné au profil.
    const [view] = await Promise.all([
        readView(params.ui, params.debate),
        authenticated ? requireOnboardedUser(create) : null,
    ]);
    return (
        <div className="ph flex min-h-dvh w-full flex-col">
            <AgoraHeader authenticated={!!authenticated} create={create} />
            <AgoraExperience view={view} />
        </div>
    );
}
