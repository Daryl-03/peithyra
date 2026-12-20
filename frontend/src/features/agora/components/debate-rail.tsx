"use client";

import { Search, X } from "lucide-react";
import { useRef } from "react";
import { OpenSeat } from "@/features/debates/components/open-seat";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { freeSide, type RailTab } from "@/features/debates/model/feed";
import { cn } from "@/lib/utils";

const TABS: { id: RailTab; label: string }[] = [
    { id: "live", label: "En direct" },
    { id: "join", label: "À rejoindre" },
    { id: "done", label: "Terminés" },
];

const CAMP_MARK: Record<string, string> = {
    FOR: "h-2 w-2 rounded-full bg-ph-for-strong",
    AGAINST: "h-2.5 w-2.5 rounded-[3px] bg-ph-against-strong",
};

const CAMP_LABEL: Record<string, string> = {
    FOR: "Pour",
    AGAINST: "Contre",
};

const SIDE_ORDER: Record<string, number> = { FOR: 0, AGAINST: 1 };

/** Ligne de liste : proposition, camps (le camp libre nommé « Place libre »),
 * puis indication de tour. Le camp vient de `side`, jamais de l'ordre (règle
 * INTERACTIONS.md) ; la place libre n'apparaît qu'avec un statut et une place
 * vérifiés. */
export function DebateRow({
    debate,
    turns,
    selected,
    onSelect,
}: {
    debate: DebateSummary;
    turns: [number, number] | null;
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

    const ongoing = debate.status === "ONGOING";
    const played = turns ? Math.max(turns[0], turns[1]) : null;

    return (
        <button
            type="button"
            onClick={() => onSelect(debate.id)}
            aria-current={selected ? "true" : undefined}
            className={cn(
                "w-full rounded-[15px] border-[1.5px] px-[18px] py-[17px] text-left",
                selected ? "border-ph-ink bg-ph-surface" : "border-transparent",
            )}
        >
            <span className="ph-display block text-[18px] font-bold leading-[24px] tracking-[-0.039em] [overflow-wrap:anywhere]">
                {debate.proposition}
            </span>
            <span className="mt-[12px] flex items-center gap-3 text-[13px] font-medium leading-[18px] text-ph-ink-soft">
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
                            {CAMP_LABEL[entry.side]}
                        </span>
                        <span className="[overflow-wrap:anywhere]">
                            {entry.username}
                        </span>
                    </span>
                ))}
                {turns ? (
                    <span className="ph-numeric ml-auto flex-none">
                        {ongoing
                            ? `Tour ${turns[0]}/${turns[1]}`
                            : played === 1
                              ? "1 tour"
                              : `${played} tours`}
                    </span>
                ) : null}
            </span>
        </button>
    );
}

/**
 * Liste des débats, en colonne Web (rail) ou en liste ouverte sur téléphone
 * (feuille). Les deux partagent sélection, filtre et recherche ; la feuille
 * reçoit son en-tête (« Les débats » + croix) de l'hôte. Onglets au clavier :
 * flèches, Début et Fin, avec sélection au focus.
 */
