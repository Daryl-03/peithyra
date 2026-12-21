import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Scene } from "@/components/scene";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { hasFreeSeat } from "../model/feed";

export function AvailableDebate({ seat }: { seat: DebateSummary }) {
    if (!hasFreeSeat(seat)) return null;
    const occupant = seat.participants[0];
    const occupantName = occupant.username;
    const campWord = occupant.side === "FOR" ? "est pour" : "est contre";
    const markClass =
        occupant.side === "FOR"
            ? "h-2 w-2 rounded-full bg-camp-for-strong"
            : "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong";

    return (
        <div
            data-ui="invite"
            className="mt-[30px] border-t border-muted pb-4 pt-[24px]"
        >
            <div className="flex items-center gap-4">
                <Scene name="chercher" className="w-[116px]" />
                <div className="min-w-0">
                    <h3 className="font-heading text-balance text-[23px] font-bold leading-[26px] tracking-[-0.039em]">
                        Un avis contraire ?
                    </h3>
                    <p className="mt-[8px] flex min-w-0 items-center gap-2 text-[15px] font-medium leading-[21px] text-muted-foreground [overflow-wrap:anywhere]">
                        <span aria-hidden="true" className={markClass} />
                        {occupantName} {campWord}
                    </p>
                </div>
            </div>
            <p className="font-heading text-balance mt-[14px] text-[18px] font-bold leading-[24px] tracking-[-0.039em]">
                {seat.proposition}
            </p>
            <Link
                prefetch={false}
                href={`/debates/${seat.id}`}
                className="mt-[16px] inline-flex items-center gap-1.5 text-[15px] font-semibold leading-[21px] text-accent-foreground"
            >
                Voir la proposition
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
        </div>
    );
}
