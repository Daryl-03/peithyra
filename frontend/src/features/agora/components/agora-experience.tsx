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
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import {
    type DebateFeed,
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
} from "@/features/debates/model/opinions";
import { cn } from "@/lib/utils";
import { loadDebatesPage } from "../actions/load-debates-page";
import { AgoraHeader } from "./agora-header";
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

export function AgoraError({ authenticated }: { authenticated: boolean }) {
    const router = useRouter();
    return (
        <>
            <AgoraHeader authenticated={authenticated} />
            <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                <section
                    data-ui="stage"
                    className="flex flex-1 flex-col items-center justify-center gap-4 rounded-none border-0 bg-ph-surface px-[18px] py-20 md:rounded-[24px] md:border md:border-ph-line-soft md:px-6 lg:px-9"
                >
                    <p className="text-center text-[15px] leading-[21px] text-ph-ink-soft">
                        Impossible de charger les débats.
                    </p>
                    <button
                        type="button"
                        onClick={() => startTransition(() => router.refresh())}
                        className="min-h-[44px] rounded-[10px] bg-ph-ink px-5 text-[15px] font-semibold leading-[20px] text-white hover:bg-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                    >
                        Réessayer
                    </button>
                </section>
            </main>
        </>
    );
}

export function AgoraExperience({
    view,
    authenticated,
}: {
    view: DebateFeed;
    authenticated: boolean;
}) {
    const [tab, setTab] = useState<RailTab>(() =>
        initialTab(view.feed, view.selectedId),
    );
    const [query, setQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [pendingId, setPendingId] = useOptimistic<string | null>(null);
    const { selectedId } = view;
    const [listOpen, setListOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [extraPages, setExtraPages] = useState<DebateSummary[]>([]);
    const [nextPageIndex, setNextPageIndex] = useState(view.nextPageIndex);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreFailed, setLoadMoreFailed] = useState(false);
    const [opinionOpen, setOpinionOpen] = useState(false);
    const [opinions, setOpinions] = useState<Record<string, DebateOpinion>>({});
    const focusSearchOnOpen = useRef(false);

    const router = useRouter();
    const triggerRef = useRef<HTMLButtonElement>(null);
    const sheetCloseRef = useRef<HTMLButtonElement>(null);
    const sheetWasOpenRef = useRef(false);
    const previousStatusRef = useRef<string | null>(null);

    const feed = useMemo(
        () => mergePages([view.feed, extraPages]),
        [view.feed, extraPages],
    );
    const visible = useMemo(() => visibleDebates(feed), [feed]);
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
    const liveCount = useMemo(
        () => visible.filter((debate) => debate.status === "ONGOING").length,
        [visible],
    );

    const notices: string[] = [];
    if (view.notice) notices.push(view.notice);
    if (tab !== "done" && liveCount === 0) {
        notices.push(
            nextPageIndex === null
                ? "Aucun débat en direct pour le moment."
                : "Aucun direct dans les sujets chargés.",
        );
    }
    if (nextPageIndex !== null) {
        notices.push(`${feed.length} débats sur ${view.total} chargés.`);
        if (query.trim())
            notices.push("La recherche porte sur les débats chargés.");
    }
    if (loadMoreFailed)
        notices.push("Le chargement de la suite a échoué. Réessayez.");

    // Sur mobile, proposer les places libres sans masquer un lien vers une archive.
    const autoOpenedRef = useRef(false);
    useEffect(() => {
        if (autoOpenedRef.current) return;
        autoOpenedRef.current = true;
        if (window.innerWidth >= 1024) return;
        if (liveCount > 0 || !seat) return;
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

    // Suivre le débat dans l’onglet « Terminés » quand son statut change.
    const selectedStatus = selected?.status ?? null;
    useEffect(() => {
        const previous = previousStatusRef.current;
        previousStatusRef.current = selectedStatus;
        if (previous === "ONGOING" && selectedStatus === "DONE") {
            setTab("done");
        }
    }, [selectedStatus]);

    // Rendre le focus au bouton qui ouvrait la liste sur mobile.
    useEffect(() => {
        if (listOpen && !sheetWasOpenRef.current) {
            if (focusSearchOnOpen.current) {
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
            focusSearchOnOpen.current = false;
        }
        if (!listOpen && sheetWasOpenRef.current) {
            triggerRef.current?.focus();
        }
        sheetWasOpenRef.current = listOpen;
    }, [listOpen]);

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

    const openSearch = () => {
        focusSearchOnOpen.current = true;
        setSearchOpen(true);
        setListOpen(true);
    };

    const handleSelect = (id: string) => {
        if (id !== selectedId || pendingId) {
            startTransition(() => {
                setPendingId(id);
                router.push(`/agora?debate=${encodeURIComponent(id)}`, {
                    scroll: false,
                });
            });
        }
        setListOpen(false);
    };

    const handleLoadMore = async () => {
        if (nextPageIndex === null || loadingMore) return;
        setLoadingMore(true);
        setLoadMoreFailed(false);
        try {
            const { data } = await loadDebatesPage({ page: nextPageIndex });
            if (!data) {
                setLoadMoreFailed(true);
                return;
            }
            setExtraPages((previous) => mergePages([previous, data.feed]));
            setNextPageIndex(data.nextPageIndex);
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
        selectedId: pendingId ?? selected?.id ?? selectedId,
        onSelect: handleSelect,
        seat: tab === "live" && seat && seat.id !== selected?.id ? seat : null,
        notice: notices.join(" "),
        onLoadMore: nextPageIndex !== null ? handleLoadMore : undefined,
        loadingMore,
        filledTab,
    };

    return (
        <>
            <AgoraHeader authenticated={authenticated} onSearch={openSearch} />
            <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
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
                            : "lg:grid-cols-[clamp(300px,25.74vw,350px)_minmax(0,1fr)] lg:gap-[clamp(24px,3.53vw,48px)]",
                    )}
                >
                    <DebateRail
                        variant="rail"
                        {...railProps}
                        className={expanded ? "lg:hidden" : undefined}
                    />
                    <div className="flex min-w-0 w-full flex-1 flex-col md:mx-auto md:max-w-[786px]">
                        {pendingId && pendingId !== selectedId ? (
                            <StageSkeleton
                                debate={visible.find((d) => d.id === pendingId)}
                            />
                        ) : selected ? (
                            <SpectatorStage
                                debate={selected}
                                details={
                                    selected.id === selectedId
                                        ? view.details
                                        : null
                                }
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
            </main>

            {listOpen ? (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Les débats"
                    data-sheet="true"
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
                    onSave={handleSaveOpinion}
                    onErase={handleEraseOpinion}
                />
            ) : null}
        </>
    );
}
