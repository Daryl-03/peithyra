import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { pageMetadata } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";

export default async function AuthErrorPage() {
    const t = await getTranslations();

    const authenticated = await getKindeServerSession().isAuthenticated();
    return (
        <>
            <Header authenticated={!!authenticated}>
                {!authenticated && (
                    <RegisterLink
                        authUrlParams={{ lang: await getLocale() }}
                        className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                    >
                        {t("nav.register")}
                    </RegisterLink>
                )}
            </Header>
            <main className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <h1 className="text-3xl font-medium">
                    {t("errors.authTitle")}
                </h1>
                <p className="max-w-md text-muted-foreground">
                    {t("errors.authBody")}
                </p>
                <Link
                    href="/"
                    className="text-primary underline underline-offset-4"
                >
                    {t("nav.backHome")}
                </Link>
            </main>
        </>
    );
}

export function generateMetadata() {
    return pageMetadata("authError");
}
