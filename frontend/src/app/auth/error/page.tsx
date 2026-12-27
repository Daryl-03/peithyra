import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import Link from "next/link";
import { Header } from "@/components/layout/header";

export default async function AuthErrorPage() {
    const authenticated = await getKindeServerSession().isAuthenticated();
    return (
        <>
            <Header authenticated={!!authenticated}>
                {!authenticated && (
                    <RegisterLink className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
                        S’inscrire
                    </RegisterLink>
                )}
            </Header>
            <main className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <h1 className="text-3xl font-medium">
                    Le lien de connexion a expiré
                </h1>
                <p className="max-w-md text-muted-foreground">
                    Recommencez la connexion depuis l’accueil et utilisez le
                    nouveau lien reçu.
                </p>
                <Link
                    href="/"
                    className="text-primary underline underline-offset-4"
                >
                    Retour à l’accueil
                </Link>
            </main>
        </>
    );
}
