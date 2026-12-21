import { useEffect, useMemo, useState } from "react";
import { toDebateSummary } from "@/features/debates/api/debate-mapper";
import {
    type DebateTab,
    filterByTab,
    mergeDebates,
    openSeat,
    searchDebates,
    tabForDebate,
    visibleDebates,
} from "@/features/debates/model/feed";
import { loadDebatesPage } from "../actions/load-debates-page";
import type { AgoraData } from "../model/agora-data";
import { useDebateSelection } from "./use-debate-selection";

const TABS: DebateTab[] = ["live", "join", "done"];

export function useDebateList(initialData: AgoraData) {
    const [feed, setFeed] = useState(initialData.debates);
    const [nextPage, setNextPage] = useState(initialData.nextPageIndex);
    useEffect(() => {
        setFeed(initialData.debates);
        setNextPage(initialData.nextPageIndex);
    }, [initialData.debates, initialData.nextPageIndex]);

    const selection = useDebateSelection(initialData, (id, detail) => {
        setFeed((rows) =>
            detail
                ? mergeDebates(rows, [toDebateSummary(detail)])
                : rows.filter((row) => row.id !== id),
        );
    });
    const [loading, setLoading] = useState<"idle" | "loading" | "error">(
        "idle",
    );
    const [query, setQuery] = useState<string | null>(null);
    const visible = useMemo(() => visibleDebates(feed), [feed]);
    const selected = visible.find((row) => row.id === selection.selectedId);
    const selectedTab = (selected && tabForDebate(selected)) ?? "live";
    const [tab, setTab] = useState(selectedTab);
    const seat = useMemo(() => openSeat(visible), [visible]);

    // Follow status changes and browser history without resetting manual tab switches.
    const selectedId = selected?.id;
    useEffect(() => {
        if (selectedId) setTab(selectedTab);
    }, [selectedId, selectedTab]);

    const rows = searchDebates(filterByTab(visible, tab), query);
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
    if (selection.notice && !selection.retry) notices.push(selection.notice);
    if (tab !== "done" && !hasLiveOrPreparing) {
        notices.push(
            nextPage === null
                ? "Aucun débat en direct pour le moment."
                : "Aucun direct dans les sujets chargés.",
        );
    }
    if (nextPage !== null) {
        notices.push(`${feed.length} débats sur ${initialData.total} chargés.`);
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
            setFeed((previous) => mergeDebates(previous, data.feed));
            setNextPage(data.nextPageIndex);
            setLoading("idle");
        } catch {
            setLoading("error");
        }
    }

    return {
        selected,
        hasLiveOrPreparing,
        selection,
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
