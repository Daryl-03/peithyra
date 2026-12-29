import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { Contact } from "@/features/contact/components/contact";
import { NewDebateLink } from "@/features/debates/components/creation/create-debate-button";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";
import { getCurrentProfile } from "@/features/identity/server/current-profile";
import { pageMetadata } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

function MemberHeader({ username }: { username?: string }) {
    const t = useTranslations();

    return (
        <Header
            authenticated
            username={username}
            menu={<Link href="/agora">{t("nav.agora")}</Link>}
        >
            <NewDebateLink />
        </Header>
    );
}

async function ProfileHeader() {
    const state = await getCurrentProfile();
    return (
        <MemberHeader
            username={
                state.status === "ready" ? state.profile.username : undefined
            }
        />
    );
}

export default async function ContactPage() {
    const t = await getTranslations();

    const authenticated = await getKindeServerSession().isAuthenticated();
    return (
        <div className="flex min-h-dvh w-full flex-col">
            {authenticated ? (
                <Suspense fallback={<MemberHeader />}>
                    <ProfileHeader />
                </Suspense>
            ) : (
                <Header
                    variant="landing"
                    authenticated={false}
                    menu={
                        <>
                            <Link href="/">{t("nav.home")}</Link>
                            <Link href="/agora">{t("nav.agora")}</Link>
                            <CreateDebateLink>
                                {t("nav.start")}
                            </CreateDebateLink>
                        </>
                    }
                />
            )}
            <Contact />
        </div>
    );
}

export function generateMetadata() {
    return pageMetadata("contact");
}
