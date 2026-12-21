import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";

export default async function StandardLayout({
    children,
}: {
    children: ReactNode;
}) {
    const authenticated = await getKindeServerSession().isAuthenticated();
    return (
        <>
            <Header variant="compact" authenticated={!!authenticated}>
                {!authenticated && (
                    <RegisterLink className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
                        S’inscrire
                    </RegisterLink>
                )}
            </Header>
            <div className="max-w-6xl w-full xl:max-w-7xl mx-auto flex-1">
                {children}
            </div>
            <footer className="w-full bg-card">
                <div className="flex items-center justify-between p-8 border-t border-t-primary/10 py-4">
                    <p className="text-muted-foreground text-sm">
                        Peithyra &copy; {new Date().getFullYear()} - Tous droits
                        réservés
                    </p>
                </div>
            </footer>
        </>
    );
}
