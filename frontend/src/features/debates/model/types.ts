import type { DebateStatus } from "./debate-summary";

export type MessageReaction = {
    emoji: string;
    count: number;
};

export type DebateMessage = {
    id: string;
    authorId: string;
    body: string;
    at: string;
    reactions: MessageReaction[];
};

export type DebateFormat = {
    numberOfTurns: number;
    turnTimeLimitSeconds: number;
};

export type DebateStage = {
    status: DebateStatus;
    description: string;
    format: DebateFormat;
    /** Tours joués par camp ; indisponible hors exemples de présentation. */
    turns: [number, number] | null;
    deadlineIso: string | null;
    speakerId: string | null;
    typing: boolean;
    messages: DebateMessage[];
    reactionPalette: string[];
};
