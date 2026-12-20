/**
 * Temps restant, horloge et barre de progression du tour.
 * Fonctions pures : l'horloge est injectée pour les exemples figés.
 */

export function remainingSeconds(
    deadlineIso: string | null,
    durationSeconds: number,
    nowMs: number,
): number | null {
    if (!deadlineIso) return null;
    const deadline = Date.parse(deadlineIso);
    if (
        !Number.isFinite(deadline) ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds <= 0
    ) {
        return null;
    }
    const remaining = Math.ceil((deadline - nowMs) / 1000);
    return Math.min(Math.max(remaining, 0), durationSeconds);
}

export function formatClock(seconds: number): string {
    const clamped = Math.max(0, Math.floor(seconds));
    const minutes = String(Math.floor(clamped / 60)).padStart(2, "0");
    const rest = String(clamped % 60).padStart(2, "0");
    return `${minutes}:${rest}`;
}

export function formatClockLabel(iso: string, timeZone: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("fr-FR", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

export function progressPercent(
    remaining: number | null,
    durationSeconds: number,
): number | null {
    if (remaining === null || durationSeconds <= 0) return null;
    return remaining / durationSeconds;
}

export function formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} s`;
    return `${minutes} min${rest ? ` ${rest} s` : ""}`;
}
