import type { DebateSide } from "./debate-side";
export type DebateSummary = {
    id: string;
    proposition: string;
    creatorId?: string;
    rounds?: { current?: number; total: number };
    status: DebateStatus;
    createdAt: string;
    participants: ParticipantSummary[];
};

export type ParticipantSummary = {
    id: string;
    username: string;
    side: DebateSide;
};

export type DebateStatus =
    | "WAITING_FOR_OPPONENT"
    | "DONE"
    | "CANCELED"
    | "ONGOING"
    | "WAITING_FOR_READY";
