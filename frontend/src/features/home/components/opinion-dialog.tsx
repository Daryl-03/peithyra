"use client";

import { Lock, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
    type DebateOpinion,
    OPINION_CHOICES,
    type OpinionChoice,
} from "../model/opinions";

const MARK: Record<OpinionChoice, string | null> = {
    FOR: "h-2.5 w-2.5 rounded-full bg-ph-for-strong",
    UNDECIDED: null,
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-ph-against-strong",
};

export function ChoiceMark({ choice }: { choice: OpinionChoice }) {
    const mark = MARK[choice];
    return (
        <span
            aria-hidden="true"
            className="flex h-4 w-4 flex-none items-center justify-center"
        >
            {mark ? <span className={mark} /> : null}
        </span>
    );
}

/** Couleur de la sélection : le camp teinté pour l'avis d'arrivée, encrée
 * pour le choix de fin (frames 04 et 10). */
const SELECTED_INITIAL: Record<OpinionChoice, string> = {
    FOR: "border-ph-for-strong bg-ph-for-tint text-ph-for",
    UNDECIDED: "border-ph-ink bg-ph-surface text-ph-ink",
    AGAINST: "border-ph-against-strong bg-ph-against-tint text-ph-against",
};
const SELECTED_FINAL = "border-ph-ink bg-ph-surface text-ph-ink";

/**
 * Groupe de choix d'avis (règles « avis », INTERACTIONS.md) : trois cibles
 * d'au moins 44 px en rangée, navigation aux flèches, aucun envoi — le choix
 * reste en mémoire locale. `variant` distingue l'avis d'arrivée du choix de
 * fin de débat.
 */
export function OpinionChoices({
    value,
    onChange,
    label,
    variant,
    className,
}: {
    value: OpinionChoice | null;
    onChange: (choice: OpinionChoice) => void;
    label: string;
    variant: "initial" | "final";
    className?: string;
}) {
    const move = (direction: number) => {
        const current = value
            ? OPINION_CHOICES.findIndex((choice) => choice.id === value)
            : -1;
        const next =
            OPINION_CHOICES[
                (current + direction + OPINION_CHOICES.length) %
                    OPINION_CHOICES.length
            ];
        onChange(next.id);
        return next.id;
    };
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn("flex flex-wrap gap-3", className)}
            onKeyDown={(event) => {
                const keys: Record<string, number> = {
                    ArrowRight: 1,
                    ArrowDown: 1,
                    ArrowLeft: -1,
                    ArrowUp: -1,
                };
                const direction = keys[event.key];
                if (!direction) return;
                event.preventDefault();
                const nextId = move(direction);
                const radios =
                    event.currentTarget.querySelectorAll<HTMLButtonElement>(
                        '[role="radio"]',
                    );
                radios[
                    OPINION_CHOICES.findIndex((c) => c.id === nextId)
                ]?.focus();
            }}
        >
            {OPINION_CHOICES.map((choice) => {
                const selected = value === choice.id;
                return (
                    /* biome-ignore lint/a11y/useSemanticElements: motif « radiogroup » conforme à l'APG (boutons role=radio, tabulation itinérante, flèches gérées) ; input[type=radio] imposerait de restructurer le rendu mesuré et validé aux étapes A–C */
                    <button
                        key={choice.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={
                            selected || (!value && choice.id === "FOR") ? 0 : -1
                        }
                        onClick={() => onChange(choice.id)}
                        className={cn(
                            "inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border-[1.5px] px-4 text-[15px] font-semibold leading-[20px] focus-visible:outline-2 focus-visible:outline-ph-for",
                            selected
                                ? variant === "initial"
                                    ? SELECTED_INITIAL[choice.id]
                                    : SELECTED_FINAL
                                : "border-ph-line bg-ph-surface text-ph-ink hover:border-ph-ink-soft",
                        )}
                    >
                        <ChoiceMark choice={choice.id} />
                        {choice.label}
                    </button>
                );
            })}
        </div>
    );
}

/**
 * Dialogue d'avis privé (frames 04 et 05) : la proposition est rappelée,
 * trois choix, enregistrement désactivé sans choix, fermeture sans
 * enregistrement sans effet. Réouverture : consulter ou effacer ; effacer
 * supprime aussi la comparaison de fin de débat.
 */
export function OpinionDialog({
    open,
    onOpenChange,
    proposition,
    opinion,
    preview,
    onSave,
    onErase,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    proposition: string;
    opinion: DebateOpinion;
    /** Mode réel : l'avis vit en mémoire de session ; la note le rappelle. */
    preview: boolean;
    onSave: (choice: OpinionChoice) => void;
    onErase: () => void;
}) {
    const [draft, setDraft] = useState<OpinionChoice | null>(null);

    // À l'ouverture, le choix enregistré est consulté, pas modifié sur place.
    useEffect(() => {
        if (open) setDraft(opinion.initial);
    }, [open, opinion.initial]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="ph-dialog ph-opinion gap-4"
                showCloseButton={false}
            >
                <DialogClose
                    render={
                        <button
                            type="button"
                            aria-label="Fermer"
                            className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-xl text-ph-ink-soft hover:text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    }
                />
                <div>
                    <DialogTitle className="pr-10 text-[20px] font-bold leading-[26px] tracking-[-0.01em]">
                        Et toi, tu en penses quoi ?
                    </DialogTitle>
                    <p className="mt-2 text-[15px] leading-[22px] text-ph-ink-soft">
                        {proposition}
                    </p>
                </div>
                <OpinionChoices
                    value={draft}
                    onChange={setDraft}
                    label="Ton avis sur la proposition"
                    variant="initial"
                />
                <div className="flex flex-col gap-1.5">
                    <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-ph-ink-soft">
                        <Lock
                            aria-hidden="true"
                            className="h-3.5 w-3.5 flex-none"
                        />
                        Avis privé · à revoir à la fin du débat
                    </p>
                    {!preview ? (
                        <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-ph-ink-soft">
                            <Lock
                                aria-hidden="true"
                                className="h-3.5 w-3.5 flex-none"
                            />
                            Un rechargement de la page efface cet avis.
                        </p>
                    ) : null}
                    {opinion.initial ? (
                        <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-ph-ink-soft">
                            <Lock
                                aria-hidden="true"
                                className="h-3.5 w-3.5 flex-none"
                            />
                            La page doit rester ouverte pour comparer.
                        </p>
                    ) : null}
                </div>
                <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
                    {opinion.initial ? (
                        <button
                            type="button"
                            onClick={() => {
                                onErase();
                                onOpenChange(false);
                            }}
                            className="min-h-[44px] rounded-[10px] px-3 text-[14px] font-semibold leading-[20px] text-ph-ink-soft underline decoration-ph-line underline-offset-4 hover:text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for lg:self-auto"
                        >
                            Effacer mon avis
                        </button>
                    ) : null}
                    <button
                        type="button"
                        disabled={!draft}
                        onClick={() => {
                            if (!draft) return;
                            onSave(draft);
                            onOpenChange(false);
                        }}
                        className="min-h-[44px] w-full rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white focus-visible:outline-2 focus-visible:outline-ph-for disabled:cursor-not-allowed disabled:opacity-40 lg:w-auto"
                    >
                        Enregistrer mon avis
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
