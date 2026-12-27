"use client";

import { Search, X } from "lucide-react";
import { type Ref, useRef } from "react";
import { AvailableDebate } from "@/features/debates/components/available-debate";
import {
    type DebateSide,
    sideLabels,
} from "@/features/debates/model/debate-side";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { type DebateTab, freeSide } from "@/features/debates/model/feed";
import { cn } from "@/lib/utils";

const TABS: { id: DebateTab; label: string }[] = [
    { id: "live", label: "En direct" },
    { id: "join", label: "À rejoindre" },
    { id: "done", label: "Terminés" },
];

const emptyMessage = {
    live: "Aucun débat en direct pour le moment.",
    join: "Aucun débat à rejoindre pour le moment.",
    done: "Aucun débat terminé pour le moment.",
};

const showTab = {
    live: "Voir les débats en direct",
    join: "Voir les débats à rejoindre",
    done: "Voir les débats terminés",
};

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
                      username: "Place libre",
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
                    En préparation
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
                            {sideLabels[entry.side]}
                        </span>
                        <span className="wrap-anywhere">{entry.username}</span>
                    </span>
                ))}
                {debate.rounds && (
                    <span className="ml-auto shrink-0">
                        {debate.rounds.current
                            ? `Tour ${debate.rounds.current}/${debate.rounds.total}`
                            : `${debate.rounds.total} tour${debate.rounds.total > 1 ? "s" : ""}`}
                    </span>
                )}
            </span>
        </button>
    );
}

/**
 * Debate list, as a Web column (rail) or an open list on phones (sheet).
 * Both share selection, filtering and search; the sheet gets its header
 * ("Les débats" + close cross) from the host. Keyboard tab navigation:
 * arrows, Home and End, with selection following focus.
 */
export function DebateList({
    variant,
    tab,
    onTabChange,
    query,
    onQueryChange,
    searchRef,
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
    searchRef?: Ref<HTMLInputElement>;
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
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const searchOpen = query !== null;
    const listId = `agora-list-${variant}`;

    function activateTab(id: DebateTab) {
        onTabChange(id);
        const index = TABS.findIndex((entry) => entry.id === id);
        tabRefs.current[index]?.focus();
    }

    const onTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const index = TABS.findIndex((entry) => entry.id === tab);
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
        activateTab(TABS[next].id);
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
            {variant === "rail" ? (
                <div className="flex items-center justify-between gap-4">
                    <h2 className="font-heading text-balance text-[30px] font-bold leading-8.5 tracking-[-0.039em]">
                        Les débats
                    </h2>
                    <button
                        type="button"
                        aria-label={
                            searchOpen
                                ? "Fermer la recherche"
                                : "Rechercher dans la liste"
                        }
                        aria-expanded={searchOpen}
                        onClick={() => onQueryChange(searchOpen ? null : "")}
                        className="grid h-9 w-9 flex-none place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        {searchOpen ? (
                            <X aria-hidden="true" className="h-4 w-4" />
                        ) : (
                            <Search aria-hidden="true" className="h-5 w-5" />
                        )}
                    </button>
                </div>
            ) : null}

            {searchOpen ? (
                <div className="mt-3 flex items-center gap-2">
                    <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                onQueryChange(null);
                            }
                        }}
                        placeholder="Rechercher une proposition ou un nom"
                        aria-label="Rechercher une proposition ou un nom"
                        className="h-10 w-full rounded-xl border-[1.5px] border-border bg-card px-3 text-[14px] leading-5 placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    />
                    <button
                        type="button"
                        aria-label="Effacer la saisie"
                        onClick={() => onQueryChange("")}
                        className="grid h-10 w-10 flex-none place-items-center rounded-xl text-muted-foreground hover:text-foreground"
                    >
                        <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                </div>
            ) : null}

            <div
                role="tablist"
                aria-label="Filtrer la liste des débats"
                onKeyDown={onTabKeyDown}
                className="mt-5.75 flex gap-6 border-b border-muted"
            >
                {TABS.map((entry, index) => {
                    const active = entry.id === tab;
                    return (
                        <button
                            key={entry.id}
                            ref={(element) => {
                                tabRefs.current[index] = element;
                            }}
                            type="button"
                            role="tab"
                            id={`agora-tab-${variant}-${entry.id}`}
                            aria-controls={listId}
                            aria-selected={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => onTabChange(entry.id)}
                            className={cn(
                                "-mb-px border-b-2 pb-3 text-[16px] leading-5.5 focus-visible:outline-2 focus-visible:outline-ring",
                                active
                                    ? "border-foreground font-bold text-foreground"
                                    : "border-transparent font-medium text-muted-foreground",
                            )}
                        >
                            {entry.label}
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
                                ? "Aucun résultat pour cette recherche."
                                : onLoadMore
                                  ? "Aucun résultat dans les débats chargés."
                                  : emptyMessage[tab]}
                        </p>
                        {filledTab && (
                            <button
                                type="button"
                                onClick={() => activateTab(filledTab)}
                                className="rounded-lg py-1 font-semibold text-accent-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                                {showTab[filledTab]}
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
                        {loadingMore ? "Chargement…" : "Charger la suite"}
                    </button>
                ) : null}
            </div>

            {seat && <AvailableDebate seat={seat} />}
        </div>
    );
}
