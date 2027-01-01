"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { AvailableDebate } from "@/features/debates/components/available-debate";
import type { DebateSide } from "@/features/debates/model/debate-side";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { type DebateTab, freeSide } from "@/features/debates/model/feed";
import { cn } from "@/lib/utils";

const TABS: DebateTab[] = ["live", "join", "done"];

const CAMP_MARK: Record<DebateSide, string> = {
    FOR: "h-2 w-2 rounded-full bg-camp-for-strong",
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-camp-against-strong",
};

const SIDE_ORDER: Record<DebateSide, number> = { FOR: 0, AGAINST: 1 };

function DebateRow({
    debate,
    selected,
    onSelect,
}: {
    debate: DebateSummary;
    selected: boolean;
    onSelect: (id: string) => void;
}) {
    const t = useTranslations();

    const free = freeSide(debate);
    const entries = [
        ...debate.participants.map((participant) => ({
            key: participant.id,
            side: participant.side,
            username: participant.username,
        })),
        ...(free
            ? [
                  {
                      key: `place-libre-${debate.id}`,
                      side: free,
                      username: t("debate.free"),
                  },
              ]
            : []),
    ].sort((a, b) => SIDE_ORDER[a.side] - SIDE_ORDER[b.side]);

    return (
        <button
            type="button"
            onClick={() => onSelect(debate.id)}
            aria-current={selected ? "true" : undefined}
            className={cn(
                "w-full shrink-0 rounded-[15px] border-[1.5px] bg-card px-4.5 py-4.25 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                selected
                    ? "border-foreground"
                    : "border-border hover:border-muted-foreground",
            )}
        >
            {debate.status === "WAITING_FOR_READY" && (
                <span className="mb-1 block text-sm font-medium text-status-ready">
                    {t("debate.preparing")}
                </span>
            )}
            <span className="font-heading text-balance block text-[18px] font-bold leading-6 tracking-[-0.039em] wrap-anywhere">
                {debate.proposition}
            </span>
            <span className="mt-3 flex items-center gap-3 text-[13px] font-medium leading-4.5 text-muted-foreground">
                {entries.map((entry) => (
                    <span
                        key={entry.key}
                        className="flex min-w-0 items-center gap-1.5"
                    >
                        <span
                            aria-hidden="true"
                            className={cn("flex-none", CAMP_MARK[entry.side])}
                        />
                        <span className="sr-only">
                            {t(`side.${entry.side}`)}
                        </span>
                        <span className="wrap-anywhere">{entry.username}</span>
                    </span>
                ))}
                {debate.rounds && (
                    <span className="ml-auto shrink-0">
                        {debate.rounds.current
                            ? t("debate.shortRound", {
                                  current: debate.rounds.current,
                                  total: debate.rounds.total,
                              })
                            : t("debate.roundCount", {
                                  count: debate.rounds.total,
                              })}
                    </span>
                )}
            </span>
        </button>
    );
}

/**
 * Debate list, as a Web column (rail) or an open list on phones (sheet).
 * Both share search and tab navigation. Only the sheet has a back button.
 */
