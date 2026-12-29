import { useTranslations } from "next-intl";
export default function OnboardingLoading() {
    const t = useTranslations();

    return (
        <main className="flex w-full flex-1 items-center justify-center px-5 py-16">
            <output className="text-sm text-muted-foreground">
                {t("profile.loading")}
            </output>
        </main>
    );
}
