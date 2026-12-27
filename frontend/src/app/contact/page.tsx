import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { Contact } from "@/features/contact/components/contact";
import { NewDebateLink } from "@/features/debates/components/creation/create-debate-button";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";
import { getCurrentProfile } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Aide et contact | Peithyra" };

function MemberHeader({ username }: { username?: string }) {
    return (
        <Header
            authenticated
            username={username}
            menu={<Link href="/agora">L’Agora</Link>}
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
                            <Link href="/">Accueil</Link>
                            <Link href="/agora">L’Agora</Link>
                            <CreateDebateLink>Lancer un débat</CreateDebateLink>
                        </>
                    }
                />
            )}
            <Contact />
        </div>
    );
}
