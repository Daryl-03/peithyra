import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DebateOpinion } from "../../model/opinions";
import { OpinionChoices } from "./opinion-dialog";

export function DebateResult({
    opinion,
    onOpinionChange,
    onReturn,
}: {
    opinion: DebateOpinion;
    onOpinionChange: (opinion: DebateOpinion) => void;
    onReturn?: () => void;
}) {
    const t = useTranslations();

    if (!onReturn && !opinion.initial) return null;
    return (
        <div data-ui="status" className="mt-4 lg:mt-4.75">
            {opinion.initial ? (
                <>
                    <h2 className="text-[20px] font-bold leading-6.5 tracking-[-0.01em] text-foreground lg:text-[22px] lg:leading-7">
                        {t("opinion.now")}
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-5.5 text-muted-foreground">
                        {t(`recall.${opinion.initial}`)}
                    </p>
                    <OpinionChoices
                        value={opinion.final}
                        onChange={(final) =>
                            onOpinionChange({
                                ...opinion,
                                final,
                            })
                        }
                        label={t("opinion.final")}
                        variant="final"
                        className="mt-3"
                    />
                    <p className="mt-2.5 mb-5 flex items-center gap-1.5 text-[13px] leading-4.5 text-muted-foreground">
                        <Lock
                            aria-hidden="true"
                            className="h-3.5 w-3.5 flex-none"
                        />
                        {t("opinion.private")}
                    </p>
                </>
            ) : null}
            {onReturn && (
                <div className="flex items-center justify-between gap-4">
                    <p className="text-[16px] font-bold leading-5.5 text-foreground">
                        {t("opinion.end")}
                    </p>
                    <button
                        type="button"
                        onClick={onReturn}
                        className="-my-2.5 min-h-11 rounded-lg text-[16px] font-semibold leading-5.5 text-accent-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        {t("opinion.back")}
                    </button>
                </div>
            )}
        </div>
    );
}
