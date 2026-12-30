import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { CreateDebateForm } from "@/features/debates/components/creation/create-debate-form";
import { DebatesLink } from "@/features/debates/components/debates-link";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";
import { pageMetadata } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export default async function NewDebatePage() {
    const [t, profile] = await Promise.all([
        getTranslations(),
        getLocale().then(requireOnboardedUser),
    ]);
    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            <Header
                authenticated
                username={profile.username}
                menu={<Link href="/agora">{t("nav.agora")}</Link>}
            />
            <main className="mx-auto w-full max-w-284 px-4.5 pt-4.5 pb-6 md:px-6 md:pt-0 md:pb-12">
                <DebatesLink className="hidden md:inline-flex max-lg:mb-3" />
                <CreateDebateForm username={profile.username} />
            </main>
        </div>
    );
}

export function generateMetadata() {
    return pageMetadata("newDebate");
}
