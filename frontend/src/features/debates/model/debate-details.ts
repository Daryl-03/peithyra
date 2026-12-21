import type { DebateSide } from "@/features/debates/model/debate-side";
import type { DebateStatus } from "./debate-summary";

export type DebateDetails = {
    id: string;
    proposition: string;
    creatorId: string;
    description: string;
    status: DebateStatus;
    format: DebateFormat;
    createdAt: string;
    participants: ParticipantDetails[];
};

export type ParticipantDetails = {
    id: string;
    username: string;
    side: DebateSide;
    isReady: boolean;
};

export type DebateFormat = {
    numberOfTurns: number;
    turnTimeLimitSeconds: number;
};
