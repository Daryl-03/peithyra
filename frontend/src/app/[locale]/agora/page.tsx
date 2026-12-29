import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { Agora } from "@/features/agora/components/agora";
import { AgoraError } from "@/features/agora/components/agora-error";
import { loadAgora } from "@/features/agora/server/load-agora";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";
import { pageMetadata } from "@/i18n/metadata";

export default async function AgoraPage({
    searchParams,
}: {
    searchParams: Promise<{ debate?: string | string[] }>;
}) {
    const [{ debate }, authenticated] = await Promise.all([
        searchParams,
        getKindeServerSession().isAuthenticated(),
    ]);
    // Reading is public. Member rendering stays gated on the profile.
    const [initialData, profile] = await Promise.all([
        loadAgora(typeof debate === "string" ? debate : null).catch(() => null),
        authenticated ? requireOnboardedUser() : null,
    ]);
    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            {initialData ? (
                <Agora
                    authenticated={!!authenticated}
                    initialData={initialData}
                    username={profile?.username}
                    viewerId={profile?.id}
                />
            ) : (
                <AgoraError authenticated={!!authenticated} />
            )}
        </div>
    );
}

export function generateMetadata() {
    return pageMetadata("agora");
}
