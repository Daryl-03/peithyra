import type { DebateSummary } from "@/features/debates/model/debate-summary";
import type {
    DebateMessage,
    DebateStage,
} from "@/features/debates/model/types";

export type AgoraView = {
    preview: boolean;
    scenario: string;
    /** Horloge injectée pour les exemples ; heure réelle sinon. */
    nowIso: string;
    timeZone: string;
    feed: DebateSummary[];
    selectedId: string | null;
    stage: DebateStage | null;
    /**
     * Sujet décrit par `stage` quand il diffère de `selectedId` (exemple
     * `partial` : la scène du direct arrive avec la page suivante).
     */
    stageForId?: string | null;
    /** Place libre unique sous la liste, quand elle est utile. */
    seat: DebateSummary | null;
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
    nextPage?: DebateSummary[] | null;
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
    transition?: { nowIso: string; extraMessages: DebateMessage[] } | null;
    /** Avis préchargés de l'exemple `fin` (mémoire locale uniquement). */
    opinions?: { initial: string | null; final: string | null } | null;
};