export function DebateRail({
    variant,
    tab,
    onTabChange,
    query,
    onQueryChange,
    searchOpen,
    onSearchOpenChange,
    debates,
    turnsFor,
    selectedId,
    onSelect,
    seat,
    preview,
    notice,
    pagination,
    onLoadMore,
    filledTab,
    className,
}: {
    variant: "rail" | "sheet";
    tab: RailTab;
    onTabChange: (tab: RailTab) => void;
    query: string;
    onQueryChange: (query: string) => void;
    searchOpen: boolean;
    onSearchOpenChange: (open: boolean) => void;
    debates: DebateSummary[];
    turnsFor: (debate: DebateSummary) => [number, number] | null;
    selectedId: string | null;
    onSelect: (id: string) => void;
    seat: DebateSummary | null;
    preview: boolean;
    notice?: string | null;
    pagination?: { loaded: number; total: number } | null;
    onLoadMore?: () => void;
    filledTab?: RailTab | null;
    className?: string;
}) {
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const listId = `home-list-${variant}`;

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
        onTabChange(TABS[next].id);
        tabRefs.current[next]?.focus();
    };

    const showLoadMore = Boolean(
        pagination && onLoadMore && pagination.loaded < pagination.total,
    );
    const emptyTab =
        debates.length === 0 && !query.trim() && filledTab && filledTab !== tab;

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
                    <h2 className="ph-display text-[30px] font-bold leading-[34px] tracking-[-0.039em]">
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
                        onClick={() => onSearchOpenChange(!searchOpen)}
                        className="grid h-9 w-9 flex-none place-items-center rounded-xl text-ph-ink-soft hover:text-ph-ink focus-visible:outline-2 focus-visible:outline-ph-for"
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
                        type="search"
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                onSearchOpenChange(false);
                            }
                        }}
                        placeholder="Rechercher une proposition ou un nom"
                        aria-label="Rechercher une proposition ou un nom"
                        className="h-10 w-full rounded-xl border-[1.5px] border-ph-line bg-ph-surface px-3 text-[14px] leading-[20px] placeholder:text-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                    />
                    <button
                        type="button"
                        aria-label="Effacer la saisie"
                        onClick={() => onQueryChange("")}
                        className="grid h-10 w-10 flex-none place-items-center rounded-xl text-ph-ink-soft hover:text-ph-ink"
                    >
                        <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                </div>
            ) : null}

            <div
                role="tablist"
                aria-label="Filtrer la liste des débats"
                onKeyDown={onTabKeyDown}
                className="mt-[23px] flex gap-6 border-b border-ph-line-soft"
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
                            id={`home-tab-${variant}-${entry.id}`}
                            aria-controls={listId}
                            aria-selected={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => onTabChange(entry.id)}
                            className={cn(
                                "-mb-px border-b-2 pb-[12px] text-[16px] leading-[22px] focus-visible:outline-2 focus-visible:outline-ph-for",
                                active
                                    ? "border-ph-ink font-bold text-ph-ink"
                                    : "border-transparent font-medium text-ph-ink-soft",
                            )}
                        >
                            {entry.label}
                        </button>
                    );
                })}
            </div>

            {notice ? (
                <p className="mt-[12px] text-[14px] leading-[20px] text-ph-ink-soft">
                    {notice}
                </p>
            ) : null}

            <div
                role="tabpanel"
                id={listId}
                aria-labelledby={`home-tab-${variant}-${tab}`}
                className={cn(
                    "flex min-h-0 flex-1 flex-col gap-[7px] overflow-y-auto",
                    notice ? "mt-[12px]" : "mt-3",
                )}
            >
                {debates.length === 0 ? (
                    <>
                        <p className="py-6 text-[14px] leading-[20px] text-ph-ink-soft">
                            {query.trim()
                                ? "Aucun résultat pour cette recherche."
                                : "Aucun débat dans cet onglet."}
                        </p>
                        {emptyTab && filledTab ? (
                            <button
                                type="button"
                                onClick={() => onTabChange(filledTab)}
                                className="self-start rounded-lg text-[14px] font-semibold leading-[20px] text-ph-for underline decoration-ph-line underline-offset-4 hover:text-ph-for-strong focus-visible:outline-2 focus-visible:outline-ph-for"
                            >
                                Revenir à un onglet rempli
                            </button>
                        ) : null}
                    </>
                ) : (
                    debates.map((debate) => (
                        <DebateRow
                            key={debate.id}
                            debate={debate}
                            turns={turnsFor(debate)}
                            selected={debate.id === selectedId}
                            onSelect={onSelect}
                        />
                    ))
                )}
                {showLoadMore ? (
                    <button
                        type="button"
                        onClick={onLoadMore}
                        className="mt-1 self-start rounded-[10px] border-[1.5px] border-ph-line px-4 py-2 text-[14px] font-semibold leading-[20px] text-ph-ink hover:border-ph-ink-soft focus-visible:outline-2 focus-visible:outline-ph-for"
                    >
                        Charger la suite
                    </button>
                ) : null}
            </div>

            <OpenSeat seat={seat} preview={preview} />
        </div>
    );
}
