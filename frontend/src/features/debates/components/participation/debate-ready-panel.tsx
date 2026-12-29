"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Translator } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import { setReadyAction } from "../../actions/set-ready";
import { speaker } from "../../model/active-turn";
import type { DebateDetails } from "../../model/debate-details";
import { responseTimeLabel } from "../../model/response-time";
import { DebateParticipants } from "../debate-participants";
import { LeaveDebateDialog } from "./leave-debate-dialog";

function readinessMessage(
    t: Translator,
    mine: boolean | undefined,
    otherReady: boolean,
    opponent: string,
    seconds: number,
) {
    const time = t("room.time", { duration: responseTimeLabel(seconds, t) });
    if (mine === undefined)
        return {
            title: t("participation.preparing"),
            description: t("participation.waitingForBoth"),
        };
    if (mine && otherReady)
        return {
            title: t("room.both"),
            description: t("room.begin", { time }),
        };
    if (mine)
        return {
            title: t("room.confirmed"),
            description: t("room.wait", { name: opponent, time }),
        };
    return {
        title: t("room.prompt"),
        description: otherReady
            ? t("room.otherReady", { name: opponent, time })
            : t("room.confirm", { time }),
    };
}

export function DebateReadyPanel({
    debate,
    viewerId,
    countdown,
    onReady,
}: {
    debate: DebateDetails;
    viewerId?: string;
    countdown: number;
    onReady: (id: string, ready: boolean) => void;
}) {
    const t = useTranslations();

    const { participants } = debate;
    const current = participants.find((person) => person.id === viewerId);
    const other = participants.find((person) => person.id !== viewerId);
    const readyBySide = Object.fromEntries(
        participants.map((person) => [
            person.side,
            countdown > 0 || person.isReady,
        ]),
    );
    const message =
        countdown > 0
            ? {
                  title: t("room.countdown", { count: countdown }),
                  description: t("room.first", {
                      member: current ? "yes" : "no",
                      name: speaker(debate)?.username ?? t("room.for"),
                  }),
              }
            : readinessMessage(
                  t,
                  current?.isReady,
                  other?.isReady ?? false,
                  other?.username ?? t("room.other"),
                  debate.format.turnTimeLimitSeconds,
              );

    const { execute, isPending, result } = useAction(setReadyAction, {
        onSuccess: ({ input, data }) => {
            if (data?.success && viewerId) onReady(viewerId, input.ready);
        },
    });

    return (
        <section className="flex w-full flex-col items-center gap-7 bg-card px-6 pt-4.5 pb-6 text-center md:rounded-[24px] md:border md:px-9 md:pt-8.5 md:pb-9.25 lg:gap-8">
            <Link
                href={`/debates/${debate.id}`}
                prefetch={false}
                aria-label={t("room.back")}
                className="inline-flex items-center gap-2 rounded-md text-base leading-5.5 font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
                <Image
                    className="monochrome-icon"
                    src="/peithyra/icons/info.svg"
                    width={18}
                    height={18}
                    alt=""
                />{" "}
                {t("room.lobby")}
            </Link>
            <h1 className="w-full max-w-81.5 text-2xl leading-6.75 font-bold tracking-[-0.039em] text-balance wrap-anywhere md:max-w-180 md:text-[36px] md:leading-10">
                {debate.proposition}
            </h1>
            <DebateParticipants debate={debate} readiness={readyBySide} />
            <hr className="w-full max-w-81.5 border-muted md:max-w-178" />
            <div
                aria-live="polite"
                aria-atomic="true"
                className="flex w-full max-w-81.5 flex-col items-center gap-3 md:max-w-127.5"
            >
                <h2 className="font-heading text-[23px] leading-6.5 font-bold tracking-[-0.039em] text-balance md:text-[27px] md:leading-7.75">
                    {message.title}
                </h2>
                <p className="text-base leading-5.75 text-balance wrap-anywhere text-muted-foreground md:text-[17px] md:leading-6.5">
                    {message.description}
                </p>
            </div>
            {current && countdown === 0 && (
                <>
                    {(result.serverError || result.validationErrors) && (
                        <p role="alert" className="text-sm text-destructive">
                            {result.serverError ?? t("room.updateError")}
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
                            "h-10.5 w-full max-w-81.5 rounded-xl text-sm leading-5.25 font-semibold shadow-none md:h-11.5 md:text-[15px]",
                            current.isReady
                                ? "bg-card md:w-53"
                                : "border-0 md:w-49",
                        )}
                    >
                        {isPending
                            ? t("room.updating")
                            : current.isReady
                              ? t("room.unready")
                              : t("room.ready")}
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
