import type { DebateSide } from "@/features/debates/model/debate-side";
import type { ActiveTurn } from "../model/conversation";
import type { DebateStatus } from "../model/debate-summary";

export type DebateDetailsDTO = {
    id: string;
    proposition: string;
    description: string;
    status: DebateStatus;
    format: DebateFormatDTO;
    createdAt: string;
    activeTurn?: ActiveTurn | null;
    creatorId: string;
    participants: ParticipantDetailsDTO[];
};

export type ParticipantDetailsDTO = {
    id: string;
    username: string;
    side: DebateSide;
    isReady: boolean;
};

export type DebateFormatDTO = {
    numberOfTurns: number;
    turnTimeLimitSeconds: number;
};
