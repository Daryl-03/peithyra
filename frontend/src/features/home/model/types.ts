import type {
    DebateSide,
    DebateStatus,
} from "@/features/debates/model/debate-summary";

export type HomeParticipant = {
    id: string;
    username: string;
    side: DebateSide;
};

export type HomeDebate = {
    id: string;
    proposition: string;
    status: DebateStatus;
    createdAt: string;
    participants: HomeParticipant[];
    /**
     * Présent dans les exemples de présentation ; le DTO de résumé courant
     * (`DebateSummaryDTO`) ne l'expose pas. Les règles qui en dépendent sont
     * signalées comme divergences dans checks/REVIEW.md.
     */
    creatorId?: string;
};

export type HomeReaction = {
    emoji: string;
    count: number;
};

export type HomeMessage = {
    id: string;
    authorId: string;
    body: string;
    at: string;
    reactions: HomeReaction[];
};

export type HomeFormat = {
    numberOfTurns: number;
    turnTimeLimitSeconds: number;
};

export type HomeStage = {
    status: DebateStatus;
    description: string;
    format: HomeFormat;
    /** Tours joués par camp ; indisponible hors exemples de présentation. */
    turns: [number, number] | null;
    deadlineIso: string | null;
    speakerId: string | null;
    typing: boolean;
    messages: HomeMessage[];
    reactionPalette: string[];
};

export type HomeViewState = {
    preview: boolean;
    scenario: string;
    /** Horloge injectée pour les exemples ; heure réelle sinon. */
    nowIso: string;
    timeZone: string;
    feed: HomeDebate[];
    selectedId: string | null;
    stage: HomeStage | null;
    /**
     * Sujet décrit par `stage` quand il diffère de `selectedId` (exemple
     * `partial` : la scène du direct arrive avec la page suivante).
     */
    stageForId?: string | null;
    /** Place libre unique sous la liste, quand elle est utile. */
    seat: HomeDebate | null;
    /**
     * Tours joués par débat pour la liste (`Tour a/b` des lignes).
     * Indisponible hors exemples de présentation : les lignes masquent alors
     * l'indication plutôt que d'inventer un compteur.
     */
    turnsById: Record<string, [number, number]>;
    /**
     * Échec de lecture de la liste : jamais rendu comme une liste vide
     * (démo simulée comme mode réel).
     */
    error?: boolean;
    /**
     * Portée de l'échantillon chargé : jeu de données partiel pour l'exemple
     * `partial`, pagination du contrat (totalElements) pour le mode réel.
     */
    pagination?: { loaded: number; total: number } | null;
    /** Page suivante de l'exemple partiel, fournie par la démonstration. */
    nextPage?: HomeDebate[] | null;
    /**
     * Mode réel : index de la prochaine page de liste à demander via
     * « Charger la suite », ou `null` quand la dernière page chargée est la
     * dernière page de la collection.
     */
    nextPageIndex?: number | null;
    /**
     * Message local quand le sujet demandé (`?debate=`) n'est pas
     * consultable : signalé dans la liste, sans inventer de données.
     */
    notice?: string | null;
    /**
     * Exemple `transition` : charge finale disponible via le bouton de
     * démonstration « Terminer l'exemple » ; aucune préférence d'avis.
     */
    transition?: { nowIso: string; extraMessages: HomeMessage[] } | null;
    /** Avis préchargés de l'exemple `fin` (mémoire locale uniquement). */
    opinions?: { initial: string | null; final: string | null } | null;
};
