"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDebateSession } from "../../hooks/use-debate-session";
import { useTurnClock } from "../../hooks/use-turn-clock";
import { speaker } from "../../model/active-turn";
import type { DebateDetails } from "../../model/debate-details";
import type { DebateSummary } from "../../model/debate-summary";
import { hasFreeSeat } from "../../model/feed";
import { type DebateOpinion, EMPTY_OPINION } from "../../model/opinions";
import { MessageComposer } from "../chat/message-composer";
import { MessageThread } from "../chat/message-thread";
import { DebateParticipants } from "../debate-participants";
import { DebateReadyPanel } from "../participation/debate-ready-panel";
import { DebateFinale, FinalParticipants } from "./debate-finale";
import { DebateInvitation } from "./debate-invitation";
import { DebateResult } from "./debate-result";
import { DebateToolbar } from "./debate-toolbar";
import { OpinionDialog } from "./opinion-dialog";

type AgoraControls = {
    expanded: boolean;
    onToggleExpand: () => void;
    onChange: (debate: DebateDetails) => void;
    onReturn: () => void;
    opinion: DebateOpinion;
    onOpinionChange: (opinion: DebateOpinion) => void;
};
type Props = { viewerId?: string } & (
    | { details: DebateDetails; agora?: never; debate?: never }
    | {
          details: DebateDetails | null;
          agora: AgoraControls;
          debate: DebateSummary;
      }
);

const stage =
    "w-full mx-auto max-w-196.5 wrap-anywhere max-lg:flex-1 bg-card px-4.5 pb-5.5 pt-4.25 md:rounded-[24px] md:border md:px-6 lg:px-8.75 lg:pb-5.75 lg:pt-5.75";
const title =
    "font-heading text-balance mt-4 text-center text-[23px] font-bold leading-6.25 tracking-[-0.039em] text-foreground lg:mt-4.25 lg:text-[34px] lg:leading-9.25";

export function DebateViewer({ debate, details, viewerId, agora }: Props) {
    if (details)
        return (
            <Session
                key={details.id}
                initial={details}
                viewerId={viewerId}
                agora={agora}
            />
        );
    if (!debate) return null;
    return (
        <section data-ui="stage" className={stage}>
            {!hasFreeSeat(debate) && (
                <DebateToolbar
                    debate={debate}
                    details={null}
                    expanded={agora?.expanded}
                    onToggleExpand={agora?.onToggleExpand}
                />
            )}
            <h1 className={title}>{debate.proposition}</h1>
            <DebateParticipants debate={debate} />
            {hasFreeSeat(debate) && (
                <DebateInvitation debate={debate} details={null} />
            )}
        </section>
    );
}

