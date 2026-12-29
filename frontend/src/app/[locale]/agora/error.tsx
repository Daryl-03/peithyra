"use client";
import { useTranslations } from "next-intl";

import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";

export default function AgoraError({ reset }: { reset: () => void }) {
    const t = useTranslations();

    return (
        <>
            <Header />
            <main className="w-full flex-1 px-5 py-10 sm:px-8 sm:py-12">
                <h1 className="mb-6 text-3xl font-medium">Agora</h1>
                <div className="space-y-4 rounded-lg border bg-card p-6">
                    <p role="alert">{t("agora.error")}</p>
                    <Button onClick={reset}>{t("common.retry")}</Button>
                </div>
            </main>
        </>
    );
}
