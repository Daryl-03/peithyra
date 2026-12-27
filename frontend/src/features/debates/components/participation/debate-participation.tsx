"use client";

import Link from "next/link";
import { useAction } from "next-safe-action/hooks";
import { type ReactNode, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { joinDebate } from "../../actions/join-debate";
import type { DebateDetails } from "../../model/debate-details";
import { freeSide } from "../../model/feed";
import { LeaveDebateDialog } from "./leave-debate-dialog";

const actionClass =
    "h-10.5 w-full rounded-xl border-0 px-3 text-sm leading-5.25 font-semibold md:h-11.5 md:w-auto md:min-w-43 md:px-4.5 md:text-[15px]";

function Invitation({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children?: ReactNode;
}) {
    return (
        <>
            <div className="flex w-full max-w-75 flex-col gap-2 md:max-w-178">
                <h2 className="font-heading text-[21px] leading-6 font-bold tracking-[-0.039em] md:text-[25px] md:leading-7.25">
                    {title}
                </h2>
                <p className="text-[15px] leading-5.5 text-muted-foreground md:text-base md:leading-5.5">
                    {description}
                </p>
            </div>
            {children && (
                <div className="flex w-full max-w-81.5 flex-col items-center justify-center gap-4.5 md:max-w-full md:flex-row md:gap-4">
                    {children}
                </div>
            )}
        </>
    );
}

export function DebateParticipation({
    debate,
    viewerId,
    onRefresh,
}: {
    debate: DebateDetails;
    viewerId?: string;
    onRefresh: () => Promise<void>;
}) {
    const { id, status, participants, creatorId } = debate;
    const participant = participants.some((person) => person.id === viewerId);
    const side = freeSide(debate);
    const [refreshing, startTransition] = useTransition();
    const { execute, isPending, result } = useAction(joinDebate);
    const leave = (
        <LeaveDebateDialog
            debateId={id}
            creator={viewerId === creatorId}
            disabled={refreshing}
        />
    );

    if (status === "WAITING_FOR_OPPONENT" && participant) {
        return (
            <Invitation
                title="En attente d’un adversaire"
                description="La fiche se mettra à jour dès qu’une personne rejoindra l’autre camp."
            >
                <Button
                    className={actionClass}
                    disabled={refreshing}
                    onClick={() => startTransition(onRefresh)}
                >
                    {refreshing ? "Actualisation…" : "Actualiser"}
                </Button>
                {leave}
            </Invitation>
        );
    }

    if (side) {
        return (
            <>
                <Invitation
                    title={
                        side === "AGAINST"
                            ? "Tu souhaites contester cette idée ?"
                            : "Tu souhaites défendre cette idée ?"
                    }
                    description="Le débat commence une fois les deux participants prêts."
                >
                    <Button
                        className={actionClass}
                        disabled={isPending}
                        onClick={() => execute({ debateId: id, side })}
                    >
                        {isPending
                            ? "Connexion au débat…"
                            : "Rejoindre le débat"}
                    </Button>
                </Invitation>
                {(result.serverError || result.validationErrors) && (
                    <p role="alert" className="text-sm text-destructive">
                        {result.serverError ??
                            "Impossible de rejoindre le débat. Réessaie."}
                    </p>
                )}
            </>
        );
    }

    if (status === "WAITING_FOR_READY" && participant) {
        return (
            <Invitation
                title="Ton partenaire est là."
                description="Entre dans la salle pour confirmer ta présence."
            >
                <Link
                    prefetch={false}
                    href={`/debates/${id}/live`}
                    className={buttonVariants({ className: actionClass })}
                >
                    Entrer dans la salle
                </Link>
                {leave}
            </Invitation>
        );
    }

    if (status === "ONGOING" || status === "DONE") {
        return (
            <Link
                prefetch={false}
                href={
                    participant && status === "ONGOING"
                        ? `/debates/${id}/live`
                        : `/agora?debate=${id}`
                }
                className={buttonVariants({ className: actionClass })}
            >
                {status === "ONGOING"
                    ? participant
                        ? "Entrer dans la salle"
                        : "Voir le direct"
                    : "Voir le débat terminé"}
            </Link>
        );
    }

    return (
        <Invitation
            title="Le débat se prépare"
            description="Le débat commencera quand les deux participants seront prêts."
        />
    );
}
