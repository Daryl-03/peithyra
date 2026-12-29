import { useTranslations } from "next-intl";
import type { DebateFormat } from "../model/debate-details";
import { responseTimeLabel } from "../model/response-time";

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} s`;
    return `${minutes} min${rest ? ` ${rest} s` : ""}`;
}

export function DebateRules({
    format,
    variant = "proposal",
}: {
    format?: DebateFormat;
    variant?: "proposal" | "invitation" | "dialog";
}) {
    const t = useTranslations();

    if (
        !format ||
        format.numberOfTurns <= 0 ||
        format.turnTimeLimitSeconds <= 0
    )
        return null;
    const duration = formatDuration(format.turnTimeLimitSeconds);
    if (variant === "dialog")
        return (
            <div>
                <h3 className="text-[14px] font-bold leading-5 text-foreground">
                    {t("debate.rules")}
                </h3>
                <ul className="mt-1.5 flex flex-col gap-1 text-[15px] leading-5.5 text-foreground">
                    <li>{t("debate.written")}</li>
                    <li>
                        {t("debate.roundsDetail", {
                            count: format.numberOfTurns,
                        })}
                    </li>
                    <li>{t("debate.timeDetail", { duration })}</li>
                </ul>
            </div>
        );
    const rules = [
        [t("debate.format"), t("debate.written")],
        [t("debate.rounds"), format.numberOfTurns],
        [
            t("debate.timeLimit"),
            variant === "proposal"
                ? responseTimeLabel(format.turnTimeLimitSeconds, t)
                : duration,
        ],
    ];
    if (variant === "proposal")
        return (
            <dl className="flex w-full max-w-81.5 flex-col gap-3 text-[15px] leading-5.25 md:max-w-172.5 md:flex-row md:justify-between md:text-left">
                {rules.map(([name, value]) => (
                    <div
                        key={name}
                        className="flex items-start justify-between gap-2 md:flex-col md:justify-start md:gap-1.25 md:first:w-41.25 md:nth-2:w-31 md:last:w-35.25"
                    >
                        <dt className="text-left font-medium text-muted-foreground">
                            {name}
                        </dt>
                        <dd className="text-right font-semibold md:text-left md:text-[17px] md:leading-6">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
        );
    return (
        <>
            <div
                aria-hidden="true"
                className="mt-4 border-t border-muted lg:mt-5.75"
            />
            <div className="mt-4 grid grid-cols-3 gap-4 lg:mt-5.75">
                {rules.map(([name, value]) => (
                    <div key={name}>
                        <p className="text-[14px] leading-5 text-muted-foreground">
                            {name}
                        </p>
                        <p className="mt-1 text-[16px] font-bold leading-5.5 text-foreground lg:text-[18px] lg:leading-6">
                            {value}
                        </p>
                    </div>
                ))}
            </div>
        </>
    );
}