function Session({
    initial,
    viewerId,
    agora,
}: {
    initial: DebateDetails;
    viewerId?: string;
    agora?: AgoraControls;
}) {
    const t = useTranslations();

    const router = useRouter();
    const session = useDebateSession(initial);
    const { debate, history } = session;
    const { seconds, deadline, countdown } = useTurnClock(
        debate,
        session.offset,
    );
    const { status, activeTurn, participants, id } = debate;
    const [opinionOpen, setOpinionOpen] = useState(false);
    const opinion = agora?.opinion ?? EMPTY_OPINION;
    const changed = useEffectEvent((next: DebateDetails) =>
        agora?.onChange(next),
    );
    const inRoom = !agora;
    useEffect(() => {
        if (debate !== initial) changed(debate);
    }, [debate, initial]);
    useEffect(() => {
        if (inRoom && status === "WAITING_FOR_OPPONENT")
            router.replace(`/debates/${id}`);
        if (inRoom && status === "CANCELED") router.replace("/agora");
    }, [status, router, id, inRoom]);

    const member = participants.some((p) => p.id === viewerId);
    const user = speaker(debate);
    const done = status === "DONE";
    const ongoing = status === "ONGOING";
    const [wasLive, setWasLive] = useState(ongoing);
    useEffect(() => {
        if (ongoing) setWasLive(true);
    }, [ongoing]);
    const finale = wasLive && done;
    function returnToDebates() {
        if (agora) agora.onReturn();
        else router.push("/agora");
    }
    const composing = ongoing && !!viewerId && user?.id === viewerId;
    const seat = hasFreeSeat(debate);

    if (status === "CANCELED")
        return (
            <p aria-live="polite" className="p-8 text-center">
                {t("debate.canceledBody")}
            </p>
        );
    if (
        (!agora && status === "WAITING_FOR_READY") ||
        (ongoing && countdown > 0)
    ) {
        return (
            <DebateReadyPanel
                debate={debate}
                viewerId={viewerId}
                countdown={countdown}
                onReady={session.ready}
            />
        );
    }
    return (
        <section
            data-ui="stage"
            className={cn(
                stage,
                !agora && "lg:mt-2.75",
                agora && ongoing && "max-lg:flex max-lg:flex-col",
            )}
        >
            {!seat && (
                <DebateToolbar
                    debate={debate}
                    details={debate}
                    finale={finale}
                    seconds={seconds}
                    expanded={agora?.expanded}
                    onToggleExpand={agora?.onToggleExpand}
                />
            )}
            <h1 data-ui="subject" className={title}>
                {debate.proposition}
            </h1>
            {finale ? (
                <FinalParticipants participants={participants} />
            ) : (
                <DebateParticipants debate={debate} compact={member || done} />
            )}
            {session.failed && (
                <p
                    role="alert"
                    className="mt-3 text-center text-sm text-muted-foreground"
                >
                    {t("viewer.refreshError")}{" "}
                    <button
                        className="underline"
                        type="button"
                        onClick={() => void session.reload()}
                    >
                        {t("common.retry")}
                    </button>
                </p>
            )}
            {seat ? (
                <DebateInvitation debate={debate} details={debate} />
            ) : (
                <>
                    <hr className="mt-3 border-muted lg:mt-5.75" />
                    {status === "WAITING_FOR_READY" && (
                        <div className="mt-4 text-center">
                            <p className="py-6 text-sm text-muted-foreground">
                                {t("participation.waitingForBoth")}
                            </p>
                            <Link
                                prefetch={false}
                                href={
                                    member
                                        ? `/debates/${id}/live`
                                        : `/debates/${id}`
                                }
                                className="inline-flex min-h-11 items-center rounded-[10px] border px-4 text-sm font-semibold hover:border-muted-foreground"
                            >
                                {member
                                    ? t("participation.enter")
                                    : t("viewer.detail")}
                            </Link>
                        </div>
                    )}
                    {(ongoing || done) && (
                        <MessageThread
                            session={session}
                            viewerId={viewerId}
                            composing={composing}
                            fillMobileSpace={!!agora && ongoing}
                        >
                            {finale && (
                                <DebateFinale
                                    participants={participants}
                                    viewerId={viewerId}
                                    onReturn={returnToDebates}
                                />
                            )}
                        </MessageThread>
                    )}
                    {done && (
                        <DebateResult
                            opinion={opinion}
                            onOpinionChange={(value) =>
                                agora?.onOpinionChange(value)
                            }
                            onReturn={finale ? undefined : returnToDebates}
                        />
                    )}
                    {composing &&
                    activeTurn &&
                    seconds !== null &&
                    deadline !== null ? (
                        <MessageComposer
                            key={`${activeTurn.turnNumber}-${activeTurn.interventionNumber}`}
                            debateId={id}
                            turn={activeTurn}
                            deadline={deadline}
                            offset={session.offset}
                            expired={!seconds}
                            onSent={() => {
                                if (!session.connected) history.refreshSoon();
                            }}
                            onHandover={() => void session.reload()}
                        />
                    ) : (
                        ongoing && (
                            <div
                                data-ui="status"
                                className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground lg:mt-4.75 lg:text-[15px] lg:leading-5.25"
                            >
                                <span
                                    className="flex min-w-0 items-center gap-2"
                                    aria-live="polite"
                                >
                                    {user && (
                                        <span
                                            aria-hidden
                                            className={cn(
                                                "size-2.25 flex-none",
                                                user.side === "FOR"
                                                    ? "rounded-full bg-camp-for-strong"
                                                    : "rounded-xs bg-camp-against-strong",
                                            )}
                                        />
                                    )}
                                    {seconds === 0
                                        ? t("viewer.passing")
                                        : user
                                          ? t("viewer.speaking", {
                                                name: user.username,
                                            })
                                          : t("viewer.waiting")}
                                </span>
                                {agora && !member && (
                                    <button
                                        type="button"
                                        aria-label={t("opinion.prompt")}
                                        onClick={() => setOpinionOpen(true)}
                                        className="inline-flex shrink-0 items-center gap-1.5 font-bold text-foreground"
                                    >
                                        <Image
                                            className="monochrome-icon"
                                            src="/peithyra/icons/lock.svg"
                                            width={15}
                                            height={15}
                                            alt=""
                                        />
                                        {t("opinion.mine")}
                                    </button>
                                )}
                            </div>
                        )
                    )}
                </>
            )}
            {ongoing && agora && !member && (
                <OpinionDialog
                    open={opinionOpen}
                    onOpenChange={setOpinionOpen}
                    proposition={debate.proposition}
                    opinion={opinion}
                    onSave={(choice) =>
                        agora.onOpinionChange({
                            ...opinion,
                            initial: opinion.initial ?? choice,
                        })
                    }
                    onErase={() => agora.onOpinionChange(EMPTY_OPINION)}
                />
            )}
        </section>
    );
}
