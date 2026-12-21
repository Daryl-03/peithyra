"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DebateSummary } from "@/features/debates/model/debate-summary";

import type { DebateDetails } from "../../model/debate-details";
import { hasFreeSeat } from "../../model/feed";
import { type DebateOpinion, EMPTY_OPINION } from "../../model/opinions";
import { DebateParticipants } from "../debate-participants";
import { DebateInvitation } from "./debate-invitation";
import { DebateResult } from "./debate-result";
import { DebateToolbar } from "./debate-toolbar";
import { OpinionDialog } from "./opinion-dialog";

export function DebateViewer({
    debate,
    details,
    expanded,
    onToggleExpand,
    opinion,
    onOpinionChange,
    onReturn,
}: {
    debate: DebateSummary;
    details: DebateDetails | null;
    expanded: boolean;
    onToggleExpand: () => void;
    opinion: DebateOpinion;
    onOpinionChange: (opinion: DebateOpinion) => void;
    onReturn: () => void;
}) {
    const status = debate.status;
    const [opinionOpen, setOpinionOpen] = useState(false);

    const isSeat = hasFreeSeat(debate);
    const done = status === "DONE";

    return (
        <section
            data-ui="stage"
            className="wrap-anywhere max-lg:flex-1 rounded-none border-0 bg-card px-4.5 pb-4.5 pt-4.5 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9 lg:pb-6.5 lg:pt-6"
        >
            {!isSeat && (
                <DebateToolbar
                    debate={debate}
                    details={details}
                    expanded={expanded}
                    onToggleExpand={onToggleExpand}
                />
            )}
            <h1
                data-ui="subject"
                className="font-heading text-balance mt-4 text-center text-[23px] font-bold leading-6.25 tracking-[-0.039em] text-foreground lg:mt-4.75 lg:text-[34px] lg:leading-9.25"
            >
                {debate.proposition}
            </h1>

            <DebateParticipants debate={debate} />

            {isSeat ? (
                <DebateInvitation debate={debate} details={details} />
            ) : (
                <>
                    <div
                        aria-hidden="true"
                        className="mt-3 border-t border-muted lg:mt-5.75"
                    />

                    {details?.description ? (
                        <p className="mx-auto mt-5 max-w-140 text-center text-base leading-6 text-foreground">
                            {details.description}
                        </p>
                    ) : null}
                    <p className="mt-3.75 py-6 text-center text-[14px] leading-5 text-muted-foreground">
                        {done
                            ? "Les arguments de ce débat ne sont pas disponibles."
                            : status === "WAITING_FOR_READY"
                              ? "Le débat commencera quand les deux participants seront prêts."
                              : "Les messages de ce débat ne sont pas encore disponibles."}
                    </p>
                    {!done ? (
                        <p className="mt-3 text-center">
                            <Link
                                prefetch={false}
                                href={`/debates/${debate.id}`}
                                className="inline-flex min-h-11 items-center rounded-[10px] border-[1.5px] border-border px-4 text-[14px] font-semibold leading-5 text-foreground hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                Voir la fiche du débat
                            </Link>
                        </p>
                    ) : null}

                    {done ? (
                        <DebateResult
                            opinion={opinion}
                            onOpinionChange={onOpinionChange}
                            onReturn={onReturn}
                        />
                    ) : (
                        <div
                            data-ui="status"
                            className="mt-4 flex items-center justify-end gap-4 text-[14px] leading-5 text-muted-foreground lg:mt-4.75 lg:text-[15px] lg:leading-5.25"
                        >
                            {status === "ONGOING" ? (
                                <button
                                    type="button"
                                    aria-label="Donner mon avis sur ce direct"
                                    onClick={() => setOpinionOpen(true)}
                                    className="inline-flex items-center gap-1.5 font-bold text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    <Lock
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    Mon avis
                                </button>
                            ) : null}
                        </div>
                    )}
                </>
            )}

            {status === "ONGOING" && (
                <OpinionDialog
                    open={opinionOpen}
                    onOpenChange={setOpinionOpen}
                    proposition={debate.proposition}
                    opinion={opinion}
                    onSave={(choice) =>
                        onOpinionChange({
                            ...opinion,
                            initial: opinion.initial ?? choice,
                        })
                    }
                    onErase={() => onOpinionChange(EMPTY_OPINION)}
                />
            )}
        </section>
    );
}
