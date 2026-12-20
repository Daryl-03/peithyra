import type { HomeMessage } from "./types";

/** Ordre serveur : horodatage croissant, puis identifiant stable. */
export function sortMessages(messages: HomeMessage[]): HomeMessage[] {
    return [...messages].sort(
        (a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
    );
}

export function dedupeMessages(messages: HomeMessage[]): HomeMessage[] {
    const seen = new Set<string>();
    const unique: HomeMessage[] = [];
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
