"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { AgoraHeader } from "./agora-header";

export function AgoraError({ authenticated }: { authenticated: boolean }) {
    const router = useRouter();
    return (
        <>
            <AgoraHeader authenticated={authenticated} />
            <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                <section
                    data-ui="stage"
                    className="flex flex-1 flex-col items-center justify-center gap-4 rounded-none border-0 bg-card px-[18px] py-20 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9"
                >
                    <p className="text-center text-[15px] leading-[21px] text-muted-foreground">
                        Impossible de charger les débats.
                    </p>
                    <button
                        type="button"
                        onClick={() => startTransition(() => router.refresh())}
                        className="min-h-[44px] rounded-[10px] bg-primary px-5 text-[15px] font-semibold leading-[20px] text-primary-foreground hover:bg-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        Réessayer
                    </button>
                </section>
            </main>
        </>
    );
}
