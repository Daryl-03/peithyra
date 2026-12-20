"use client";

import { ChevronDown, List, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
    startTransition,
    useEffect,
    useMemo,
    useOptimistic,
    useRef,
    useState,
} from "react";
import { OpinionDialog } from "@/features/debates/components/opinion-dialog";
import { SpectatorStage } from "@/features/debates/components/spectator-stage";
import type {
    DebateStatus,
    DebateSummary,
} from "@/features/debates/model/debate-summary";
import {
    filterByTab,
    matchesSearch,
    mergePages,
    openSeat,
    type RailTab,
    selectDebate,
    visibleDebates,
} from "@/features/debates/model/feed";
import {
    type DebateOpinion,
    EMPTY_OPINION,
    type OpinionChoice,
    parseOpinion,
} from "@/features/debates/model/opinions";
import type { DebateStage } from "@/features/debates/model/types";
import { cn } from "@/lib/utils";
import { loadDebatesPage } from "../actions/load-debates-page";
import { onAgoraCommand } from "../model/agora-commands";
import type { AgoraView } from "../model/types";
import { StageSkeleton } from "./agora-skeleton";
import { DebateRail } from "./debate-rail";

const TAB_ORDER: RailTab[] = ["live", "join", "done"];

function initialTab(
    feed: DebateSummary[],
    preferredId: string | null,
): RailTab {
    const selected = selectDebate(feed, preferredId);
    if (!selected) return "live";
    if (selected.status === "DONE") return "done";
    if (selected.status === "ONGOING") return "live";
    return "join";
}

/** Avis préchargés de l'exemple `fin` : mémoire locale, par sujet. */
function seedOpinions(view: AgoraView): Record<string, DebateOpinion> {
    if (!view.selectedId || !view.opinions) return {};
    const parsed = parseOpinion(view.opinions);
    return parsed ? { [view.selectedId]: parsed } : {};
}

/**
 * Agora (spectateur) : liste à gauche, scène du direct à droite.
 * En téléphone, la liste vit derrière une ouverture pleine largeur qui
 * conserve l'en-tête ; la scène reste pleine largeur sous cette ligne.
 *
 * L'orchestration des interactions (INTERACTIONS.md) vit ici : sélection et
 * recherche partagées, place libre, avis privé en mémoire de session,
 * pagination de l'exemple partiel, transition « Terminer l'exemple », état
 * d'erreur avec nouvelle tentative et retour aux débats en fin de fil.
 */
