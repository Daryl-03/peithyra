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
import type {
    DebateSide,
    DebateStatus,
    DebateSummary,
} from "@/features/debates/model/debate-summary";
import { cn } from "@/lib/utils";
import type { DebateDetails } from "../model/debate-details";
import { freeSide, hasFreeSeat } from "../model/feed";
import type { DebateOpinion, OpinionChoice } from "../model/opinions";
import { recallLabel } from "../model/opinions";
import { OpinionChoices } from "./opinion-dialog";

const CAMP_LABEL: Record<DebateSide, string> = {
    FOR: "Pour",
    AGAINST: "Contre",
};

const CAMP_DOT: Record<DebateSide, string> = {
    FOR: "h-2 w-2 rounded-full bg-ph-for-strong",
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-ph-against-strong",
};

function statusLabel(status: DebateStatus): string {
    switch (status) {
        case "ONGOING":
            return "En direct";
        case "WAITING_FOR_OPPONENT":
            return "En attente d'un adversaire";
        case "WAITING_FOR_READY":
            return "En attente de préparation";
        case "DONE":
            return "Débat terminé";
        case "CANCELED":
            return "Annulé";
    }
}

function statusDotClass(status: DebateStatus): string {
    if (status === "ONGOING") return "bg-ph-live";
    if (status === "WAITING_FOR_READY") return "bg-ph-ready";
    return "bg-ph-ink-soft";
}

