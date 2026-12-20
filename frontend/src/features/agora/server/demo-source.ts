import type {
    DebateSide,
    DebateStatus,
    DebateSummary,
} from "@/features/debates/model/debate-summary";
import type {
    DebateMessage,
    DebateStage,
} from "@/features/debates/model/types";
import contractFixture from "../fixtures/contract.json";
import homeFixture from "../fixtures/home.json";
import type { AgoraView } from "../model/types";

export const DEMO_SCENARIOS = [
    "direct",
    "places",
    "fin",
    "transition",
    "empty",
    "error",
    "partial",
    "long",
] as const;

export type DemoScenario = (typeof DEMO_SCENARIOS)[number];

/**
 * Tous les scenarios du plan sont composés à l'étape C. Un scénario
 * inconnu retombe sur `direct` sans jamais inventer de contenu.
 */
const IMPLEMENTED: DemoScenario[] = [...DEMO_SCENARIOS];

const fixture = homeFixture;
const feed = fixture.feed as DebateSummary[];
const turnsById: Record<string, [number, number]> = Object.fromEntries(
    Object.entries(fixture.turnsById).map(([id, value]) => [
        id,
        [value[0], value[1]] as [number, number],
    ]),
);
const liveMessages = fixture.live.messages as DebateMessage[];
const extraMessages = fixture.after.extraMessages as DebateMessage[];

/** Scénario « places » : un sujet par ligne, chacun avec son créateur. */
const PLACES_KEEPERS = ["Thomas", "Jeanne", "Isaac", "Yanis"];

function placesComposition(): {
    feed: DebateSummary[];
    turnsById: Record<string, [number, number]>;
} {
    const composedFeed = feed.slice(0, 4).map((debate, index) => {
        const keeper =
            debate.participants.find(
                (participant) => participant.username === PLACES_KEEPERS[index],
            ) ?? debate.participants[0];
        return {
            ...debate,
            status: "WAITING_FOR_OPPONENT" as DebateStatus,
            participants: [keeper],
            creatorId: keeper.id,
        };
    });
    const composedTurns: Record<string, [number, number]> = {};
    for (const debate of composedFeed) {
        composedTurns[debate.id] = [3, 3];
    }
    return { feed: composedFeed, turnsById: composedTurns };
}

/** Scénario « fin » : les quatre premiers débats sont terminés. */
function finComposition(): DebateSummary[] {
    return feed.map((debate, index) =>
        index < 4 ? { ...debate, status: "DONE" as DebateStatus } : debate,
    );
}

/**
 * Scénario « long » : dérivé de « direct » avec un prénom long, une
 * proposition de 100 caractères et un message contenant un mot de 120
 * caractères, pour vérifier l'enroulement et le défilement.
 */
const LONG_BASE =
    "La semaine de quatre jours devrait devenir la norme dans toutes les entreprises.";
const LONG_PROPOSITION = LONG_BASE.repeat(3).slice(0, 100);
const LONG_FIRST_NAME = "Wladislasovnakourzhanovadjemey";
const LONG_WORD = "Wladislasovnakourzhanovadjemey".repeat(4).slice(0, 120);

function longComposition(): {
    feed: DebateSummary[];
    selectedId: string;
    messages: DebateMessage[];
} {
    const selected = feed[0];
    const thomas = selected.participants.find(
        (participant) => participant.username === "Thomas",
    );
    const longFeed = feed.map((debate, index) =>
        index === 0
            ? {
                  ...debate,
                  proposition: LONG_PROPOSITION,
                  participants: debate.participants.map((participant) =>
                      participant.id === thomas?.id
                          ? { ...participant, username: LONG_FIRST_NAME }
                          : participant,
                  ),
              }
            : debate,
    );
    const last = liveMessages[liveMessages.length - 1];
    const longMessage: DebateMessage = {
        id: "m-long-1",
        authorId: thomas?.id ?? "m-long-author",
        body: `Test de retour à la ligne : ${LONG_WORD}`,
        at: last?.at ?? fixture.now,
        reactions: [],
    };
    return {
        feed: longFeed,
        selectedId: selected.id,
        messages: [...liveMessages, longMessage],
    };
}

/** Scénario « partial » : pages du contrat de liste, échantillon réel. */
type ContractParticipant = {
    id: string;
    username: string;
    side: DebateSide;
};
type ContractItem = {
    id: string;
    proposition: string;
    status: DebateStatus;
    createdAt: string;
    creatorId: string;
    participantViewList: ContractParticipant[];
};

function toDebateSummary(item: ContractItem): DebateSummary {
    return {
        id: item.id,
        proposition: item.proposition,
        status: item.status,
        createdAt: item.createdAt,
        creatorId: item.creatorId,
        participants: item.participantViewList.map((participant) => ({
            id: participant.id,
            username: participant.username,
            side: participant.side,
        })),
    };
}

