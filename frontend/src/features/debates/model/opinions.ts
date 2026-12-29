/** Private opinions kept in the Agora until reload. */
export type OpinionChoice = "FOR" | "UNDECIDED" | "AGAINST";

export type DebateOpinion = {
    /** Choice expressed on arrival in the debate; frozen once confirmed. */
    initial: OpinionChoice | null;
    /** Choice expressed at the end of the debate; editable immediately. */
    final: OpinionChoice | null;
};

export const OPINION_CHOICES: OpinionChoice[] = ["FOR", "UNDECIDED", "AGAINST"];

export const EMPTY_OPINION: DebateOpinion = { initial: null, final: null };
