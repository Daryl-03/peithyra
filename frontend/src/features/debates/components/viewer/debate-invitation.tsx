import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { DebateDetails } from "../../model/debate-details";
import type { DebateSummary } from "../../model/debate-summary";
import { freeSide } from "../../model/feed";
import { DebateRules } from "../debate-rules";

export function DebateInvitation({
    debate,
    details,
}: {
    debate: DebateSummary;
    details: DebateDetails | null;
}) {
    const t = useTranslations();

    const free = freeSide(debate);
    const occupant = debate.participants[0];
    if (!free || !occupant) return null;
    return (
        <>
            {details?.description ? (
                <p className="mx-auto mt-4 max-w-140 text-center text-[15px] leading-5.5 text-muted-foreground lg:mt-5.75 lg:text-[16px] lg:leading-6">
                    {details.description}
                </p>
            ) : null}

            <DebateRules variant="invitation" format={details?.format} />
            <div
                aria-hidden="true"
                className="mt-4 border-t border-muted lg:mt-5.75"
            />
            <div className="mt-5.75 pb-2 text-center">
                <h2 className="text-[20px] font-bold leading-6.5 tracking-[-0.01em] text-foreground lg:text-[22px] lg:leading-7">
                    {t("viewer.disagree")}
                </h2>
                <p className="mt-2 text-[15px] leading-5.5 text-muted-foreground">
                    {t("viewer.invite", {
                        side: t(`side.${free}`),
                        name: occupant.username,
                    })}
                </p>
                <Link
                    prefetch={false}
                    href={`/debates/${debate.id}`}
                    className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 text-[15px] font-semibold leading-5 text-primary-foreground hover:bg-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                    {t("debate.viewProposal")}
                </Link>
            </div>
        </>
    );
}
