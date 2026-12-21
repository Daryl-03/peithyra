import Image from "next/image";
import {
    type DebateSide,
    sideLabels,
} from "@/features/debates/model/debate-side";
import { cn } from "@/lib/utils";
import type { DebateSummary } from "../../model/debate-summary";
import { freeSide } from "../../model/feed";

function Participant({
    debate,
    side,
}: {
    debate: DebateSummary;
    side: DebateSide;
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
                    "font-heading text-balance text-[16px] font-bold leading-4.5 lg:text-[22px] lg:leading-6.25",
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
        </div>
    );
}

export function DebateParticipants({ debate }: { debate: DebateSummary }) {
    return (
        <div className="mt-4 flex items-center justify-center gap-2 lg:gap-5.75">
            <Participant side="FOR" debate={debate} />
            <Image
                unoptimized
                loading="eager"
                data-ui="duo"
                src="/peithyra/replique.webp"
                alt=""
                width={192}
                height={108}
                className="h-17.5 w-31 flex-none lg:h-27 lg:w-48"
            />
            <Participant side="AGAINST" debate={debate} />
        </div>
    );
}
