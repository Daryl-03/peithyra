import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Scene } from "@/components/scene";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { Link } from "@/i18n/navigation";
import { hasFreeSeat } from "../model/feed";

export function AvailableDebate({ seat }: { seat: DebateSummary }) {
    const t = useTranslations();

    if (!hasFreeSeat(seat)) return null;
    const occupant = seat.participants[0];
    const occupantName = occupant.username;
    const markClass =
        occupant.side === "FOR"
            ? "h-2 w-2 rounded-full bg-camp-for-strong"
            : "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong";

    return (
        <div
            data-ui="invite"
            className="mt-7.5 border-t border-muted pb-4 pt-6"
        >
            <div className="flex items-center gap-4">
                <Scene name="chercher" className="w-29" />
                <div className="min-w-0">
                    <h3 className="font-heading text-balance text-[23px] font-bold leading-6.5 tracking-[-0.039em]">
                        {t("debate.opposingView")}
                    </h3>
                    <p className="mt-2 flex min-w-0 items-center gap-2 text-[15px] font-medium leading-5.25 text-muted-foreground wrap-anywhere">
                        <span aria-hidden="true" className={markClass} />
                        {t("debate.stance", {
                            name: occupantName,
                            side: occupant.side,
                        })}
                    </p>
                </div>
            </div>
            <p className="font-heading text-balance mt-3.5 text-[18px] font-bold leading-6 tracking-[-0.039em]">
                {seat.proposition}
            </p>
            <Link
                prefetch={false}
                href={`/debates/${seat.id}`}
                className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold leading-5.25 text-accent-foreground"
            >
                {t("debate.viewProposal")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
        </div>
    );
}
