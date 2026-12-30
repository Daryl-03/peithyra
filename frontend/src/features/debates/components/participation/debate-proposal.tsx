"use client";
import { useTranslations } from "next-intl";
import { useDebateSession } from "../../hooks/use-debate-session";
import type { DebateDetails } from "../../model/debate-details";
import { DebateParticipants } from "../debate-participants";
import { DebateRules } from "../debate-rules";
import { DebateParticipation } from "./debate-participation";

export function DebateProposal({
    debate: initial,
    viewerId,
}: {
    debate: DebateDetails;
    viewerId?: string;
}) {
    const t = useTranslations();

    const { debate, reload, failed } = useDebateSession(initial, false);
    if (debate.status === "CANCELED")
        return (
            <p aria-live="polite" className="py-8">
                {t("debate.canceledBody")}
            </p>
        );
    return (
        <section className="flex w-full flex-col items-center gap-5 bg-card px-6 pt-4.5 pb-6 text-center wrap-anywhere md:gap-6.25 md:rounded-[24px] md:border md:px-9 md:pt-8.75 md:pb-9">
            <h1 className="w-full max-w-81.5 text-2xl leading-6.75 font-bold tracking-[-0.039em] text-balance md:max-w-180 md:text-[36px] md:leading-10">
                {debate.proposition}
            </h1>
            {debate.description && (
                <p className="w-full max-w-81.5 text-base leading-5.75 text-muted-foreground whitespace-pre-line md:max-w-167.5 md:text-[17px] md:leading-6.5">
                    {debate.description}
                </p>
            )}
            <DebateParticipants debate={debate} large />
            <hr className="w-full max-w-81.5 border-muted md:max-w-178" />
            <DebateRules format={debate.format} />
            <hr className="w-full max-w-81.5 border-muted md:max-w-178" />
            <DebateParticipation
                debate={debate}
                viewerId={viewerId}
                onRefresh={reload}
            />
            {failed && (
                <p role="alert" className="text-sm text-destructive">
                    {t("participation.refreshError")}
                </p>
            )}
            <p className="max-w-81.5 text-sm leading-5 font-medium text-muted-foreground md:max-w-178">
                {t("participation.respect")}
            </p>
        </section>
    );
}
