import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { CreateDebateForm } from "@/features/debates/components/creation/create-debate-form";
import { DebatesLink } from "@/features/debates/components/debates-link";
import { requireOnboardedUser } from "@/features/identity/server/current-profile";

export const metadata: Metadata = { title: "Lancer un débat | Peithyra" };

export default async function NewDebatePage() {
    const profile = await requireOnboardedUser();
    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            <Header
                authenticated
                username={profile.username}
                menu={<Link href="/agora">L’Agora</Link>}
            />
            <main className="mx-auto w-full max-w-[1136px] px-[18px] pt-[18px] pb-6 md:px-6 md:pt-0 md:pb-12">
                <DebatesLink className="hidden md:inline-flex max-lg:mb-3" />
                <CreateDebateForm username={profile.username} />
            </main>
        </div>
    );
}