function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} s`;
    return `${minutes} min${rest ? ` ${rest} s` : ""}`;
}

export function SpectatorStage({
    debate,
    details,
    expanded,
    onToggleExpand,
    opinion,
    onOpenOpinion,
    onSetFinal,
    onReturn,
}: {
    debate: DebateSummary;
    details: Pick<DebateDetails, "description" | "format"> | null;
    expanded: boolean;
    onToggleExpand: () => void;
    opinion: DebateOpinion;
    onOpenOpinion: () => void;
    onSetFinal: (choice: OpinionChoice) => void;
    onReturn: () => void;
}) {
    const status = debate.status;
    const [infoOpen, setInfoOpen] = useState(false);

    const isSeat = hasFreeSeat(debate);
    const free = freeSide(debate);
    const occupant = free
        ? debate.participants.find((p) => p.side !== free)
        : undefined;

    const forSide = debate.participants.find((p) => p.side === "FOR");
    const againstSide = debate.participants.find((p) => p.side === "AGAINST");
    const done = status === "DONE";
    const format = details?.format;
    const hasRules =
        format && format.numberOfTurns > 0 && format.turnTimeLimitSeconds > 0;

    return (
        <section
            data-ui="stage"
            className="[overflow-wrap:anywhere] max-lg:flex-1 rounded-none border-0 bg-ph-surface px-[18px] pb-[18px] pt-[18px] md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9 lg:pb-[26px] lg:pt-6"
        >
            {!isSeat && (
                <div className="flex h-6 items-center gap-2 text-[14px] leading-[20px] lg:text-[15px] lg:leading-[21px]">
                    <span
                        aria-hidden="true"
                        className={cn(
                            "h-[9px] w-[9px] flex-none rounded-full",
                            statusDotClass(status),
                        )}
                    />
                    <span className="font-bold text-ph-ink">
                        {statusLabel(status)}
                    </span>
                    <span className="ml-auto flex items-center gap-1">
                        <button
                            type="button"
                            aria-label="Contexte du direct"
                            onClick={() => setInfoOpen(true)}
                            className="grid h-6 w-6 place-items-center rounded-lg text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                        >
                            <Info aria-hidden="true" className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            aria-pressed={expanded}
                            aria-label={
                                expanded
                                    ? "Réduire le direct"
                                    : "Agrandir le direct"
                            }
                            onClick={onToggleExpand}
                            className="hidden h-6 w-6 place-items-center rounded-lg text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for lg:grid"
                        >
                            <Maximize2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                    </span>
                </div>
            )}
            <h1
                data-ui="subject"
                className="ph-display mt-[16px] text-center text-[23px] font-bold leading-[25px] tracking-[-0.039em] text-ph-ink lg:mt-[19px] lg:text-[34px] lg:leading-[37px]"
            >
                {debate.proposition}
            </h1>

            <div className="mt-[16px] flex items-center justify-center gap-[8px] lg:gap-[23px]">
                <div className="min-w-0 text-right [overflow-wrap:anywhere]">
                    <p
                        className={cn(
                            "ph-display text-[16px] font-bold leading-[18px] lg:text-[22px] lg:leading-[25px]",
                            free === "FOR" ? "text-ph-ink-soft" : "text-ph-ink",
                        )}
                    >
                        {forSide?.username ??
                            (free === "FOR" ? "Place libre" : "Participant")}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold leading-[20px] text-ph-for lg:text-[16px] lg:leading-[22px]">
                        {CAMP_LABEL.FOR}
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
                    className="h-[70px] w-[124px] flex-none lg:h-[108px] lg:w-[192px]"
                />
                <div className="min-w-0 text-left [overflow-wrap:anywhere]">
                    <p
                        className={cn(
                            "ph-display text-[16px] font-bold leading-[18px] lg:text-[22px] lg:leading-[25px]",
                            free === "AGAINST"
                                ? "text-ph-ink-soft"
                                : "text-ph-ink",
                        )}
                    >
                        {againstSide?.username ??
                            (free === "AGAINST"
                                ? "Place libre"
                                : "Participant")}
                    </p>
                    <p className="mt-1 text-[14px] font-semibold leading-[20px] text-ph-against lg:text-[16px] lg:leading-[22px]">
                        {CAMP_LABEL.AGAINST}
                    </p>
                </div>
            </div>

            {isSeat ? (
                <>
                    {details?.description ? (
                        <p className="mx-auto mt-[16px] max-w-[560px] text-center text-[15px] leading-[22px] text-ph-ink-soft lg:mt-[23px] lg:text-[16px] lg:leading-[24px]">
                            {details.description}
                        </p>
                    ) : null}

                    {hasRules ? (
                        <>
                            <div
                                aria-hidden="true"
                                className="mt-[16px] border-t border-ph-line-soft lg:mt-[23px]"
                            />
                            <div className="mt-[16px] grid grid-cols-3 gap-4 lg:mt-[23px]">
                                <div>
                                    <p className="text-[14px] leading-[20px] text-ph-ink-soft">
                                        Format
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-[22px] text-ph-ink lg:text-[18px] lg:leading-[24px]">
                                        Écrit, en alternance
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[14px] leading-[20px] text-ph-ink-soft">
                                        Nombre de tours
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-[22px] text-ph-ink lg:text-[18px] lg:leading-[24px]">
                                        {format.numberOfTurns}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[14px] leading-[20px] text-ph-ink-soft">
                                        Temps par réponse
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-[22px] text-ph-ink lg:text-[18px] lg:leading-[24px]">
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
                                className="mt-[16px] border-t border-ph-line-soft lg:mt-[23px]"
                            />
                            <div className="mt-[23px] pb-2 text-center">
                                <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.01em] text-ph-ink lg:text-[22px] lg:leading-[28px]">
                                    Tu vois les choses autrement ?
                                </h2>
                                <p className="mt-2 text-[15px] leading-[22px] text-ph-ink-soft">
                                    {`Prends la position « ${CAMP_LABEL[free]} » pour débattre avec ${occupant.username}.`}
                                </p>
                                <Link
                                    href={`/debates/${debate.id}`}
                                    className="mt-[16px] inline-flex min-h-[44px] items-center rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white hover:bg-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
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
                        className="mt-[12px] border-t border-ph-line-soft lg:mt-[23px]"
                    />

                    {details?.description ? (
                        <p className="mx-auto mt-5 max-w-[560px] text-center text-base leading-6 text-ph-ink">
                            {details.description}
                        </p>
                    ) : null}
                    <p className="mt-[15px] py-6 text-center text-[14px] leading-[20px] text-ph-ink-soft">
                        {done
                            ? "Les arguments de ce débat ne sont pas disponibles."
                            : "Les messages de ce débat ne sont pas encore disponibles."}
                    </p>
                    {!done ? (
                        <p className="mt-[12px] text-center">
                            <Link
                                href={`/debates/${debate.id}`}
                                className="inline-flex min-h-[44px] items-center rounded-[10px] border-[1.5px] border-ph-line px-4 text-[14px] font-semibold leading-[20px] text-ph-ink hover:border-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                            >
                                Voir la fiche du débat
                            </Link>
                        </p>
                    ) : null}

                    {done ? (
                        <div
                            data-ui="status"
                            className="mt-[16px] lg:mt-[19px]"
                        >
                            {opinion.initial ? (
                                <>
                                    <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.01em] text-ph-ink lg:text-[22px] lg:leading-[28px]">
                                        Et maintenant ?
                                    </h2>
                                    <p className="mt-[6px] text-[15px] leading-[22px] text-ph-ink-soft">
                                        {recallLabel(opinion.initial)}
                                    </p>
                                    <OpinionChoices
                                        value={opinion.final}
                                        onChange={onSetFinal}
                                        label="Ton avis en fin de débat"
                                        variant="final"
                                        className="mt-[12px]"
                                    />
                                    <p className="mt-[10px] flex items-center gap-1.5 text-[13px] leading-[18px] text-ph-ink-soft">
                                        <Lock
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5 flex-none"
                                        />
                                        Visible uniquement par toi
                                    </p>
                                </>
                            ) : (
                                <p className="text-[15px] leading-[22px] text-ph-ink-soft">
                                    Le débat est terminé.
                                </p>
                            )}
                            <div className="mt-[14px] flex items-center justify-between gap-4">
                                <p className="text-[16px] font-bold leading-[22px] text-ph-ink">
                                    Fin du débat
                                </p>
                                <button
                                    type="button"
                                    onClick={onReturn}
                                    className="min-h-[44px] rounded-lg text-[16px] font-semibold leading-[22px] text-ph-for hover:text-ph-for-strong focus-visible:outline-2 focus-visible:outline-ph-for"
                                >
                                    Retour aux débats
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div
                            data-ui="status"
                            className="mt-[16px] flex items-center justify-end gap-4 text-[14px] leading-[20px] text-ph-ink-soft lg:mt-[19px] lg:text-[15px] lg:leading-[21px]"
                        >
                            {status === "ONGOING" ? (
                                <button
                                    type="button"
                                    aria-label="Donner mon avis sur ce direct"
                                    onClick={onOpenOpinion}
                                    className="inline-flex items-center gap-1.5 font-bold text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for"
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

            <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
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
                    <DialogTitle className="pr-10 text-[20px] font-bold leading-[26px] tracking-[-0.01em]">
                        Contexte du direct
                    </DialogTitle>
                    <div className="flex flex-col gap-1">
                        <p className="text-[15px] font-semibold leading-[22px] text-ph-ink">
                            {statusLabel(status)}
                        </p>
                        {details?.description ? (
                            <p className="text-[15px] leading-[22px] text-ph-ink-soft">
                                {details.description}
                            </p>
                        ) : null}
                    </div>
                    <div>
                        <h3 className="text-[14px] font-bold leading-[20px] text-ph-ink">
                            Les camps
                        </h3>
                        <ul className="mt-1.5 flex flex-col gap-1">
                            {debate.participants.map((participant) => (
                                <li
                                    key={participant.id}
                                    className="flex items-center gap-2 text-[15px] leading-[22px] text-ph-ink"
                                >
                                    <span
                                        aria-hidden="true"
                                        className={CAMP_DOT[participant.side]}
                                    />
                                    {participant.username}
                                    <span className="text-ph-ink-soft">
                                        — {CAMP_LABEL[participant.side]}
                                    </span>
                                </li>
                            ))}
                            {free ? (
                                <li className="flex items-center gap-2 text-[15px] leading-[22px] text-ph-ink-soft">
                                    <span
                                        aria-hidden="true"
                                        className={CAMP_DOT[free]}
                                    />
                                    Place libre
                                    <span>— {CAMP_LABEL[free]}</span>
                                </li>
                            ) : null}
                        </ul>
                    </div>
                    {hasRules ? (
                        <div>
                            <h3 className="text-[14px] font-bold leading-[20px] text-ph-ink">
                                Les règles
                            </h3>
                            <ul className="mt-1.5 flex flex-col gap-1 text-[15px] leading-[22px] text-ph-ink">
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
