"use client";

import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { SetReadyActionResult } from "../../actions/set-ready";
import { useDebateEvents } from "../../hooks/use-debate-events";
import type { ParticipantDetails } from "../../model/debate-details";

type DebateReadyPanelProps = {
    participants: ParticipantDetails[];
    currentParticipant?: ParticipantDetails;
    debateId: string;
    setReadyAction: (ready: boolean) => Promise<SetReadyActionResult>;
};

export function DebateReadyPanel({
    participants,
    currentParticipant,
    debateId,
    setReadyAction,
}: DebateReadyPanelProps) {
    const router = useRouter();
    const [isPending, setIsPending] = useState(false);

    useDebateEvents(debateId);

    async function handleReadyToggle() {
        if (!currentParticipant || isPending) return;
        setIsPending(true);
        try {
            const result = await setReadyAction(!currentParticipant.isReady);
            if (result?.serverError) {
                toast.error(result.serverError);
                return;
            }
            if (result?.validationErrors || !result?.data?.success) {
                toast.error("Impossible de modifier votre état. Réessayez.");
                return;
            }
            toast.success("Vous êtes maintenant prêt.");
            router.refresh();
        } catch {
            toast.error("Impossible de modifier votre état. Réessayez.");
        } finally {
            setIsPending(false);
        }
    }

    return (
        <section className="mx-auto w-3xl">
            <div className="flex bg-card p-8 shadow-md rounded-md flex-col gap-3 items-center">
                <Clock />
                <p className="text-sm text-muted-foreground">
                    Le débat commencera dès que les deux participants seront
                    prêts.
                </p>
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center sm:gap-6">
                    {participants.map((participant) => (
                        <div
                            key={participant.id}
                            className="flex items-center gap-2 rounded-md border px-4 py-3 text-sm"
                        >
                            <span
                                aria-hidden="true"
                                className={`size-2 shrink-0 rounded-full ${participant.isReady ? "bg-status-ready" : "bg-muted-foreground"}`}
                            />
                            <span className="font-medium">
                                {participant.username}
                            </span>
                            <span className="text-muted-foreground">
                                {participant.isReady ? "Prêt" : "Pas prêt"}
                            </span>
                        </div>
                    ))}
                </div>
                {currentParticipant && (
                    <Button
                        onClick={handleReadyToggle}
                        disabled={isPending}
                        type="button"
                        variant={
                            currentParticipant.isReady ? "outline" : "default"
                        }
                        aria-pressed={currentParticipant.isReady}
                        className="mt-2"
                    >
                        {isPending
                            ? "Mise à jour…"
                            : currentParticipant.isReady
                              ? "Je ne suis plus prêt"
                              : "Je suis prêt"}
                    </Button>
                )}
            </div>
        </section>
    );
}
