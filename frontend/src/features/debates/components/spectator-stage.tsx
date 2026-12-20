"use client";

import { Clock, Info, Lock, Maximize2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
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
import type { DebateStage } from "@/features/debates/model/types";
import { cn } from "@/lib/utils";
import { freeSide, hasFreeSeat } from "../model/feed";
import type { DebateOpinion, OpinionChoice } from "../model/opinions";
import { recallLabel } from "../model/opinions";
import {
    formatClock,
    formatDuration,
    progressPercent,
    remainingSeconds,
} from "../model/time";
import { MessageThread } from "./message-thread";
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

function pluralTours(count: number): string {
    return count === 1 ? "1 tour" : `${count} tours`;
}

/**
 * Scène du direct : état et tour, horloge, barre de temps, proposition,
 * duo en scène, fil des messages, puis ligne d'état — ou, en fin de débat,
 * le bloc « Et maintenant ? » à sa place (frame 10). Sans adversaire
 * (place libre), la scène devient une invitation (frame 06) : proposition,
 * duo avec « Place libre », description, règles réelles et appel à rejoindre.
 * En démonstration l'horloge reste figée sur l'instant injecté ; hors
 * démonstration, un intervalle d'une seconde ne tourne que si une échéance
 * existe, et la reprise d'onglet recalcule le temps restant.
 */
export function SpectatorStage({
    debate,
    stage,
    turns,
    timeZone,
    preview,
    nowIso,
    expanded,
    onToggleExpand,
    opinion,
    onOpenOpinion,
    onSetFinal,
    onReturn,
}: {
    debate: DebateSummary;
    stage: DebateStage | null;
    turns: [number, number] | null;
    timeZone: string;
    preview: boolean;
    nowIso: string;
    expanded: boolean;
    onToggleExpand: () => void;
    opinion: DebateOpinion;
    onOpenOpinion: () => void;
    onSetFinal: (choice: OpinionChoice) => void;
    onReturn: () => void;
}) {
    const status = stage?.status ?? debate.status;
    const deadlineIso = stage?.deadlineIso ?? null;
    const duration = stage?.format.turnTimeLimitSeconds ?? 0;
    const [nowMs, setNowMs] = useState(() => Date.parse(nowIso));
    const [infoOpen, setInfoOpen] = useState(false);

    useEffect(() => {
        if (preview || !deadlineIso) return;
        const timer = setInterval(() => setNowMs(Date.now()), 1000);
        const onVisibility = () => {
            if (document.visibilityState === "visible") setNowMs(Date.now());
        };
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [preview, deadlineIso]);

    const isSeat = hasFreeSeat(debate);
    const free = freeSide(debate);
    const occupant = free
        ? debate.participants.find((p) => p.side !== free)
        : undefined;

    const remaining =
        deadlineIso && duration > 0
            ? remainingSeconds(deadlineIso, duration, nowMs)
            : null;
    const percent =
        remaining !== null ? progressPercent(remaining, duration) : null;
    const speaker = stage?.speakerId
        ? debate.participants.find((p) => p.id === stage.speakerId)
        : undefined;
    const forSide = debate.participants.find((p) => p.side === "FOR");
    const againstSide = debate.participants.find((p) => p.side === "AGAINST");
    const speakerSide = speaker?.side ?? "FOR";
    const barClass =
        speakerSide === "AGAINST" ? "bg-ph-against-strong" : "bg-ph-for-strong";
    const dotClass =
        speakerSide === "AGAINST" ? "bg-ph-against-strong" : "bg-ph-for-strong";
    const played = turns ? Math.max(turns[0], turns[1]) : null;
    const done = status === "DONE";
    // Les règles ne s'affichent que si le format est réel : l'état générique
    // d'un sujet sans direct porte un format à zéro.
    const hasRules =
        stage?.format != null &&
        stage.format.numberOfTurns > 0 &&
        stage.format.turnTimeLimitSeconds > 0;

    return (
        <section
            data-ui="stage"
            className="[overflow-wrap:anywhere] max-lg:flex-1 rounded-none border-0 bg-ph-surface px-[18px] pb-[18px] pt-[18px] md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9 lg:pb-[26px] lg:pt-6"
        >
            {isSeat ? (
                <>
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
                                    free === "FOR"
                                        ? "text-ph-ink-soft"
                                        : "text-ph-ink",
                                )}
                            >
                                {forSide?.username ??
                                    (free === "FOR"
                                        ? "Place libre"
                                        : "Participant")}
                            </p>
                            <p className="mt-1 text-[14px] font-semibold leading-[20px] text-ph-for lg:text-[16px] lg:leading-[22px]">
                                {CAMP_LABEL.FOR}
                            </p>
                        </div>
                        {/* biome-ignore lint/performance/noImgElement: image locale statique (public/peithyra/replique.webp), dimensions fixes ; géométrie mesurée et validée aux étapes A–C (design/retour-ui/), la conversion next/image la modifierait */}
                        <img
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

                    {stage?.description ? (
                        <p className="mx-auto mt-[16px] max-w-[560px] text-center text-[15px] leading-[22px] text-ph-ink-soft lg:mt-[23px] lg:text-[16px] lg:leading-[24px]">
                            {stage.description}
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
                                        {stage.format.numberOfTurns}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[14px] leading-[20px] text-ph-ink-soft">
                                        Temps par réponse
                                    </p>
                                    <p className="mt-1 text-[16px] font-bold leading-[22px] text-ph-ink lg:text-[18px] lg:leading-[24px]">
                                        {formatDuration(
                                            stage.format.turnTimeLimitSeconds,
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
                                {preview ? (
                                    <button
                                        type="button"
                                        aria-disabled="true"
                                        className="mt-[16px] inline-flex min-h-[44px] items-center rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white"
                                    >
                                        Voir la proposition
                                    </button>
                                ) : (
                                    <Link
                                        href={`/debates/${debate.id}`}
                                        className="mt-[16px] inline-flex min-h-[44px] items-center rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white hover:bg-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                                    >
                                        Voir la proposition
                                    </Link>
                                )}
                            </div>
                        </>
                    ) : null}
                </>
            ) : (
                <>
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
                        {turns && status === "ONGOING" ? (
                            <span className="flex items-center gap-1.5 font-medium text-ph-ink-soft">
                                <span aria-hidden="true">·</span>
                                <span className="hidden min-[320px]:inline">
                                    Tour {turns[0]} sur {turns[1]}
                                </span>
                                <span
                                    aria-hidden="true"
                                    className="min-[320px]:hidden"
                                >
                                    {turns[0]}/{turns[1]}
                                </span>
                                <span className="sr-only">
                                    Tour {turns[0]} sur {turns[1]}
                                </span>
                            </span>
                        ) : null}
                        {turns && status !== "ONGOING" && played !== null ? (
                            <span className="flex items-center gap-1.5 font-medium text-ph-ink-soft">
                                <span aria-hidden="true">·</span>
                                <span>{pluralTours(played)}</span>
                            </span>
                        ) : null}
                        <span className="ml-auto flex items-center gap-1">
                            {remaining !== null ? (
                                <>
                                    <Clock
                                        aria-hidden="true"
                                        className="h-4 w-4 text-ph-ink"
                                    />
                                    <span className="sr-only">
                                        Temps restant :{" "}
                                    </span>
                                    <span className="ph-numeric font-bold text-ph-ink">
                                        {formatClock(remaining)}
                                    </span>
                                </>
                            ) : null}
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
                                <Maximize2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            </button>
                        </span>
                    </div>

                    {percent !== null ? (
                        <div
                            data-ui="progress"
                            className="mt-[8px] h-[4px] w-full overflow-hidden rounded-full bg-ph-line-soft lg:mt-[12px]"
                        >
                            <div
                                className={cn("h-full rounded-full", barClass)}
                                style={{ width: `${percent * 100}%` }}
                            />
                        </div>
                    ) : null}

                    <h1
                        data-ui="subject"
                        className="ph-display mt-[16px] text-center text-[23px] font-bold leading-[25px] tracking-[-0.039em] text-ph-ink lg:mt-[19px] lg:text-[34px] lg:leading-[37px]"
                    >
                        {debate.proposition}
                    </h1>

                    <div className="mt-[16px] flex items-center justify-center gap-[8px] lg:gap-[23px]">
                        <div className="min-w-0 text-right [overflow-wrap:anywhere]">
                            <p className="ph-display text-[16px] font-bold leading-[18px] text-ph-ink lg:text-[22px] lg:leading-[25px]">
                                {forSide?.username ?? "Participant"}
                            </p>
                            <p className="mt-1 text-[14px] font-semibold leading-[20px] text-ph-for lg:text-[16px] lg:leading-[22px]">
                                {CAMP_LABEL.FOR}
                            </p>
                        </div>
                        {/* biome-ignore lint/performance/noImgElement: image locale statique (public/peithyra/replique.webp), dimensions fixes ; géométrie mesurée et validée aux étapes A–C (design/retour-ui/), la conversion next/image la modifierait */}
                        <img
                            data-ui="duo"
                            src="/peithyra/replique.webp"
                            alt=""
                            width={192}
                            height={108}
                            className="h-[70px] w-[124px] flex-none lg:h-[108px] lg:w-[192px]"
                        />
                        <div className="min-w-0 text-left [overflow-wrap:anywhere]">
                            <p className="ph-display text-[16px] font-bold leading-[18px] text-ph-ink lg:text-[22px] lg:leading-[25px]">
                                {againstSide?.username ?? "Participant"}
                            </p>
                            <p className="mt-1 text-[14px] font-semibold leading-[20px] text-ph-against lg:text-[16px] lg:leading-[22px]">
                                {CAMP_LABEL.AGAINST}
                            </p>
                        </div>
                    </div>

                    <div
                        aria-hidden="true"
                        className="mt-[12px] border-t border-ph-line-soft lg:mt-[23px]"
                    />

                    {!preview &&
                    !stage?.messages.length &&
                    stage?.description ? (
                        <p className="mx-auto mt-5 max-w-[560px] text-center text-base leading-6 text-ph-ink">
                            {stage.description}
                        </p>
                    ) : null}
                    <MessageThread
                        debateId={debate.id}
                        messages={stage?.messages ?? []}
                        participants={debate.participants}
                        timeZone={timeZone}
                        interactive={preview}
                        reactionPalette={stage?.reactionPalette ?? []}
                        archive={done}
                        // Mode réel : le détail du sujet ne fournit pas de
                        // messages. Un débat terminé signale l'absence
                        // d'arguments ; hors direct, la fiche reste accessible
                        // (ARCHITECTURE.md « rendu provisoire »).
                        emptyLabel={
                            !preview && done
                                ? "Les arguments de ce débat ne sont pas disponibles."
                                : undefined
                        }
                        className="mt-[15px]"
                    />

                    {!preview && !done ? (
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
                            className="mt-[16px] flex items-center justify-between gap-4 text-[14px] leading-[20px] text-ph-ink-soft lg:mt-[19px] lg:text-[15px] lg:leading-[21px]"
                        >
                            {stage?.typing && speaker ? (
                                <p className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "h-2 w-2 rounded-full",
                                            dotClass,
                                        )}
                                    />
                                    {speaker.username} rédige sa réponse…
                                </p>
                            ) : (
                                <span />
                            )}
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
                        {stage?.description ? (
                            <p className="text-[15px] leading-[22px] text-ph-ink-soft">
                                {stage.description}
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
                                    Nombre de tours :{" "}
                                    {stage.format.numberOfTurns}
                                </li>
                                <li>
                                    Temps par réponse :{" "}
                                    {formatDuration(
                                        stage.format.turnTimeLimitSeconds,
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
