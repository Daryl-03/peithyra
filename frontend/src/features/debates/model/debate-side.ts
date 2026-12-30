export const DebateSide = {
    For: "FOR",
    Against: "AGAINST",
} as const;

export type DebateSide = (typeof DebateSide)[keyof typeof DebateSide];
