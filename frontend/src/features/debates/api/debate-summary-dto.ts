import type { DebateStatus } from "../model/debate-summary";

export type DebateSummaryDTO = {
    id: string;
    proposition: string;
    creatorId?: string;
    status: DebateStatus;
    createdAt: string;
    participantViewList: ParticipantSummaryDTO[];
};

export type ParticipantSummaryDTO = {
    id: string;
    username: string;
    side: "FOR" | "AGAINST";
};

export type DebatePageDTO = {
    content: DebateSummaryDTO[];
    page: number;
    size: number;
    totalPages: number;
    totalElements: number;
};
