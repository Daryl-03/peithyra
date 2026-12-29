"use client";
import { useTranslations } from "next-intl";
import { useAction } from "next-safe-action/hooks";
import { type ReactNode, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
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
    const t = useTranslations();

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
                title={t("participation.waiting")}
                description={t("participation.auto")}
            >
                <Button
                    className={actionClass}
                    disabled={refreshing}
                    onClick={() => startTransition(onRefresh)}
                >
                    {refreshing ? t("common.refreshing") : t("common.refresh")}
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
                            ? t("participation.against")
                            : t("participation.support")
                    }
                    description={t("participation.starts")}
                >
                    <Button
                        className={actionClass}
                        disabled={isPending}
                        onClick={() => execute({ debateId: id, side })}
                    >
                        {isPending
                            ? t("participation.joining")
                            : t("participation.join")}
                    </Button>
                </Invitation>
                {(result.serverError || result.validationErrors) && (
                    <p role="alert" className="text-sm text-destructive">
                        {result.serverError ?? t("participation.failed")}
                    </p>
                )}
            </>
        );
    }

    if (status === "WAITING_FOR_READY" && participant) {
        return (
            <Invitation
                title={t("participation.partner")}
                description={t("participation.confirm")}
            >
                <Link
                    prefetch={false}
                    href={`/debates/${id}/live`}
                    className={buttonVariants({ className: actionClass })}
                >
                    {t("participation.enter")}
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
                        ? t("participation.enter")
                        : t("participation.watch")
                    : t("participation.review")}
            </Link>
        );
    }

    return (
        <Invitation
            title={t("participation.preparing")}
            description={t("participation.waitingForBoth")}
        />
    );
}