export function DebateList({
    variant,
    tab,
    onTabChange,
    query,
    onQueryChange,
    backButton,
    debates,
    selectedId,
    onSelect,
    seat,
    notice,
    onLoadMore,
    loadingMore,
    filledTab,
    className,
}: {
    variant: "rail" | "sheet";
    tab: DebateTab;
    onTabChange: (tab: DebateTab) => void;
    query: string | null;
    onQueryChange: (query: string | null) => void;
    backButton?: ReactNode;
    debates: DebateSummary[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    seat: DebateSummary | null;
    notice?: string | null;
    onLoadMore?: () => void;
    loadingMore: boolean;
    filledTab?: DebateTab | null;
    className?: string;
}) {
    const t = useTranslations();

    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const searchOpen = query !== null;
    const searchRef = useRef<HTMLInputElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const ownsSearchFocus = useRef(variant === "sheet" && searchOpen);
    const listId = `agora-list-${variant}`;

    // The hidden desktop rail shares the query with the mobile sheet.
    useLayoutEffect(() => {
        if (!ownsSearchFocus.current) return;
        if (searchOpen) {
            searchRef.current?.focus({ preventScroll: true });
        } else {
            toggleRef.current?.focus({ preventScroll: true });
            ownsSearchFocus.current = false;
        }
    }, [searchOpen]);

    function toggleSearch() {
        if (!searchOpen) ownsSearchFocus.current = true;
        onQueryChange(searchOpen ? null : "");
    }

    function activateTab(id: DebateTab) {
        onTabChange(id);
        const index = TABS.indexOf(id);
        tabRefs.current[index]?.focus();
    }

    const onTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const index = TABS.indexOf(tab);
        let next = index;
        switch (event.key) {
            case "ArrowRight":
                next = (index + 1) % TABS.length;
                break;
            case "ArrowLeft":
                next = (index - 1 + TABS.length) % TABS.length;
                break;
            case "Home":
                next = 0;
                break;
            case "End":
                next = TABS.length - 1;
                break;
            default:
                return;
        }
        event.preventDefault();
        activateTab(TABS[next]);
    };

    return (
        <div
            data-ui={variant === "rail" ? "rail" : undefined}
            className={cn(
                "min-h-0 flex-col",
                variant === "rail" ? "hidden lg:flex" : "flex w-full",
                className,
            )}
        >
            <div
                className={cn(
                    "flex items-center justify-between",
                    variant === "sheet"
                        ? "-mx-2.5 h-17 shrink-0 gap-2"
                        : "gap-4",
                )}
            >
                {backButton}
                <h2 className="flex-1 font-heading text-balance text-[30px] font-bold leading-8.5 tracking-[-0.039em]">
                    {t("agora.title")}
                </h2>
                <button
                    ref={toggleRef}
                    type="button"
                    aria-label={
                        searchOpen
                            ? t("agora.closeSearch")
                            : variant === "sheet"
                              ? t("agora.search")
                              : t("agora.searchList")
                    }
                    aria-expanded={searchOpen}
                    onClick={toggleSearch}
                    className={cn(
                        "grid flex-none place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                        variant === "sheet" ? "size-11" : "size-9",
                    )}
                >
                    {searchOpen ? (
                        <X aria-hidden className="size-5 lg:size-4" />
                    ) : (
                        <Search aria-hidden size={20} />
                    )}
                </button>
            </div>

            {searchOpen ? (
                <div className="relative flex shrink-0 items-center gap-2 lg:mt-3">
                    <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        onFocus={() => {
                            ownsSearchFocus.current = true;
                        }}
                        onChange={(event) => onQueryChange(event.target.value)}
                        onKeyDown={(event) => {
                            if (variant === "rail" && event.key === "Escape") {
                                event.preventDefault();
                                onQueryChange(null);
                            }
                        }}
                        placeholder={
                            variant === "sheet"
                                ? t("agora.mobilePlaceholder")
                                : t("agora.placeholder")
                        }
                        aria-label={t("agora.placeholder")}
                        className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-border bg-card px-3 max-lg:pr-11 text-base leading-5 placeholder:text-muted-foreground lg:h-10 lg:text-[14px] focus-visible:outline-2 focus-visible:outline-ring max-lg:focus-visible:-outline-offset-2 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {(variant === "rail" || query) && (
                        <button
                            type="button"
                            aria-label={t("agora.clear")}
                            onClick={() => {
                                onQueryChange("");
                                searchRef.current?.focus({
                                    preventScroll: true,
                                });
                            }}
                            className="grid size-11 flex-none place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-lg:absolute max-lg:right-0 lg:size-10"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    )}
                </div>
            ) : null}

            <div
                role="tablist"
                aria-label={t("agora.filter")}
                onKeyDown={onTabKeyDown}
                className="mt-5.75 flex gap-6 border-b border-muted"
            >
                {TABS.map((entry, index) => {
                    const active = entry === tab;
                    return (
                        <button
                            key={entry}
                            ref={(element) => {
                                tabRefs.current[index] = element;
                            }}
                            type="button"
                            role="tab"
                            id={`agora-tab-${variant}-${entry}`}
                            aria-controls={listId}
                            aria-selected={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => onTabChange(entry)}
                            className={cn(
                                "-mb-px border-b-2 pb-3 text-[16px] leading-5.5 focus-visible:outline-2 focus-visible:outline-ring",
                                active
                                    ? "border-foreground font-bold text-foreground"
                                    : "border-transparent font-medium text-muted-foreground",
                            )}
                        >
                            {t(`agora.tabs.${entry}`)}
                        </button>
                    );
                })}
            </div>

            {notice ? (
                <p className="mt-3 text-[14px] leading-5 text-muted-foreground">
                    {notice}
                </p>
            ) : null}

            <div
                role="tabpanel"
                id={listId}
                aria-labelledby={`agora-tab-${variant}-${tab}`}
                className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto"
            >
                {debates.length === 0 ? (
                    <div className="space-y-2 text-sm leading-5">
                        <p className="text-muted-foreground">
                            {query?.trim()
                                ? t("agora.noMatch")
                                : onLoadMore
                                  ? t("agora.noLoadedMatch")
                                  : t(`agora.emptyTab.${tab}`)}
                        </p>
                        {filledTab && (
                            <button
                                type="button"
                                onClick={() => activateTab(filledTab)}
                                className="rounded-lg py-1 font-semibold text-accent-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                {t(`agora.showTab.${filledTab}`)}
                            </button>
                        )}
                    </div>
                ) : (
                    debates.map((debate) => (
                        <DebateRow
                            key={debate.id}
                            debate={debate}
                            selected={debate.id === selectedId}
                            onSelect={onSelect}
                        />
                    ))
                )}
                {onLoadMore ? (
                    <button
                        type="button"
                        onClick={onLoadMore}
                        disabled={loadingMore}
                        aria-busy={loadingMore}
                        className="mt-1 self-start rounded-[10px] border-[1.5px] border-border px-4 py-2 text-[14px] font-semibold leading-5 text-foreground hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        {loadingMore ? t("common.loading") : t("agora.more")}
                    </button>
                ) : null}
            </div>

            {seat && <AvailableDebate seat={seat} />}
        </div>
    );
}
