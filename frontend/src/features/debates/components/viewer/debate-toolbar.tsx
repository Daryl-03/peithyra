import { Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DebateDetails } from "../../model/debate-details";
import type { DebateStatus, DebateSummary } from "../../model/debate-summary";
import { DebateInfoDialog } from "./debate-info-dialog";

const statusLabels: Record<DebateStatus, string> = {
    ONGOING: "En direct",
    WAITING_FOR_OPPONENT: "En attente d'un adversaire",
    WAITING_FOR_READY: "En préparation",
    DONE: "Débat terminé",
    CANCELED: "Annulé",
};
function statusDotClass(status: DebateStatus): string {
    if (status === "ONGOING") return "bg-status-ongoing";
    if (status === "WAITING_FOR_READY") return "bg-status-ready";
    return "bg-muted-foreground";
}

export function DebateToolbar({
    debate,
    details,
    expanded,
    onToggleExpand,
}: {
    debate: DebateSummary;
    details: DebateDetails | null;
    expanded: boolean;
    onToggleExpand: () => void;
}) {
    const { status } = debate;
    return (
        <div className="flex h-6 items-center gap-2 text-[14px] leading-5 lg:text-[15px] lg:leading-5.25">
            <span
                aria-hidden="true"
                className={cn(
                    "h-2.25 w-2.25 flex-none rounded-full",
                    statusDotClass(status),
                )}
            />
            <span className="font-bold text-foreground">
                {statusLabels[status]}
            </span>
            <span className="ml-auto flex items-center gap-1">
                <DebateInfoDialog
                    debate={debate}
                    details={details}
                    statusLabel={statusLabels[status]}
                />
                <button
                    type="button"
                    aria-pressed={expanded}
                    aria-label={
                        expanded ? "Réduire le débat" : "Agrandir le débat"
                    }
                    onClick={onToggleExpand}
                    className="hidden h-6 w-6 place-items-center rounded-lg text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring lg:grid"
                >
                    <Maximize2 aria-hidden="true" className="h-4 w-4" />
                </button>
            </span>
        </div>
    );
}
