/**
 * Avis privés de la page d'accueil (INTERACTIONS.md, règles « avis »).
 *
 * Tenus en mémoire locale uniquement, par identifiant de débat : aucune URL,
 * aucune télémétrie, aucune API, aucun stockage persistant. Table limitée à la
 * page d'accueil montée et au profil courant ; effacée au rechargement.
 */

export type OpinionChoice = "FOR" | "UNDECIDED" | "AGAINST";

export type DebateOpinion = {
    /** Choix exprimé à l'arrivée dans le débat ; figé une fois confirmé. */
    initial: OpinionChoice | null;
    /** Choix exprimé en fin de débat ; modifiable immédiatement. */
    final: OpinionChoice | null;
};

export const OPINION_CHOICES: {
    id: OpinionChoice;
    label: string;
}[] = [
    { id: "FOR", label: "Pour" },
    { id: "UNDECIDED", label: "J'hésite" },
    { id: "AGAINST", label: "Contre" },
];

export const EMPTY_OPINION: DebateOpinion = { initial: null, final: null };

function isOpinionChoice(value: unknown): value is OpinionChoice {
    return value === "FOR" || value === "UNDECIDED" || value === "AGAINST";
}

/** Restaure un avis lu depuis les fixtures de démonstration (fin). */
export function parseOpinion(
    raw: {
        initial?: unknown;
        final?: unknown;
    } | null,
): DebateOpinion | null {
    if (!raw) return null;
    return {
        initial: isOpinionChoice(raw.initial) ? raw.initial : null,
        final: isOpinionChoice(raw.final) ? raw.final : null,
    };
}

/** Rappel de l'avis d'arrivée en fin de débat. */
export function recallLabel(choice: OpinionChoice): string {
    switch (choice) {
        case "FOR":
            return "À ton arrivée, tu étais pour la proposition.";
        case "AGAINST":
            return "À ton arrivée, tu étais contre la proposition.";
        case "UNDECIDED":
            return "À ton arrivée, tu hésitais encore.";
    }
}
