import Image from "next/image";
import type { DebateSummary } from "@/features/debates/model/debate-summary";

function Participant({ name }: { name?: string }) {
    return (
        <div className="flex min-w-0 flex-col items-center gap-2">
            {name ? (
                <p className="font-heading text-balance text-base font-bold wrap-anywhere lg:text-[22px]">
                    {name}
                </p>
            ) : (
                <span className="h-4 w-14 max-w-full rounded bg-muted lg:w-20" />
            )}
            <span className="h-3 w-9 rounded bg-muted" />
        </div>
    );
}

export function DebateViewerSkeleton({ debate }: { debate?: DebateSummary }) {
    const participant = (side: "FOR" | "AGAINST") =>
        debate?.participants.find((person) => person.side === side)?.username;
    return (
        <section
            aria-busy="true"
            aria-label="Débat en cours de chargement"
            className="w-full min-w-0 flex-1 bg-card px-4.5 py-4.5 md:mx-auto md:max-w-196.5 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9 lg:py-6"
        >
            <div
                aria-hidden="true"
                className="my-1 h-4 w-24 rounded bg-muted"
            />
            {debate ? (
                <h1 className="font-heading text-balance mt-4 text-center text-[23px] font-bold leading-6.25 tracking-[-0.039em] wrap-anywhere lg:mt-4.75 lg:text-[34px] lg:leading-9.25">
                    {debate.proposition}
                </h1>
            ) : (
                <div
                    aria-hidden="true"
                    className="mx-auto mt-5 flex flex-col items-center gap-2 lg:mt-6"
                >
                    <div className="h-5 w-5/6 rounded-md bg-muted lg:h-7" />
                    <div className="h-5 w-1/2 rounded-md bg-muted lg:h-7" />
                </div>
            )}
            <div className="mt-4 flex items-center justify-center gap-2 lg:mt-4.75 lg:gap-5.75">
                <Participant name={participant("FOR")} />
                <Image
                    src="/peithyra/replique.webp"
                    width={192}
                    height={108}
                    alt=""
                    unoptimized
                    loading="eager"
                    className="h-17.5 w-31 flex-none lg:h-27 lg:w-48"
                />
                <Participant name={participant("AGAINST")} />
            </div>
            <div
                aria-hidden="true"
                className="mt-3 flex flex-col items-center gap-2 border-t border-muted pt-8 pb-14 lg:mt-5.75"
            >
                <span className="h-3 w-3/4 rounded bg-muted" />
                <span className="h-3 w-1/2 rounded bg-muted" />
            </div>
        </section>
    );
}

export function AgoraSkeleton() {
    return (
        <main className="mx-auto flex w-full max-w-312 flex-1 flex-col md:px-6 lg:mt-5.5 lg:px-8">
            <output className="sr-only">Chargement des débats…</output>
            <div
                aria-hidden="true"
                className="flex h-11.5 items-center justify-center lg:hidden"
            >
                <span className="h-4 w-36 rounded bg-muted" />
            </div>
            <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[clamp(300px,25.74vw,350px)_minmax(0,1fr)] lg:items-start lg:gap-[clamp(24px,3.53vw,48px)]">
                <div aria-hidden="true" className="hidden lg:block">
                    <h2 className="font-heading text-balance text-[30px] font-bold leading-9 tracking-[-0.039em]">
                        Les débats
                    </h2>
                    <div className="mt-6.5 flex gap-6 border-b border-border pb-4">
                        <span className="h-4 w-16.5 rounded bg-muted" />
                        <span className="h-4 w-22 rounded bg-muted" />
                        <span className="h-4 w-18 rounded bg-muted" />
                    </div>
                    {["w-[85%]", "w-[64%]", "w-[79%]"].map((width) => (
                        <div
                            key={width}
                            className="mt-2.5 flex flex-col gap-4 rounded-[15px] border border-border bg-card px-4.5 py-6"
                        >
                            <span className={`h-4 rounded bg-muted ${width}`} />
                            <span className="h-3 w-1/3 rounded bg-muted" />
                        </div>
                    ))}
                </div>
                <DebateViewerSkeleton />
            </div>
        </main>
    );
}
