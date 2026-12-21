import type { DebateDetails } from "../../model/debate-details";
import { DebateParticipants } from "../debate-participants";
import { DebateRules } from "../debate-rules";
import { DebateParticipation } from "./debate-participation";

export function DebateProposal({
    debate,
    viewerId,
}: {
    debate: DebateDetails;
    viewerId?: string;
}) {
    return (
        <section className="flex w-full flex-col items-center gap-5 bg-card px-6 pt-[18px] pb-6 text-center wrap-anywhere md:gap-[25px] md:rounded-[24px] md:border md:px-9 md:pt-[35px] md:pb-9">
            <h1 className="w-full max-w-[326px] text-2xl leading-[27px] font-bold tracking-[-0.039em] text-balance md:max-w-[720px] md:text-[36px] md:leading-10">
                {debate.proposition}
            </h1>
            {debate.description && (
                <p className="w-full max-w-[326px] text-base leading-[23px] text-muted-foreground whitespace-pre-line md:max-w-[670px] md:text-[17px] md:leading-[26px]">
                    {debate.description}
                </p>
            )}
            <DebateParticipants debate={debate} large />
            <hr className="w-full max-w-[326px] border-muted md:max-w-[712px]" />
            <DebateRules format={debate.format} />
            <hr className="w-full max-w-[326px] border-muted md:max-w-[712px]" />
            <DebateParticipation debate={debate} viewerId={viewerId} />
            <p className="max-w-[326px] text-sm leading-5 font-medium text-muted-foreground md:max-w-[712px]">
                Discute les idées et respecte ton interlocuteur.
            </p>
        </section>
    );
}
