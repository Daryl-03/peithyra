import type { DebateMessage } from "@/features/debates/model/types";

/** Ordre serveur : horodatage croissant, puis identifiant stable. */
export function sortMessages(messages: DebateMessage[]): DebateMessage[] {
    return [...messages].sort(
        (a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
    );
}

export function dedupeMessages(messages: DebateMessage[]): DebateMessage[] {
    const seen = new Set<string>();
    const unique: DebateMessage[] = [];
    for (const message of messages) {
        if (seen.has(message.id)) continue;
        seen.add(message.id);
        unique.push(message);
    }
    return unique;
}

/** Suit le fil seulement si la dernière vue est proche du bas. */
export function shouldFollow(distanceToBottom: number): boolean {
    return distanceToBottom < 48;
}
