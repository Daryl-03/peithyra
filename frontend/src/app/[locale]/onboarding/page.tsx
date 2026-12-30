import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/layout/header";
import { getCurrentProfile } from "@/features/identity/server/current-profile";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";
import { pageMetadata } from "@/i18n/metadata";
import { getPathname } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
    const t = await getTranslations();

    const { status: profileState } = await getCurrentProfile();
    if (profileState === "unauthorized") redirect("/api/auth/login");
    if (profileState === "ready")
        redirect(getPathname({ href: "/agora", locale: await getLocale() }));

    return (
        <>
            <Header authenticated />
            <main className="flex w-full flex-1 items-center justify-center px-5 py-12 sm:px-8 sm:py-20">
                <section
                    className="w-full max-w-md"
                    aria-labelledby="onboarding-title"
                >
                    <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-secondary-foreground">
                        {t("profile.welcome")}
                    </p>
                    <h1
                        id="onboarding-title"
                        className="text-3xl font-medium tracking-tight sm:text-4xl"
                    >
                        {t("profile.title")}
                    </h1>
                    <p className="mt-4 leading-relaxed text-muted-foreground">
                        {t("profile.description")}
                    </p>
                    {profileState === "missing" ? (
                        <OnboardingForm />
                    ) : (
                        <div className="mt-8 rounded-lg border bg-card p-6">
                            <p role="alert" className="text-sm">
                                {t("profile.failed")}
                            </p>
                            <a
                                href={getPathname({
                                    locale: await getLocale(),
                                    href: "/onboarding",
                                })}
                                className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
                            >
                                {t("common.retry")}
                            </a>
                        </div>
                    )}
                </section>
            </main>
        </>
    );
}

export function generateMetadata() {
    return pageMetadata("onboarding");
}
