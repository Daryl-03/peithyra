import { Lock } from "lucide-react";
import { type DebateOpinion, recallLabel } from "../../model/opinions";
import { OpinionChoices } from "./opinion-dialog";

export function DebateResult({
    opinion,
    onOpinionChange,
    onReturn,
}: {
    opinion: DebateOpinion;
    onOpinionChange: (opinion: DebateOpinion) => void;
    onReturn: () => void;
}) {
    return (
        <div data-ui="status" className="mt-4 lg:mt-4.75">
            {opinion.initial ? (
                <>
                    <h2 className="text-[20px] font-bold leading-6.5 tracking-[-0.01em] text-foreground lg:text-[22px] lg:leading-7">
                        Et maintenant ?
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-5.5 text-muted-foreground">
                        {recallLabel(opinion.initial)}
                    </p>
                    <OpinionChoices
                        value={opinion.final}
                        onChange={(final) =>
                            onOpinionChange({
                                ...opinion,
                                final,
                            })
                        }
                        label="Ton avis en fin de débat"
                        variant="final"
                        className="mt-3"
                    />
                    <p className="mt-2.5 flex items-center gap-1.5 text-[13px] leading-4.5 text-muted-foreground">
                        <Lock
                            aria-hidden="true"
                            className="h-3.5 w-3.5 flex-none"
                        />
                        Visible uniquement par toi
                    </p>
                </>
            ) : (
                <p className="text-[15px] leading-5.5 text-muted-foreground">
                    Le débat est terminé.
                </p>
            )}
            <div className="mt-3.5 flex items-center justify-between gap-4">
                <p className="text-[16px] font-bold leading-5.5 text-foreground">
                    Fin du débat
                </p>
                <button
                    type="button"
                    onClick={onReturn}
                    className="min-h-11 rounded-lg text-[16px] font-semibold leading-5.5 text-accent-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                >
                    Retour aux débats
                </button>
            </div>
        </div>
    );
}
