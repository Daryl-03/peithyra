import type { DebateDetails } from "../model/debate-details";
import type { DebateSummary } from "../model/debate-summary";
import type { DebateSummaryDTO } from "./debate-summary-dto";

// The list and the detail endpoint name their participants differently.
export function toDebateSummary(
    item: DebateSummaryDTO | DebateDetails,
): DebateSummary {
    const { id, createdAt, creatorId, proposition, status } = item;
    const participants =
        "participantViewList" in item
            ? item.participantViewList
            : item.participants;
    const total =
        "format" in item ? item.format.numberOfTurns : item.numberOfTurns;
    const current =
        "format" in item ? item.activeTurn?.turnNumber : item.currentTurnNumber;
    return {
        id,
        createdAt,
        proposition,
        status,
        ...(total && (status === "DONE" || (status === "ONGOING" && current))
            ? { rounds: { total, current: current ?? undefined } }
            : {}),
        ...(creatorId ? { creatorId } : {}),
        participants: participants.map(({ id, username, side }) => ({
            id,
            username,
            side,
        })),
    };
}
