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
    return {
        id,
        createdAt,
        proposition,
        status,
        ...("format" in item && (item.activeTurn || status === "DONE")
            ? {
                  rounds: {
                      current: item.activeTurn?.turnNumber,
                      total: item.format.numberOfTurns,
                  },
              }
            : {}),
        ...(creatorId ? { creatorId } : {}),
        participants: participants.map(({ id, username, side }) => ({
            id,
            username,
            side,
        })),
    };
}
