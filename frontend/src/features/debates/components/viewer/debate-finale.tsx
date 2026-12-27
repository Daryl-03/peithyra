import { cn } from "@/lib/utils";
import type { ParticipantDetails } from "../../model/debate-details";
import { sideLabels } from "../../model/debate-side";
import styles from "./debate-finale.module.css";

export function FinalParticipants({
    participants,
}: {
    participants: ParticipantDetails[];
}) {
    return (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[15px] leading-5 lg:text-base">
            {(["FOR", "AGAINST"] as const).map((side) => {
                const person = participants.find((p) => p.side === side);
                if (!person) return null;
                return (
                    <div
                        key={side}
                        className="flex min-w-0 items-center gap-1.5"
                    >
                        <span
                            aria-hidden
                            className={cn(
                                "size-2.25 shrink-0",
                                side === "FOR"
                                    ? "rounded-full bg-camp-for-strong"
                                    : "rounded-xs bg-camp-against-strong",
                            )}
                        />
                        <strong className="min-w-0">{person.username}</strong>
                        <span className="shrink-0 text-sm text-muted-foreground">
                            {sideLabels[side]}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

export function DebateFinale({
    participants,
    viewerId,
    onReturn,
}: {
    participants: ParticipantDetails[];
    viewerId?: string;
    onReturn: () => void;
}) {
    const member = participants.some((p) => p.id === viewerId);
    const opponent = participants.find((p) => p.id !== viewerId);
    const supporting = participants.find((p) => p.side === "FOR");
    const opposing = participants.find((p) => p.side === "AGAINST");
    const thanks = member
        ? opponent
            ? `Merci d’avoir débattu avec ${opponent.username}.`
            : "Merci d’avoir débattu."
        : supporting && opposing
          ? `Merci d’avoir suivi l’échange entre ${supporting.username} et ${opposing.username}.`
          : "Merci d’avoir suivi l’échange.";
    return (
        <section className="shrink-0 pt-4 text-center">
            <div className={styles.salute} aria-hidden />
            <div aria-live="polite" aria-atomic="true">
                <h2 className="font-heading text-[25px] leading-7 font-bold tracking-[-0.039em] lg:text-[30px] lg:leading-8.25">
                    Le débat est terminé !
                </h2>
                <p className="mt-1.25 text-balance text-[15px] leading-5.5 text-muted-foreground lg:text-base">
                    {thanks}
                </p>
            </div>
            <button
                type="button"
                onClick={onReturn}
                className="mt-5.5 min-h-11 rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring lg:text-[15px]"
            >
                {member ? "Retour à l’agora" : "Voir les autres débats"}
            </button>
        </section>
    );
}