const contractPages = contractFixture.pages as unknown as {
    page: number;
    size: number;
    totalPages: number;
    totalElements: number;
    content: ContractItem[];
}[];

function liveStage(
    messages: DebateMessage[],
    status: DebateStatus,
    deadlineIso: string | null,
): DebateStage {
    return {
        status,
        description: fixture.description,
        format: fixture.format,
        turns: turnsById[fixture.selectedId] ?? null,
        deadlineIso,
        speakerId: status === "ONGOING" ? fixture.live.speakerId : null,
        typing: status === "ONGOING" ? fixture.live.typing : false,
        messages,
        reactionPalette: fixture.reactions,
    };
}

function stageFor(
    scenario: DemoScenario,
    overrides?: { messages?: DebateMessage[] },
): DebateStage | null {
    if (scenario === "empty" || scenario === "error") return null;
    if (scenario === "fin") {
        return liveStage([...liveMessages, ...extraMessages], "DONE", null);
    }
    if (scenario === "long") {
        return liveStage(
            overrides?.messages ?? liveMessages,
            "ONGOING",
            fixture.live.deadline,
        );
    }
    return liveStage(liveMessages, "ONGOING", fixture.live.deadline);
}

export function loadDemoView(
    scenario: string,
    preferredId?: string | null,
): AgoraView {
    const resolved: DemoScenario = DEMO_SCENARIOS.includes(
        scenario as DemoScenario,
    )
        ? (scenario as DemoScenario)
        : "direct";
    const composed = IMPLEMENTED.includes(resolved) ? resolved : "direct";

    if (composed === "empty") {
        return {
            preview: true,
            scenario: resolved,
            nowIso: fixture.now,
            timeZone: fixture.timeZone,
            feed: [],
            selectedId: null,
            stage: null,
            seat: null,
            turnsById: {},
        };
    }

    if (composed === "error") {
        // Un échec réseau n'est jamais une liste vide : l'état d'erreur
        // propre est rendu par la page, avec une nouvelle tentative.
        return {
            preview: true,
            scenario: resolved,
            nowIso: fixture.now,
            timeZone: fixture.timeZone,
            feed: [],
            selectedId: null,
            stage: null,
            seat: null,
            turnsById: {},
            error: true,
        };
    }

    if (composed === "partial") {
        const firstPage = contractPages[0];
        const secondPage = contractPages[1];
        return {
            preview: true,
            scenario: resolved,
            nowIso: fixture.now,
            timeZone: fixture.timeZone,
            feed: firstPage.content.map(toDebateSummary),
            selectedId: null,
            stage: liveStage(liveMessages, "ONGOING", fixture.live.deadline),
            // La scène du direct ne concerne que le sujet de la page 2.
            stageForId: secondPage.content[0].id,
            seat: null,
            turnsById: {},
            pagination: {
                loaded: firstPage.content.length,
                total: firstPage.totalElements,
            },
            nextPage: secondPage.content.map(toDebateSummary),
        };
    }

    if (composed === "places") {
        const places = placesComposition();
        return {
            preview: true,
            scenario: resolved,
            nowIso: fixture.now,
            timeZone: fixture.timeZone,
            feed: places.feed,
            selectedId: places.feed[0].id,
            stage: {
                ...liveStage([], "WAITING_FOR_OPPONENT", null),
                description: fixture.description,
                turns: [3, 3],
            },
            seat:
                places.feed.find(
                    (debate) => debate.status === "WAITING_FOR_OPPONENT",
                ) ?? null,
            turnsById: places.turnsById,
        };
    }

    const baseFeed = composed === "fin" ? finComposition() : feed;
    const long = composed === "long" ? longComposition() : null;
    const effectiveFeed = long ? long.feed : baseFeed;
    const selectedId = long
        ? long.selectedId
        : (preferredId ?? fixture.selectedId);

    return {
        preview: true,
        scenario: resolved,
        nowIso: composed === "fin" ? fixture.after.now : fixture.now,
        timeZone: fixture.timeZone,
        feed: effectiveFeed,
        selectedId,
        stage: stageFor(
            composed,
            long ? { messages: long.messages } : undefined,
        ),
        seat:
            effectiveFeed.find(
                (debate) => debate.status === "WAITING_FOR_OPPONENT",
            ) ?? null,
        turnsById,
        transition:
            composed === "transition"
                ? {
                      nowIso: fixture.after.now,
                      extraMessages,
                  }
                : null,
        opinions:
            composed === "fin"
                ? {
                      initial: fixture.after.initial,
                      final: fixture.after.final,
                  }
                : null,
    };
}
