/** Private opinions kept in the Agora until reload. */
export type OpinionChoice = "FOR" | "UNDECIDED" | "AGAINST";

export type DebateOpinion = {
    /** Choice expressed on arrival in the debate; frozen once confirmed. */
    initial: OpinionChoice | null;
    /** Choice expressed at the end of the debate; editable immediately. */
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

/** Reminder of the arrival opinion at the end of the debate. */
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