export function AgoraExperience({ view }: { view: AgoraView }) {
    const [tab, setTab] = useState<RailTab>(() =>
        initialTab(view.feed, view.selectedId),
    );
    const [query, setQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [previewId, setPreviewId] = useState<string | null>(view.selectedId);
    const [pendingId, setPendingId] = useOptimistic<string | null>(null);
    const selectedId = view.preview ? previewId : view.selectedId;
    const [listOpen, setListOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [retried, setRetried] = useState(false);
    const [extraLoaded, setExtraLoaded] = useState(false);
    // Pagination du mode réel : pages chargées via « Charger la suite »,
    // index de la prochaine page à demander et état de la dernière demande.
    const [extraPages, setExtraPages] = useState<DebateSummary[]>([]);
    const [nextPageIndex, setNextPageIndex] = useState<number | null>(
        view.nextPageIndex ?? null,
    );
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreFailed, setLoadMoreFailed] = useState(false);
    const [opinionOpen, setOpinionOpen] = useState(false);
    const [opinions, setOpinions] = useState<Record<string, DebateOpinion>>(
        () => seedOpinions(view),
    );
    const [transitionFinished, setTransitionFinished] = useState(false);
    const [transitionTargetId, setTransitionTargetId] = useState<string | null>(
        null,
    );
    const [focusSearchOnOpen, setFocusSearchOnOpen] = useState(false);

    const router = useRouter();
    const triggerRef = useRef<HTMLButtonElement>(null);
    const sheetCloseRef = useRef<HTMLButtonElement>(null);
    const sheetWasOpenRef = useRef(false);
    const previousStatusRef = useRef<string | null>(null);

    // Feed effectif : pages chargées (exemple partiel ou « Charger la suite »
    // du mode réel), puis sujet terminé par la démonstration (transition).
    const effectiveFeed = useMemo(() => {
        let feed = view.feed;
        if (extraLoaded && view.nextPage)
            feed = mergePages([feed, view.nextPage]);
        if (extraPages.length > 0) feed = mergePages([feed, extraPages]);
        if (transitionFinished && transitionTargetId) {
            feed = feed.map((debate) =>
                debate.id === transitionTargetId
                    ? { ...debate, status: "DONE" as DebateStatus }
                    : debate,
            );
        }
        return feed;
    }, [
        view.feed,
        view.nextPage,
        extraLoaded,
        extraPages,
        transitionFinished,
        transitionTargetId,
    ]);

    const visible = useMemo(
        () => visibleDebates(effectiveFeed),
        [effectiveFeed],
    );
    const rows = useMemo(
        () =>
            filterByTab(visible, tab).filter((debate) =>
                matchesSearch(debate, query),
            ),
        [visible, tab, query],
    );
    const seat = useMemo(() => openSeat(visible), [visible]);
    const selected = useMemo(
        () => selectDebate(visible, selectedId),
        [visible, selectedId],
    );
    const turnsFor = useMemo(
        () => (debate: DebateSummary) => view.turnsById[debate.id] ?? null,
        [view.turnsById],
    );

    const liveCount = useMemo(
        () => visible.filter((debate) => debate.status === "ONGOING").length,
        [visible],
    );

    // Compteur ajusté après « Charger la suite » ; l'échantillon est complet
    // dès que loaded atteint total (ARCHITECTURE.md : absence globale déduite
    // uniquement si la dernière page est atteinte). En mode réel, loaded est
    // le comptage unique des débats effectivement chargés.
    const pagination = view.preview
        ? view.pagination
            ? {
                  loaded: Math.min(
                      extraLoaded && view.nextPage
                          ? view.pagination.loaded + view.nextPage.length
                          : view.pagination.loaded,
                      view.pagination.total,
                  ),
                  total: view.pagination.total,
              }
            : null
        : view.pagination
          ? { loaded: effectiveFeed.length, total: view.pagination.total }
          : null;
    const sampleComplete = !pagination || pagination.loaded >= pagination.total;

    const notice = useMemo(() => {
        const parts: string[] = [];
        if (!view.preview && view.notice) parts.push(view.notice);
        if (tab !== "done" && liveCount === 0) {
            parts.push(
                sampleComplete
                    ? "Aucun débat en direct pour le moment."
                    : "Aucun direct dans les sujets chargés.",
            );
        }
        if (pagination && !sampleComplete) {
            parts.push(
                `Échantillon partiel : ${pagination.loaded} débats sur ${pagination.total} chargés.`,
            );
            if (query.trim()) {
                parts.push("La recherche porte sur l'échantillon chargé.");
            }
        }
        if (loadMoreFailed) {
            parts.push("Le chargement de la suite a échoué. Réessayez.");
        }
        return parts.length > 0 ? parts.join(" ") : null;
    }, [
        tab,
        liveCount,
        pagination,
        sampleComplete,
        query,
        view.preview,
        view.notice,
        loadMoreFailed,
    ]);

    // Aucun direct chargé mais des places : sur téléphone la liste
    // s'ouvre en premier (règle INTERACTIONS.md) ; sur web la sélection
    // initiale tombe déjà sur « À rejoindre ».
    const autoOpenedRef = useRef(false);
    useEffect(() => {
        if (autoOpenedRef.current) return;
        autoOpenedRef.current = true;
        if (window.innerWidth >= 1024) return;
        if (liveCount > 0 || !seat) return;
        // Un débat terminé affiché en scène a un fil et un résultat à lire :
        // la liste ne doit pas masquer sa fiche (référence 11). L'ouverture
        // préalable ne vise que le cas « rien à lire, des places à prendre »
        // (référence 07), où la sélection retombe sur un sujet en attente.
        if (selected?.status === "DONE") return;
        setListOpen(true);
    }, [liveCount, seat, selected]);

    const filledTab = useMemo<RailTab | null>(() => {
        for (const candidate of TAB_ORDER) {
            if (candidate === tab) continue;
            if (filterByTab(visible, candidate).length > 0) return candidate;
        }
        return null;
    }, [visible, tab]);

    // La scène du direct décrit le sujet injecté (ou celui de la page 2 de
    // l'exemple partiel) ; les autres sujets utilisent un état sans messages
    // plutôt que d'inventer un fil.
    const stageTargetId = view.stageForId ?? view.selectedId;
    const baseStage: DebateStage | null = useMemo(() => {
        if (!selected) return null;
        if (view.stage && selected.id === stageTargetId) return view.stage;
        return {
            status: selected.status,
            description: "",
            format: { numberOfTurns: 0, turnTimeLimitSeconds: 0 },
            turns: turnsFor(selected),
            deadlineIso: null,
            speakerId: null,
            typing: false,
            messages: [],
            reactionPalette: [],
        };
    }, [selected, view.stage, stageTargetId, turnsFor]);

    // Transition : la démonstration Termine l'exemple — le sujet passe à
    // « DONE » et les messages suivants rejoignent le fil, sans remonter le
    // débat (la lecture est conservée).
    const stage = useMemo<DebateStage | null>(() => {
        if (!baseStage) return null;
        if (
            transitionFinished &&
            selected?.id === transitionTargetId &&
            baseStage.status === "ONGOING"
        ) {
            return {
                ...baseStage,
                status: "DONE",
                messages: [
                    ...baseStage.messages,
                    ...(view.transition?.extraMessages ?? []),
                ],
                deadlineIso: null,
                typing: false,
            };
        }
        return baseStage;
    }, [
        baseStage,
        transitionFinished,
        selected?.id,
        transitionTargetId,
        view.transition,
    ]);

    const effectiveNowIso =
        transitionFinished && view.transition
            ? view.transition.nowIso
            : view.nowIso;

    // Un direct qui se termine bascule l'onglet vers « Terminés » ; le fil
    // déjà ouvert conserve sa position de lecture.
    const selectedStatus = selected?.status ?? null;
    useEffect(() => {
        const previous = previousStatusRef.current;
        previousStatusRef.current = selectedStatus;
        if (previous === "ONGOING" && selectedStatus === "DONE") {
            setTab("done");
        }
    }, [selectedStatus]);

    // Feuille mobile : le focus entre sur la croix (ou sur la recherche quand
    // elle vient du menu), revient au déclencheur à la fermeture ; Échap
    // ferme la recherche d'abord, la liste ensuite. Le report d'image évite
    // que la restauration de focus du menu ne reprenne la main.
    useEffect(() => {
        if (listOpen && !sheetWasOpenRef.current) {
            if (focusSearchOnOpen) {
                requestAnimationFrame(() => {
                    document
                        .querySelector<HTMLInputElement>(
                            '[data-sheet="true"] input[type="search"]',
                        )
                        ?.focus();
                });
            } else {
                sheetCloseRef.current?.focus();
            }
            setFocusSearchOnOpen(false);
        }
        if (!listOpen && sheetWasOpenRef.current) {
            triggerRef.current?.focus();
        }
        sheetWasOpenRef.current = listOpen;
    }, [listOpen, focusSearchOnOpen]);

    useEffect(() => {
        if (!listOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            if (searchOpen) return;
            setListOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [listOpen, searchOpen]);

    // Le menu mobile peut ouvrir la recherche depuis l'expérience.
    useEffect(
        () =>
            onAgoraCommand((command) => {
                if (command !== "open-search") return;
                setFocusSearchOnOpen(true);
                setSearchOpen(true);
                setListOpen(true);
            }),
        [],
    );

    const handleSelect = (id: string) => {
        if (view.preview) setPreviewId(id);
        else if (id !== view.selectedId || pendingId) {
            startTransition(() => {
                setPendingId(id);
                router.push(`/agora?debate=${encodeURIComponent(id)}`, {
                    scroll: false,
                });
            });
        }
        setListOpen(false);
    };

    // « Charger la suite » (mode réel) : une page par appel, déduplication
    // par sujet, sélection en cours conservée. Un échec laisse la liste ce
    // qu'elle est ; l'utilisateur décide de réessayer, jamais de boucle.
    const handleLoadMore = async () => {
        if (nextPageIndex === null || loadingMore) return;
        setLoadingMore(true);
        setLoadMoreFailed(false);
        try {
            const result = await loadDebatesPage({ page: nextPageIndex });
            const data = result.data;
            if (data?.status === "ok") {
                const loadedPage = data.page;
                const totalPages = data.totalPages;
                const debates = data.debates;
                setExtraPages((previous) => mergePages([previous, debates]));
                setNextPageIndex(
                    loadedPage + 1 < totalPages ? loadedPage + 1 : null,
                );
            } else {
                setLoadMoreFailed(true);
            }
        } catch {
            setLoadMoreFailed(true);
        } finally {
            setLoadingMore(false);
        }
    };

    const opinion: DebateOpinion =
        (selected && opinions[selected.id]) || EMPTY_OPINION;

    const handleSaveOpinion = (choice: OpinionChoice) => {
        if (!selected) return;
        const id = selected.id;
        setOpinions((previous) => {
            const current = previous[id] ?? EMPTY_OPINION;
            // Le choix d'arrivée est figé une fois confirmé.
            return {
                ...previous,
                [id]: { ...current, initial: current.initial ?? choice },
            };
        });
    };

    const handleEraseOpinion = () => {
        if (!selected) return;
        const id = selected.id;
        setOpinions((previous) => {
            const next = { ...previous };
            delete next[id];
            return next;
        });
    };

    const handleSetFinal = (choice: OpinionChoice) => {
        if (!selected) return;
        const id = selected.id;
        setOpinions((previous) => {
            const current = previous[id] ?? EMPTY_OPINION;
            return { ...previous, [id]: { ...current, final: choice } };
        });
    };

    const handleFinishExample = () => {
        setTransitionTargetId(selected?.id ?? view.selectedId);
        setTransitionFinished(true);
    };

    const handleReturn = () => {
        if (window.innerWidth < 1024) {
            window.scrollTo({ top: 0 });
            setListOpen(true);
        } else {
            document.getElementById(`home-tab-rail-${tab}`)?.focus();
        }
    };

    const railProps = {
        tab,
        onTabChange: setTab,
        query,
        onQueryChange: setQuery,
        searchOpen,
        onSearchOpenChange: (open: boolean) => {
            setSearchOpen(open);
            if (!open) setQuery("");
        },
        debates: rows,
        turnsFor,
        // La liste souligne le sujet affiché en scène : sans sélection
        // explicite (échantillon partiel), on retombe sur la sélection
        // repli calculée par selectDebate.
        selectedId: pendingId ?? selected?.id ?? selectedId,
        onSelect: handleSelect,
        // L'invitation appartient à l'onglet « En direct » (règle
        // INTERACTIONS.md) et ne répète pas le sujet déjà en scène.
        seat: tab === "live" && seat && seat.id !== selected?.id ? seat : null,
        preview: view.preview,
        notice,
        pagination,
        onLoadMore: view.preview
            ? view.nextPage && !extraLoaded
                ? () => setExtraLoaded(true)
                : undefined
            : // Le bouton reste défini pendant la demande ; le gestionnaire
              // est sans effet si un chargement est déjà en cours.
              nextPageIndex !== null
              ? handleLoadMore
              : undefined,
        filledTab,
    };

    // Échec réseau : jamais une liste vide — un état d'erreur propre avec
    // nouvelle tentative ; après la tentative, l'exemple retombe sur la
    // liste vide (documenté dans SUIVI.md).
    if (view.error && !retried) {
        return (
            <div className="flex w-full flex-1 flex-col">
                <div className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                    <section
                        data-ui="stage"
                        className="flex flex-1 flex-col items-center justify-center gap-4 rounded-none border-0 bg-ph-surface px-[18px] py-20 md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9"
                    >
                        <p className="text-center text-[15px] leading-[21px] text-ph-ink-soft">
                            Impossible de charger les débats.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                if (view.preview) {
                                    setRetried(true);
                                    return;
                                }
                                // Mode réel : la nouvelle tentative rejoue la
                                // charge côté serveur ; l'état d'erreur tombe
                                // dès que la vue revient sans échec. Aucune
                                // boucle automatique.
                                startTransition(() => router.refresh());
                            }}
                            className="min-h-[44px] rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white hover:bg-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                        >
                            Réessayer
                        </button>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div className="flex w-full flex-1 flex-col">
            <div className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setListOpen(true)}
                    className="flex h-[46px] w-full flex-none items-center justify-center gap-2 rounded-md text-[16px] font-medium leading-[22px] text-ph-ink hover:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for lg:hidden"
                >
                    <List aria-hidden="true" className="h-4 w-4" />
                    Tous les débats
                    <ChevronDown aria-hidden="true" className="h-4 w-4" />
                </button>

                <div
                    className={cn(
                        "flex flex-1 flex-col lg:grid lg:items-start",
                        expanded
                            ? "lg:grid-cols-1"
                            : "lg:grid-cols-[clamp(300px,25.74vw,350px)_clamp(24px,3.53vw,48px)_minmax(0,1fr)]",
                    )}
                >
                    <DebateRail
                        variant="rail"
                        {...railProps}
                        className={expanded ? "lg:hidden" : undefined}
                    />
                    <div
                        aria-hidden="true"
                        className={cn(
                            "hidden",
                            expanded ? "lg:hidden" : "lg:block",
                        )}
                    />
                    <div className="flex min-w-0 w-full flex-1 flex-col md:mx-auto md:max-w-[786px]">
                        {pendingId && pendingId !== view.selectedId ? (
                            <StageSkeleton
                                debate={visible.find((d) => d.id === pendingId)}
                            />
                        ) : selected && stage ? (
                            <SpectatorStage
                                debate={selected}
                                stage={stage}
                                turns={turnsFor(selected)}
                                timeZone={view.timeZone}
                                preview={view.preview}
                                nowIso={effectiveNowIso}
                                expanded={expanded}
                                onToggleExpand={() => setExpanded((v) => !v)}
                                opinion={opinion}
                                onOpenOpinion={() => setOpinionOpen(true)}
                                onSetFinal={handleSetFinal}
                                onReturn={handleReturn}
                            />
                        ) : (
                            <section
                                data-ui="stage"
                                className="rounded-none border-0 bg-ph-surface px-[18px] py-16 md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9"
                            >
                                <p className="text-center text-[15px] leading-[21px] text-ph-ink-soft">
                                    Aucun débat à regarder pour le moment.
                                </p>
                            </section>
                        )}
                    </div>
                </div>
            </div>

            {listOpen ? (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Les débats"
                    data-sheet="true"
                    // Le volet commence sous l'en-tête mobile (68 px) : les
                    // références 03 et 07 montrent l'en-tête au-dessus de la
                    // liste, contenu « Les débats » en dessous.
                    className="fixed inset-0 z-40 flex flex-col bg-ph-surface px-[18px] pt-[68px] pb-[18px] lg:hidden"
                >
                    <div className="flex h-[68px] flex-none items-center justify-between">
                        <h2 className="ph-display text-[30px] font-bold leading-[34px] tracking-[-0.039em]">
                            Les débats
                        </h2>
                        <button
                            ref={sheetCloseRef}
                            type="button"
                            aria-label="Fermer la liste"
                            onClick={() => setListOpen(false)}
                            className="grid h-11 w-11 place-items-center rounded-xl text-ph-ink-soft hover:text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for"
                        >
                            <X aria-hidden="true" className="h-5 w-5" />
                        </button>
                    </div>
                    <DebateRail
                        variant="sheet"
                        {...railProps}
                        className="min-h-0 flex-1 overflow-y-auto"
                    />
                </div>
            ) : null}

            {selected ? (
                <OpinionDialog
                    open={opinionOpen}
                    onOpenChange={setOpinionOpen}
                    proposition={selected.proposition}
                    opinion={opinion}
                    preview={view.preview}
                    onSave={handleSaveOpinion}
                    onErase={handleEraseOpinion}
                />
            ) : null}

            {view.preview &&
            view.scenario === "transition" &&
            view.transition &&
            !transitionFinished ? (
                <button
                    type="button"
                    onClick={handleFinishExample}
                    className="fixed right-4 bottom-4 z-30 rounded-full border border-ph-line bg-ph-surface px-4 py-2 text-[13px] font-semibold leading-[18px] text-ph-ink shadow-[0_4px_14px_rgba(27,27,32,0.12)] hover:border-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                >
                    Terminer l'exemple
                </button>
            ) : null}
        </div>
    );
}
