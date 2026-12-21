import type { DebateDetails } from "@/features/debates/model/debate-details";
import type { DebateSummary } from "@/features/debates/model/debate-summary";

export type AgoraData = {
    debates: DebateSummary[];
    total: number;
    nextPageIndex: number | null;
    // A missing or canceled deep link may resolve to another debate.
    requestedDebateId: string | null;
    // A summary is still usable when fetching the detail fails.
    selectedDebate: DebateDetails | DebateSummary | null;
    notice: string | null;
};
