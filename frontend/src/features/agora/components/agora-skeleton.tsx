import Image from "next/image";
import type { DebateSummary } from "@/features/debates/model/debate-summary";

function Participant({ name }: { name?: string }) {
    return (
        <div className="flex min-w-0 flex-col items-center gap-2">
            {name ? (
                <p className="ph-display text-base font-bold [overflow-wrap:anywhere] lg:text-[22px]">
                    {name}
                </p>
            ) : (
                <span className="h-4 w-14 max-w-full rounded bg-ph-line-soft lg:w-20" />
            )}
            <span className="h-3 w-9 rounded bg-ph-line-soft" />
        </div>
    );
}

export function StageSkeleton({ debate }: { debate?: DebateSummary }) {
    const participant = (side: "FOR" | "AGAINST") =>
        debate?.participants.find((person) => person.side === side)?.username;
    return (
        <section
            aria-busy="true"
            aria-label="Débat en cours de chargement"
            className="w-full min-w-0 flex-1 bg-ph-surface px-[18px] py-[18px] md:mx-auto md:max-w-[786px] md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9 lg:py-6"
        >
            <div
                aria-hidden="true"
                className="my-1 h-4 w-24 rounded bg-ph-line-soft"
            />
            {debate ? (
                <h1 className="ph-display mt-[16px] text-center text-[23px] font-bold leading-[25px] tracking-[-0.039em] [overflow-wrap:anywhere] lg:mt-[19px] lg:text-[34px] lg:leading-[37px]">
                    {debate.proposition}
                </h1>
            ) : (
                <div
                    aria-hidden="true"
                    className="mx-auto mt-5 flex flex-col items-center gap-2 lg:mt-6"
                >
                    <div className="h-5 w-5/6 rounded-md bg-ph-line-soft lg:h-7" />
                    <div className="h-5 w-1/2 rounded-md bg-ph-line-soft lg:h-7" />
                </div>
            )}
            <div className="mt-4 flex items-center justify-center gap-2 lg:mt-[19px] lg:gap-[23px]">
                <Participant name={participant("FOR")} />
                <Image
                    src="/peithyra/replique.webp"
                    width={192}
                    height={108}
                    alt=""
                    unoptimized
                    loading="eager"
                    className="h-[70px] w-[124px] flex-none lg:h-[108px] lg:w-[192px]"
                />
                <Participant name={participant("AGAINST")} />
            </div>
            <div
                aria-hidden="true"
                className="mt-3 flex flex-col items-center gap-2 border-t border-ph-line-soft pt-8 pb-14 lg:mt-[23px]"
            >
                <span className="h-3 w-3/4 rounded bg-ph-line-soft" />
                <span className="h-3 w-1/2 rounded bg-ph-line-soft" />
            </div>
        </section>
    );
}

export function AgoraSkeleton() {
    return (
        <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col md:px-6 lg:mt-[22px] lg:px-8">
            <output className="sr-only">Chargement des débats…</output>
            <div
                aria-hidden="true"
                className="flex h-[46px] items-center justify-center lg:hidden"
            >
                <span className="h-4 w-36 rounded bg-ph-line-soft" />
            </div>
            <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[clamp(300px,25.74vw,350px)_minmax(0,1fr)] lg:items-start lg:gap-[clamp(24px,3.53vw,48px)]">
                <div aria-hidden="true" className="hidden lg:block">
                    <h2 className="ph-display text-[30px] font-bold leading-9 tracking-[-0.039em]">
                        Les débats
                    </h2>
                    <div className="mt-[26px] flex gap-6 border-b border-ph-line pb-4">
                        <span className="h-4 w-[66px] rounded bg-ph-line-soft" />
                        <span className="h-4 w-[88px] rounded bg-ph-line-soft" />
                        <span className="h-4 w-[72px] rounded bg-ph-line-soft" />
                    </div>
                    {["w-[85%]", "w-[64%]", "w-[79%]"].map((width) => (
                        <div
                            key={width}
                            className="flex flex-col gap-4 px-[18px] py-6"
                        >
                            <span
                                className={`h-4 rounded bg-ph-line-soft ${width}`}
                            />
                            <span className="h-3 w-1/3 rounded bg-ph-line-soft" />
                        </div>
                    ))}
                </div>
                <StageSkeleton />
            </div>
        </main>
    );
}
