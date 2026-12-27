import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Contact } from "@/features/contact/components/contact";
import { CreateDebateLink } from "@/features/debates/components/creation/debate-login-link";

export const metadata: Metadata = { title: "Aide et contact | Peithyra" };

export default async function ContactPage() {
    const authenticated = await getKindeServerSession().isAuthenticated();
    return (
        <div className="w-full min-h-dvh">
            <Header
                variant="contact"
                authenticated={!!authenticated}
                menu={
                    <>
                        <Link href="/">Accueil</Link>
                        <Link href="/agora">L’Agora</Link>
                        {authenticated ? (
                            <Link href="/debates/new">Lancer un débat</Link>
                        ) : (
                            <CreateDebateLink>Lancer un débat</CreateDebateLink>
                        )}
                    </>
                }
            />
            <Contact />
        </div>
    );
}
