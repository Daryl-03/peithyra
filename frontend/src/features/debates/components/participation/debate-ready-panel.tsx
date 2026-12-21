"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setReadyAction } from "../../actions/set-ready";
import { useDebateEvents } from "../../hooks/use-debate-events";
import type { DebateDetails } from "../../model/debate-details";
import { responseTimeLabel } from "../../model/response-time";
import { DebateParticipants } from "../debate-participants";
import { LeaveDebateDialog } from "./leave-debate-dialog";

function readinessMessage(
    mine: boolean | undefined,
    otherReady: boolean,
    opponent: string,
    seconds: number,
) {
    const duration = `Chacun aura ${responseTimeLabel(seconds)} pour écrire son argument à chaque tour.`;
    if (mine === undefined)
        return {
            title: "Le débat se prépare",
            description:
                "Le débat commencera dès que les deux participants seront prêts.",
        };
    if (mine && otherReady)
        return {
            title: "Vous êtes prêts tous les deux",
            description: `Le débat peut commencer. ${duration}`,
        };
    if (mine)
        return {
            title: "Ta présence est confirmée",
            description: `Il ne manque plus que la confirmation de ${opponent}. ${duration}`,
        };
    return {
        title: "Prêt à commencer ?",
        description: otherReady
            ? `${opponent} a confirmé sa présence. ${duration}`
            : `Confirme ta présence pour commencer le débat. ${duration}`,
    };
}

export function DebateReadyPanel({
    debate,
    viewerId,
}: {
    debate: DebateDetails;
    viewerId: string;
}) {
    const router = useRouter();
    const [participants, setParticipants] = useState(debate.participants);
    useEffect(() => {
        setParticipants(debate.participants);
    }, [debate.participants]);

    const current = participants.find((person) => person.id === viewerId);
    const other = participants.find((person) => person.id !== viewerId);
    const readyBySide = Object.fromEntries(
        participants.map((person) => [person.side, person.isReady]),
    );
    const message = readinessMessage(
        current?.isReady,
        other?.isReady ?? false,
        other?.username ?? "l’autre personne",
        debate.format.turnTimeLimitSeconds,
    );

    function updateReady(id: string, ready: boolean) {
        setParticipants((rows) =>
            rows.map((person) =>
                person.id === id ? { ...person, isReady: ready } : person,
            ),
        );
    }

    useDebateEvents(debate.id, updateReady);
    const { execute, isPending, result } = useAction(setReadyAction, {
        onSuccess: ({ input, data }) => {
            if (data?.success) {
                updateReady(viewerId, input.ready);
                router.refresh();
            }
        },
    });

    return (
        <section className="flex w-full flex-col items-center gap-7 bg-card px-6 pt-[18px] pb-6 text-center md:rounded-[24px] md:border md:px-9 md:pt-[34px] md:pb-[37px] lg:gap-8">
            <Link
                href={`/debates/${debate.id}`}
                prefetch={false}
                aria-label="Salle d’attente, retour à la proposition"
                className="inline-flex items-center gap-2 rounded-md text-base leading-[22px] font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Image
                    src="/peithyra/icons/info.svg"
                    width={18}
                    height={18}
                    alt=""
                />{" "}
                Salle d’attente
            </Link>
            <h1 className="w-full max-w-[326px] text-2xl leading-[27px] font-bold tracking-[-0.039em] text-balance wrap-anywhere md:max-w-[720px] md:text-[36px] md:leading-10">
                {debate.proposition}
            </h1>
            <DebateParticipants debate={debate} readiness={readyBySide} />
            <hr className="w-full max-w-[326px] border-muted md:max-w-[712px]" />
            <div
                aria-live="polite"
                aria-atomic="true"
                className="flex w-full max-w-[326px] flex-col items-center gap-3 md:max-w-[510px]"
            >
                <h2 className="font-heading text-[23px] leading-[26px] font-bold tracking-[-0.039em] text-balance md:text-[27px] md:leading-[31px]">
                    {message.title}
                </h2>
                <p className="text-base leading-[23px] text-balance wrap-anywhere text-muted-foreground md:text-[17px] md:leading-[26px]">
                    {message.description}
                </p>
            </div>
            {current && (
                <>
                    {(result.serverError || result.validationErrors) && (
                        <p role="alert" className="text-sm text-destructive">
                            {result.serverError ??
                                "Impossible de modifier ton état. Réessaie."}
                        </p>
                    )}
                    <Button
                        type="button"
                        disabled={isPending}
                        aria-pressed={current.isReady}
                        variant={current.isReady ? "outline" : "default"}
                        onClick={() =>
                            execute({
                                debateId: debate.id,
                                ready: !current.isReady,
                            })
                        }
                        className={cn(
                            "h-[42px] w-full max-w-[326px] rounded-xl text-sm leading-[21px] font-semibold shadow-none md:h-[46px] md:text-[15px]",
                            current.isReady
                                ? "bg-card md:w-[212px]"
                                : "border-0 md:w-[196px]",
                        )}
                    >
                        {isPending
                            ? "Mise à jour…"
                            : current.isReady
                              ? "Je ne suis plus prêt"
                              : "Je suis prêt"}
                    </Button>
                    <LeaveDebateDialog
                        debateId={debate.id}
                        creator={viewerId === debate.creatorId}
                        disabled={isPending}
                    />
                </>
            )}
        </section>
    );
}
