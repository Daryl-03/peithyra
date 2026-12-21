"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { type ReactNode, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { joinDebate } from "../../actions/join-debate";
import type { DebateDetails } from "../../model/debate-details";
import { freeSide } from "../../model/feed";
import { LeaveDebateDialog } from "./leave-debate-dialog";

const actionClass =
    "h-[42px] w-full rounded-xl border-0 px-3 text-sm leading-[21px] font-semibold md:h-[46px] md:w-auto md:min-w-[172px] md:px-[18px] md:text-[15px]";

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
            <div className="flex w-full max-w-[300px] flex-col gap-2 md:max-w-[712px]">
                <h2 className="font-heading text-[21px] leading-6 font-bold tracking-[-0.039em] md:text-[25px] md:leading-[29px]">
                    {title}
                </h2>
                <p className="text-[15px] leading-[22px] text-muted-foreground md:text-base md:leading-[22px]">
                    {description}
                </p>
            </div>
            {children && (
                <div className="flex w-full max-w-[326px] flex-col items-center justify-center gap-[18px] md:max-w-full md:flex-row md:gap-4">
                    {children}
                </div>
            )}
        </>
    );
}

export function DebateParticipation({
    debate,
    viewerId,
}: {
    debate: DebateDetails;
    viewerId?: string;
}) {
    const { id, status, participants, creatorId } = debate;
    const participant = participants.some((person) => person.id === viewerId);
    const side = freeSide(debate);
    const router = useRouter();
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
                description="Actualise la fiche pour voir si quelqu’un a rejoint l’autre camp."
            >
                <Button
                    className={actionClass}
                    disabled={refreshing}
                    onClick={() => startTransition(() => router.refresh())}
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
                href={`/agora?debate=${id}`}
                className={buttonVariants({ className: actionClass })}
            >
                {status === "ONGOING"
                    ? "Voir le direct"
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
