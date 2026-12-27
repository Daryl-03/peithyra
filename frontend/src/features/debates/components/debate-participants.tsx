import Image from "next/image";
import {
    type DebateSide,
    sideLabels,
} from "@/features/debates/model/debate-side";
import { cn } from "@/lib/utils";
import type { DebateSummary } from "../model/debate-summary";
import { freeSide } from "../model/feed";

function Participant({
    debate,
    side,
    ready,
}: {
    debate: DebateSummary;
    side: DebateSide;
    ready?: boolean;
}) {
    const participant = debate.participants.find((p) => p.side === side);
    const available = !participant && freeSide(debate) === side;
    return (
        <div
            className={cn(
                "min-w-0 wrap-anywhere",
                side === "FOR" ? "text-right" : "text-left",
            )}
        >
            <p
                className={cn(
                    "font-heading tracking-[-0.039em] text-balance text-[16px] font-bold leading-4.5 lg:text-[22px] lg:leading-6.25",
                    available ? "text-muted-foreground" : "text-foreground",
                )}
            >
                {participant?.username ??
                    (available ? "Place libre" : "Participant")}
            </p>
            <p
                className={cn(
                    "mt-1 text-[14px] font-semibold leading-5 lg:text-[16px] lg:leading-5.5",
                    side === "FOR"
                        ? "text-camp-for-foreground"
                        : "text-camp-against-foreground",
                )}
            >
                {sideLabels[side]}
            </p>
            {ready !== undefined && (
                <p
                    className={cn(
                        "mt-1 flex items-center gap-1 text-[13px] leading-4.5 font-semibold lg:text-[15px] lg:leading-5.25",
                        side === "FOR" && "justify-end",
                        ready ? "text-status-ready" : "text-muted-foreground",
                    )}
                >
                    {ready && (
                        <Image
                            src="/peithyra/icons/check.svg"
                            width={16}
                            height={16}
                            alt=""
                            className="shrink-0"
                        />
                    )}
                    {ready ? "Prêt" : "En attente"}
                </p>
            )}
        </div>
    );
}

export function DebateParticipants({
    debate,
    readiness,
    compact,
    large = !!readiness,
}: {
    debate: DebateSummary;
    large?: boolean;
    compact?: boolean;
    readiness?: Partial<Record<DebateSide, boolean>>;
}) {
    return (
        <div
            className={cn(
                "grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 lg:gap-5.75",
                large ? "max-w-83 lg:max-w-154" : "mt-4",
            )}
        >
            <Participant side="FOR" debate={debate} ready={readiness?.FOR} />
            <Image
                unoptimized
                loading="eager"
                data-ui="duo"
                src="/peithyra/replique.webp"
                alt=""
                width={192}
                height={108}
                className={cn(
                    "h-17.5 w-31 flex-none",
                    large
                        ? "object-contain max-[370px]:w-[29vw] lg:h-33.75 lg:w-60"
                        : compact
                          ? "lg:h-22.5 lg:w-40"
                          : "lg:h-27 lg:w-48",
                )}
            />
            <Participant
                side="AGAINST"
                debate={debate}
                ready={readiness?.AGAINST}
            />
        </div>
    );
}
