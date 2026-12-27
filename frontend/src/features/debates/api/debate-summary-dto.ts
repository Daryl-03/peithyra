import type { DebateSide } from "@/features/debates/model/debate-side";
import type { DebateStatus } from "../model/debate-summary";

export type DebateSummaryDTO = {
    id: string;
    proposition: string;
    creatorId?: string;
    status: DebateStatus;
    createdAt: string;
    numberOfTurns?: number;
    currentTurnNumber?: number | null;
    participantViewList: ParticipantSummaryDTO[];
};

export type ParticipantSummaryDTO = {
    id: string;
    username: string;
    side: DebateSide;
};

export type DebatePageDTO = {
    content: DebateSummaryDTO[];
    page: number;
    size: number;
    totalPages: number;
    totalElements: number;
};
