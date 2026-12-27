import { z } from "zod";
import type { DebateDetails } from "./debate-details";
export const activeTurnSchema = z.object({
    turnNumber: z.int().positive(),
    interventionNumber: z.int().positive(),
    startedAt: z.iso.datetime({ offset: true }),
});
export type ActiveTurn = z.infer<typeof activeTurnSchema>;

export function speaker(debate: DebateDetails) {
    const turn = debate.activeTurn;
    if (!turn) return;
    const side = turn.interventionNumber % 2 ? "FOR" : "AGAINST";
    return debate.participants.find((p) => p.side === side);
}

export function remainingTime(seconds: number) {
    return [Math.floor(seconds / 60), seconds % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
}
