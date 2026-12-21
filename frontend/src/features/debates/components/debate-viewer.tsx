"use client";

import { Info, Lock, Maximize2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    type DebateSide,
    sideLabels,
} from "@/features/debates/model/debate-side";
import type {
    DebateStatus,
    DebateSummary,
} from "@/features/debates/model/debate-summary";
import { cn } from "@/lib/utils";
import type { DebateDetails } from "../model/debate-details";
import { freeSide, hasFreeSeat } from "../model/feed";
import {
    type DebateOpinion,
    EMPTY_OPINION,
    recallLabel,
} from "../model/opinions";
import styles from "./debate-dialog.module.css";
import { OpinionChoices, OpinionDialog } from "./opinion-dialog";

const CAMP_DOT: Record<DebateSide, string> = {
    FOR: "h-2 w-2 rounded-full bg-camp-for-strong",
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong",
};

function statusLabel(status: DebateStatus): string {
    switch (status) {
        case "ONGOING":
            return "En direct";
        case "WAITING_FOR_OPPONENT":
            return "En attente d'un adversaire";
        case "WAITING_FOR_READY":
            return "En préparation";
        case "DONE":
            return "Débat terminé";
        case "CANCELED":
            return "Annulé";
    }
}

function statusDotClass(status: DebateStatus): string {
    if (status === "ONGOING") return "bg-status-ongoing";
    if (status === "WAITING_FOR_READY") return "bg-status-ready";
    return "bg-muted-foreground";
}

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} s`;
    return `${minutes} min${rest ? ` ${rest} s` : ""}`;
}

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
    details: Pick<DebateDetails, "description" | "format"> | null;
    expanded: boolean;
    onToggleExpand: () => void;
    opinion: DebateOpinion;
    onOpinionChange: (opinion: DebateOpinion) => void;
    onReturn: () => void;
}) {
    const status = debate.status;
    const [opinionOpen, setOpinionOpen] = useState(false);
    const [infoOpen, setInfoOpen] = useState(false);

    const isSeat = hasFreeSeat(debate);
    const free = freeSide(debate);
    const occupant = free
        ? debate.participants.find((p) => p.side !== free)
        : undefined;

    const forSide = debate.participants.find((p) => p.side === "FOR");
    const againstSide = debate.participants.find((p) => p.side === "AGAINST");
    const done = status === "DONE";
    const contextLabel =
        status === "ONGOING" ? "Contexte du direct" : "Contexte du débat";
    const format = details?.format;
    const hasRules =
        format && format.numberOfTurns > 0 && format.turnTimeLimitSeconds > 0;

    return (
        <section
            data-ui="stage"
            className="wrap-anywhere max-lg:flex-1 rounded-none border-0 bg-card px-4.5 pb-4.5 pt-4.5 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9 lg:pb-6.5 lg:pt-6"
        >
            {!isSeat && (
                <div className="flex h-6 items-center gap-2 text-[14px] leading-5 lg:text-[15px] lg:leading-5.25">
                    <span
                        aria-hidden="true"
                        className={cn(
                            "h-2.25 w-2.25 flex-none rounded-full",
                            statusDotClass(status),
                        )}
                    />
                    <span className="font-bold text-foreground">
                        {statusLabel(status)}
                    </span>
                    <span className="ml-auto flex items-center gap-1">
                        <button
                            type="button"
                            aria-label={contextLabel}
                            onClick={() => setInfoOpen(true)}
                            className="grid h-6 w-6 place-items-center rounded-lg text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <Info aria-hidden="true" className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            aria-pressed={expanded}
                            aria-label={
                                expanded
                                    ? "Réduire le débat"
                                    : "Agrandir le débat"
                            }
                            onClick={onToggleExpand}
                            className="hidden h-6 w-6 place-items-center rounded-lg text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring lg:grid"
                        >
                            <Maximize2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                    </span>
                </div>
            )}
            <h1
                data-ui="subject"
                className="font-heading text-balance mt-4 text-center text-[23px] font-bold leading-6.25 tracking-[-0.039em] text-foreground lg:mt-4.75 lg:text-[34px] lg:leading-9.25"
            >
                {debate.proposition}
            </h1>

            <div className="mt-4 flex items-center justify-center gap-2 lg:gap-5.75">
                <div className="min-w-0 text-right wrap-anywhere">
                    <p
                        className={cn(
                            "font-heading text-balance text-[16px] font-bold leading-4.5 lg:text-[22px] lg:leading-6.25",
                            free === "FOR"
                                ? "text-muted-foreground"
                                : "text-foreground",
                        )}
                    >
                        {forSide?.username ??
                            (free === "FOR" ? "Place libre" : "Participant")}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold leading-5 text-camp-for-foreground lg:text-[16px] lg:leading-5.5">
                        {sideLabels.FOR}
                    </p>
                </div>
                <Image
                    unoptimized
                    loading="eager"
                    data-ui="duo"
                    src="/peithyra/replique.webp"
                    alt=""
                    width={192}
                    height={108}
                    className="h-17.5 w-31 flex-none lg:h-27 lg:w-48"
                />
                <div className="min-w-0 text-left wrap-anywhere">
                    <p
                        className={cn(
                            "font-heading text-balance text-[16px] font-bold leading-4.5 lg:text-[22px] lg:leading-6.25",
                            free === "AGAINST"
                                ? "text-muted-foreground"
                                : "text-foreground",
                        )}
                    >
                        {againstSide?.username ??
                            (free === "AGAINST"
                                ? "Place libre"
                                : "Participant")}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold leading-5 text-camp-against-foreground lg:text-[16px] lg:leading-5.5">
                        {sideLabels.AGAINST}
                    </p>
                </div>
            </div>

            {isSeat ? (
                <>
                    {details?.description ? (
                        <p className="mx-auto mt-4 max-w-140 text-center text-[15px] leading-5.5 text-muted-foreground lg:mt-5.75 lg:text-[16px] lg:leading-6">
                            {details.description}
                        </p>
                    ) : null}

                    {hasRules ? (
                        <>
                            <div
                                aria-hidden="true"
                                className="mt-4 border-t border-muted lg:mt-5.75"
                            />
                            <div className="mt-4 grid grid-cols-3 gap-4 lg:mt-5.75">
                                <div>
                                    <p className="text-[14px] leading-5 text-muted-foreground">
                                        Format
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-5.5 text-foreground lg:text-[18px] lg:leading-6">
                                        Écrit, en alternance
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[14px] leading-5 text-muted-foreground">
                                        Nombre de tours
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-5.5 text-foreground lg:text-[18px] lg:leading-6">
                                        {format.numberOfTurns}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[14px] leading-5 text-muted-foreground">
                                        Temps par réponse
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-5.5 text-foreground lg:text-[18px] lg:leading-6">
                                        {formatDuration(
                                            format.turnTimeLimitSeconds,
                                        )}
                                    </p>
                                </div>
                            </div>
                        </>
                    ) : null}

                    {free && occupant ? (
                        <>
                            <div
                                aria-hidden="true"
                                className="mt-4 border-t border-muted lg:mt-5.75"
                            />
                            <div className="mt-5.75 pb-2 text-center">
                                <h2 className="text-[20px] font-bold leading-6.5 tracking-[-0.01em] text-foreground lg:text-[22px] lg:leading-7">
                                    Tu vois les choses autrement ?
                                </h2>
                                <p className="mt-2 text-[15px] leading-5.5 text-muted-foreground">
                                    {`Prends la position « ${sideLabels[free]} » pour débattre avec ${occupant.username}.`}
                                </p>
                                <Link
                                    prefetch={false}
                                    href={`/debates/${debate.id}`}
                                    className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 text-[15px] font-semibold leading-5 text-primary-foreground hover:bg-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    Voir la proposition
                                </Link>
                            </div>
                        </>
                    ) : null}
                </>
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

            <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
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
                    <DialogTitle className="pr-10 text-[20px] font-bold leading-6.5 tracking-[-0.01em]">
                        {contextLabel}
                    </DialogTitle>
                    <div className="flex flex-col gap-1">
                        <p className="text-[15px] font-semibold leading-5.5 text-foreground">
                            {statusLabel(status)}
                        </p>
                        {details?.description ? (
                            <p className="text-[15px] leading-5.5 text-muted-foreground">
                                {details.description}
                            </p>
                        ) : null}
                    </div>
                    <div>
                        <h3 className="text-[14px] font-bold leading-5 text-foreground">
                            Les camps
                        </h3>
                        <ul className="mt-1.5 flex flex-col gap-1">
                            {debate.participants.map((participant) => (
                                <li
                                    key={participant.id}
                                    className="flex items-center gap-2 text-[15px] leading-5.5 text-foreground"
                                >
                                    <span
                                        aria-hidden="true"
                                        className={CAMP_DOT[participant.side]}
                                    />
                                    {participant.username}
                                    <span className="text-muted-foreground">
                                        — {sideLabels[participant.side]}
                                    </span>
                                </li>
                            ))}
                            {free ? (
                                <li className="flex items-center gap-2 text-[15px] leading-5.5 text-muted-foreground">
                                    <span
                                        aria-hidden="true"
                                        className={CAMP_DOT[free]}
                                    />
                                    Place libre
                                    <span>— {sideLabels[free]}</span>
                                </li>
                            ) : null}
                        </ul>
                    </div>
                    {hasRules ? (
                        <div>
                            <h3 className="text-[14px] font-bold leading-5 text-foreground">
                                Les règles
                            </h3>
                            <ul className="mt-1.5 flex flex-col gap-1 text-[15px] leading-5.5 text-foreground">
                                <li>Écrit, en alternance</li>
                                <li>
                                    Nombre de tours : {format.numberOfTurns}
                                </li>
                                <li>
                                    Temps par réponse :{" "}
                                    {formatDuration(
                                        format.turnTimeLimitSeconds,
                                    )}
                                </li>
                            </ul>
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </section>
    );
}
