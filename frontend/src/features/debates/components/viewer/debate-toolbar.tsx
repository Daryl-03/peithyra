import { Minimize2 } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { remainingTime, speaker } from "../../model/active-turn";
import type { DebateDetails } from "../../model/debate-details";
import type { DebateStatus, DebateSummary } from "../../model/debate-summary";
import { DebateInfoDialog } from "./debate-info-dialog";

export function DebateToolbar({
    debate,
    details,
    seconds,
    finale,
    expanded,
    onToggleExpand,
}: {
    debate: DebateSummary;
    details: DebateDetails | null;
    seconds?: number | null;
    finale?: boolean;
    expanded?: boolean;
    onToggleExpand?: () => void;
}) {
    const t = useTranslations();

    const statusLabels: Record<DebateStatus, string> = {
        ONGOING: t("agora.tabs.live"),
        WAITING_FOR_OPPONENT: t("participation.waiting"),
        WAITING_FOR_READY: t("debate.preparing"),
        DONE: t("debate.finished"),
        CANCELED: t("debate.canceled"),
    };
    const { status } = debate;
    const done = status === "DONE";
    const user = details && speaker(details);
    const turns = details?.format.numberOfTurns;
    const current = details?.activeTurn?.turnNumber;
    const running = status === "ONGOING" && details && seconds != null;
    return (
        <>
            <div className="flex min-h-5.25 flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5 lg:text-[15px] lg:leading-5.25">
                {!done && (
                    <span
                        aria-hidden
                        className={cn(
                            "size-2.25 flex-none rounded-full",
                            status === "ONGOING"
                                ? "bg-status-ongoing"
                                : "bg-status-ready",
                        )}
                    />
                )}
                {!finale && (
                    <span className="font-bold">{statusLabels[status]}</span>
                )}
                {turns && (done || current) ? (
                    <span className="flex gap-2 text-muted-foreground md:gap-3">
                        {!finale && <span aria-hidden>·</span>}
                        {done
                            ? t("debate.roundCount", { count: turns })
                            : t("debate.round", {
                                  current: current ?? 0,
                                  total: turns,
                              })}
                    </span>
                ) : null}
                <div className="-my-0.5 ml-auto flex items-center gap-3 lg:gap-4.5">
                    {running && (
                        <span
                            className="flex items-center gap-1.5 text-[15px] font-bold tabular-nums lg:text-base"
                            role="timer"
                            aria-label={t("viewer.timeLeft")}
                        >
                            <Image
                                className="monochrome-icon"
                                src="/peithyra/icons/clock.svg"
                                width={17}
                                height={17}
                                alt=""
                            />
                            {remainingTime(seconds)}
                        </span>
                    )}
                    <DebateInfoDialog
                        debate={debate}
                        details={details}
                        statusLabel={statusLabels[status]}
                    />
                    {onToggleExpand && !finale && (
                        <button
                            type="button"
                            aria-pressed={expanded}
                            aria-label={
                                expanded
                                    ? t("viewer.minimize")
                                    : t("viewer.expand")
                            }
                            onClick={onToggleExpand}
                            className="hidden size-6 place-items-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring lg:grid"
                        >
                            {expanded ? (
                                <Minimize2 className="size-4" aria-hidden />
                            ) : (
                                <Image
                                    className="monochrome-icon"
                                    src="/peithyra/icons/expand.svg"
                                    width={19}
                                    height={19}
                                    alt=""
                                />
                            )}
                        </button>
                    )}
                </div>
            </div>
            {running ? (
                <div
                    className="mt-3 h-1 overflow-hidden rounded-full bg-muted lg:mt-3.5"
                    aria-hidden
                >
                    <div
                        className={cn(
                            "h-full rounded-full",
                            user?.side === "AGAINST"
                                ? "bg-camp-against-strong"
                                : "bg-camp-for-strong",
                        )}
                        style={{
                            width: `${(seconds / details.format.turnTimeLimitSeconds) * 100}%`,
                        }}
                    />
                </div>
            ) : done ? (
                <hr className="mt-3 border-muted lg:mt-3.5" />
            ) : null}
        </>
    );
}
