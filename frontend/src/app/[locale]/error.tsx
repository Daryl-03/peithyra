"use client";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const t = useTranslations();

    return (
        <div className="flex flex-col items-center gap-4 px-5 py-16 text-center">
            <h1 className="text-2xl font-semibold">{t("errors.pageTitle")}</h1>
            <p role="alert" className="text-muted-foreground">
                {t("errors.pageBody")}
            </p>
            <Button type="button" onClick={() => reset()}>
                {t("common.retry")}
            </Button>
        </div>
    );
}
