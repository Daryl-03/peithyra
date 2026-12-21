"use client";

import { ChevronDown, List, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { DebateViewer } from "@/features/debates/components/debate-viewer";
import {
    type DebateOpinion,
    EMPTY_OPINION,
} from "@/features/debates/model/opinions";
import { cn } from "@/lib/utils";
import { useDebateList } from "../hooks/use-debate-list";
import type { AgoraData } from "../model/agora-data";
import { AgoraHeader } from "./agora-header";
import { DebateViewerSkeleton } from "./agora-skeleton";
import { DebateList } from "./debate-list";

export function AgoraError({ authenticated }: { authenticated: boolean }) {
    const router = useRouter();
    return (
        <>
            <AgoraHeader authenticated={authenticated} />
            <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                <section
                    data-ui="stage"
                    className="flex flex-1 flex-col items-center justify-center gap-4 rounded-none border-0 bg-card px-[18px] py-20 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9"
                >
                    <p className="text-center text-[15px] leading-[21px] text-muted-foreground">
                        Impossible de charger les débats.
                    </p>
                    <button
                        type="button"
                        onClick={() => startTransition(() => router.refresh())}
                        className="min-h-[44px] rounded-[10px] bg-primary px-5 text-[15px] font-semibold leading-[20px] text-primary-foreground hover:bg-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                        Réessayer
                    </button>
                </section>
            </main>
        </>
    );
}

export function Agora({
    initialData,
    authenticated,
}: {
    initialData: AgoraData;
    authenticated: boolean;
}) {
    const { selected, selection, list, hasLiveOrPreparing } =
        useDebateList(initialData);
    const searchOpen = list.query !== null;
    const [listOpen, setListOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [opinions, setOpinions] = useState<Record<string, DebateOpinion>>({});
    const focusSearchOnOpen = useRef(false);

    const triggerRef = useRef<HTMLButtonElement>(null);
    const sheetCloseRef = useRef<HTMLButtonElement>(null);
    const sheetWasOpenRef = useRef(false);
    const searchRef = useRef<HTMLInputElement>(null);

    // Suggest open seats on mobile only when there is no pair to watch.
    const autoOpenedRef = useRef(false);
    useEffect(() => {
        if (autoOpenedRef.current) return;
        autoOpenedRef.current = true;
        if (
            window.innerWidth < 1024 &&
            !hasLiveOrPreparing &&
            selected?.status === "WAITING_FOR_OPPONENT"
        ) {
            setListOpen(true);
        }
    }, [hasLiveOrPreparing, selected]);

    // Return focus to the button that opened the list on mobile.
    useEffect(() => {
        if (listOpen && !sheetWasOpenRef.current) {
            if (focusSearchOnOpen.current) {
                requestAnimationFrame(() => {
                    searchRef.current?.focus();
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
        list.onQueryChange(list.query ?? "");
        setListOpen(true);
    };

    const handleSelect = (id: string) => {
        selection.select(id);
        setListOpen(false);
    };

    const handleReturn = () => {
        if (window.innerWidth < 1024) {
            window.scrollTo({ top: 0 });
            setListOpen(true);
        } else {
            document.getElementById(`agora-tab-rail-${list.tab}`)?.focus();
        }
    };

    const listProps = {
        ...list,
        selectedId: selection.selectedId,
        onSelect: handleSelect,
    };

    return (
        <>
            <AgoraHeader authenticated={authenticated} onSearch={openSearch} />
            <main className="mx-auto flex w-full max-w-[1248px] flex-1 flex-col px-0 md:px-6 lg:mt-[22px] lg:px-8">
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={() => setListOpen(true)}
                    className="flex h-[46px] w-full flex-none items-center justify-center gap-2 rounded-md text-[16px] font-medium leading-[22px] text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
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
                    <DebateList
                        variant="rail"
                        {...listProps}
                        className={expanded ? "lg:hidden" : undefined}
                    />
                    <div className="flex min-w-0 w-full flex-1 flex-col md:mx-auto md:max-w-[786px]">
                        {selection.retry && (
                            <p
                                role="alert"
                                className="flex items-center justify-center gap-3 p-3 text-sm"
                            >
                                Le détail du débat n’a pas pu être chargé.
                                <button
                                    type="button"
                                    className="font-semibold underline"
                                    onClick={selection.retry}
                                >
                                    Réessayer
                                </button>
                            </p>
                        )}
                        {selection.loading ? (
                            <DebateViewerSkeleton debate={selected} />
                        ) : selection.missing ? (
                            <p
                                role="alert"
                                className="p-8 text-center text-muted-foreground"
                            >
                                Ce débat n’est plus disponible.
                            </p>
                        ) : selected ? (
                            <DebateViewer
                                debate={selected}
                                details={selection.details}
                                expanded={expanded}
                                onToggleExpand={() => setExpanded((v) => !v)}
                                key={selected.id}
                                opinion={opinions[selected.id] ?? EMPTY_OPINION}
                                onOpinionChange={(opinion) =>
                                    setOpinions((previous) => ({
                                        ...previous,
                                        [selected.id]: opinion,
                                    }))
                                }
                                onReturn={handleReturn}
                            />
                        ) : (
                            <section
                                data-ui="stage"
                                className="rounded-none border-0 bg-card px-[18px] py-16 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9"
                            >
                                <p className="text-center text-[15px] leading-[21px] text-muted-foreground">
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
                    className="fixed inset-0 z-40 flex flex-col bg-card px-[18px] pt-[68px] pb-[18px] lg:hidden"
                >
                    <div className="flex h-[68px] flex-none items-center justify-between">
                        <h2 className="font-heading text-balance text-[30px] font-bold leading-[34px] tracking-[-0.039em]">
                            Les débats
                        </h2>
                        <button
                            ref={sheetCloseRef}
                            type="button"
                            aria-label="Fermer la liste"
                            onClick={() => setListOpen(false)}
                            className="grid h-11 w-11 place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <X aria-hidden="true" className="h-5 w-5" />
                        </button>
                    </div>
                    <DebateList
                        variant="sheet"
                        searchRef={searchRef}
                        {...listProps}
                        className="min-h-0 flex-1 overflow-y-auto"
                    />
                </div>
            ) : null}
        </>
    );
}
