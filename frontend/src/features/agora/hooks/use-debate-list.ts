import { useEffect, useMemo, useState } from "react";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import {
    type DebateFeed,
    type DebateTab,
    filterByTab,
    matchesSearch,
    mergePages,
    openSeat,
    selectDebate,
    tabForDebate,
    visibleDebates,
} from "@/features/debates/model/feed";
import { loadDebatesPage } from "../actions/load-debates-page";

const TABS: DebateTab[] = ["live", "join", "done"];

export function useDebateList(view: DebateFeed) {
    const [more, setMore] = useState<DebateSummary[]>([]);
    const [nextPage, setNextPage] = useState(view.nextPageIndex);
    const [loading, setLoading] = useState<"idle" | "loading" | "error">(
        "idle",
    );
    const [query, setQuery] = useState<string | null>(null);
    const feed = useMemo(
        () => mergePages([view.feed, more]),
        [view.feed, more],
    );
    const visible = useMemo(() => visibleDebates(feed), [feed]);
    const selected = useMemo(
        () => selectDebate(visible, view.selectedId),
        [visible, view.selectedId],
    );
    const selectedTab = (selected && tabForDebate(selected)) ?? "live";
    const [tab, setTab] = useState(selectedTab);
    const seat = useMemo(() => openSeat(visible), [visible]);

    // Follow status changes and browser history without resetting manual tab switches.
    const selectedId = selected?.id;
    useEffect(() => {
        if (selectedId) setTab(selectedTab);
    }, [selectedId, selectedTab]);

    const rows = filterByTab(visible, tab).filter((debate) =>
        matchesSearch(debate, query ?? ""),
    );
    const filledTab =
        !rows.length && !query?.trim()
            ? TABS.find(
                  (key) =>
                      key !== tab &&
                      visible.some((d) => tabForDebate(d) === key),
              )
            : undefined;
    const hasLiveOrPreparing = visible.some((d) => tabForDebate(d) === "live");
    const notices: string[] = [];
    if (view.notice) notices.push(view.notice);
    if (tab !== "done" && !hasLiveOrPreparing) {
        notices.push(
            nextPage === null
                ? "Aucun débat en direct pour le moment."
                : "Aucun direct dans les sujets chargés.",
        );
    }
    if (nextPage !== null) {
        notices.push(`${feed.length} débats sur ${view.total} chargés.`);
        if (query?.trim())
            notices.push("La recherche porte sur les débats chargés.");
    }
    if (loading === "error")
        notices.push("Le chargement de la suite a échoué. Réessayez.");

    async function loadMore() {
        if (nextPage === null || loading === "loading") return;
        setLoading("loading");
        try {
            const { data } = await loadDebatesPage({ page: nextPage });
            if (!data) {
                setLoading("error");
                return;
            }
            setMore((previous) => mergePages([previous, data.feed]));
            setNextPage(data.nextPageIndex);
            setLoading("idle");
        } catch {
            setLoading("error");
        }
    }

    return {
        selected,
        hasLiveOrPreparing,
        visible,
        list: {
            tab,
            onTabChange: setTab,
            query,
            onQueryChange: setQuery,
            debates: rows,
            seat: tab === "live" && seat?.id !== selectedId ? seat : null,
            notice: notices.join(" "),
            onLoadMore: nextPage === null ? undefined : loadMore,
            loadingMore: loading === "loading",
            filledTab,
        },
    };
}
