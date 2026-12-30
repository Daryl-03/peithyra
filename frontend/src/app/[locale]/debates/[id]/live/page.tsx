import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getDebateById } from "@/features/debates/api/api";
import { DebateRoom } from "@/features/debates/components/participation/debate-room";
import { DebateViewer } from "@/features/debates/components/viewer/debate-viewer";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";
import { pageMetadata } from "@/i18n/metadata";
import { getPathname, Link } from "@/i18n/navigation";

export default async function DebateRoomPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const [t, locale] = await Promise.all([getTranslations(), getLocale()]);

    const id = debateIdSchema.safeParse((await params).id);
    if (!id.success) notFound();
    const [profile, debate] = await Promise.all([
        requireOnboardedUser(locale),
        getDebateById(id.data).catch((error) => {
            unstable_rethrow(error);
            return null;
        }),
    ]);
    if (debate?.status === "WAITING_FOR_OPPONENT")
        redirect(
            getPathname({
                href: `/debates/${id.data}`,
                locale,
            }),
        );
    if (debate?.status === "CANCELED")
        redirect(getPathname({ href: "/agora", locale }));

    return (
        <DebateRoom
            authenticated
            username={profile.username}
            menu={
                <Link href={`/debates/${id.data}`}>
                    {t("debate.viewProposal")}
                </Link>
            }
        >
            {debate ? (
                <DebateViewer
                    key={debate.id}
                    details={debate}
                    viewerId={profile.id}
                />
            ) : (
                <p
                    role="alert"
                    className="w-full py-10 text-center text-muted-foreground"
                >
                    {t("errors.debate")}
                </p>
            )}
        </DebateRoom>
    );
}

export function generateMetadata() {
    return pageMetadata("live");
}
