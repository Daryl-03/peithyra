import Link from "next/link";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { CreateDebateButton } from "../creation/create-debate-button";
import { DebatesLink } from "../debates-link";

export function DebateRoom({
    authenticated,
    username,
    menu = <Link href="/agora">L’Agora</Link>,
    children,
}: {
    authenticated: boolean;
    username?: string;
    menu?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-dvh w-full flex-col bg-card tracking-[-0.006em] md:bg-background">
            <Header
                authenticated={authenticated}
                username={username}
                menu={menu}
            >
                <CreateDebateButton authenticated={authenticated} />
            </Header>
            <main className="mx-auto flex w-full max-w-218.5 flex-col items-center md:px-6 md:pb-8 lg:items-start">
                <DebatesLink className="lg:has-[+section[data-ui=stage]]:hidden" />
                {children}
            </main>
        </div>
    );
}
