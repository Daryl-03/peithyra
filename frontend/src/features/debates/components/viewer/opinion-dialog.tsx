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
} from "../../model/opinions";
import styles from "./debate-dialog.module.css";

const MARK: Record<OpinionChoice, string | null> = {
    FOR: "h-2.5 w-2.5 rounded-full bg-camp-for-strong",
    UNDECIDED: null,
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong",
};

function ChoiceMark({ choice }: { choice: OpinionChoice }) {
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

/** Selection color: the camp's tint for the arrival opinion, solid ink
 * for the final choice. */
const SELECTED_INITIAL: Record<OpinionChoice, string> = {
    FOR: "border-camp-for-strong bg-camp-for text-camp-for-foreground",
    UNDECIDED: "border-foreground bg-card text-foreground",
    AGAINST:
        "border-camp-against-strong bg-camp-against text-camp-against-foreground",
};
const SELECTED_FINAL = "border-foreground bg-card text-foreground";

/**
 * Opinion choice group: three targets of at least 44 px in a row,
 * arrow-key navigation, no submission — the choice stays in local memory.
 * `variant` tells the arrival opinion apart from the end-of-debate choice.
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
                    /* biome-ignore lint/a11y/useSemanticElements: the "radiogroup" pattern follows the APG (role=radio buttons, roaming tabindex, arrow keys handled); input[type=radio] would force restructuring the rendering measured and validated in steps A–C */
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
                            "inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border-[1.5px] px-4 text-[15px] font-semibold leading-[20px] focus-visible:outline-2 focus-visible:outline-ring",
                            selected
                                ? variant === "initial"
                                    ? SELECTED_INITIAL[choice.id]
                                    : SELECTED_FINAL
                                : "border-border bg-card text-foreground hover:border-muted-foreground",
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
 * Private opinion dialog: the proposition is recalled, three choices,
 * saving disabled without a choice, closing without saving has no effect.
 * Reopening: view or erase; erasing also removes the end-of-debate
 * comparison.
 */
export function OpinionDialog({
    open,
    onOpenChange,
    proposition,
    opinion,
    onSave,
    onErase,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    proposition: string;
    opinion: DebateOpinion;
    onSave: (choice: OpinionChoice) => void;
    onErase: () => void;
}) {
    const [draft, setDraft] = useState<OpinionChoice | null>(null);

    // On open, the saved choice is viewed, not edited in place.
    useEffect(() => {
        if (open) setDraft(opinion.initial);
    }, [open, opinion.initial]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={cn(styles.dialog, "gap-4")}
                showCloseButton={false}
            >
                <DialogClose
                    render={
                        <button
                            type="button"
                            aria-label="Fermer"
                            className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    }
                />
                <div>
                    <DialogTitle className="pr-10 text-[20px] font-bold leading-[26px] tracking-[-0.01em]">
                        Et toi, tu en penses quoi ?
                    </DialogTitle>
                    <p className="mt-2 text-[15px] leading-[22px] text-muted-foreground">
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
                    <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-muted-foreground">
                        <Lock
                            aria-hidden="true"
                            className="h-3.5 w-3.5 flex-none"
                        />
                        Avis privé · à revoir à la fin du débat
                    </p>
                    <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-muted-foreground">
                        <Lock
                            aria-hidden="true"
                            className="h-3.5 w-3.5 flex-none"
                        />
                        Un rechargement de la page efface cet avis.
                    </p>
                    {opinion.initial ? (
                        <p className="flex items-center gap-1.5 text-[13px] leading-[18px] text-muted-foreground">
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
                            className="min-h-[44px] rounded-[10px] px-3 text-[14px] font-semibold leading-[20px] text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring lg:self-auto"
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
                        className="min-h-[44px] w-full rounded-[10px] bg-primary px-5 text-[15px] font-semibold leading-[20px] text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 lg:w-auto"
                    >
                        Enregistrer mon avis
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
