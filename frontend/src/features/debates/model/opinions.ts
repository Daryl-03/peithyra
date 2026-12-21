/** Avis privés conservés dans l’Agora jusqu’au rechargement. */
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
