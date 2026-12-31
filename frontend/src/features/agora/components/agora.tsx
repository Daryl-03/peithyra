"use client";

import { ChevronDown, List, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Header } from "@/components/layout/header";
import { CreateDebateButton } from "@/features/debates/components/creation/create-debate-button";
import { DebateViewer } from "@/features/debates/components/viewer/debate-viewer";
import {
    type DebateOpinion,
    EMPTY_OPINION,
} from "@/features/debates/model/opinions";
import { cn } from "@/lib/utils";
import { useDebateList } from "../hooks/use-debate-list";
import { useMobileDebateList } from "../hooks/use-mobile-debate-list";
import type { AgoraData } from "../model/agora-data";
import { DebateViewerSkeleton } from "./agora-skeleton";
import { DebateList } from "./debate-list";

export function Agora({
    initialData,
    authenticated,
    username,
    viewerId,
}: {
    initialData: AgoraData;
    authenticated: boolean;
    username?: string;
    viewerId?: string;
}) {
    const t = useTranslations();

    const { selected, selection, list, hasLiveOrPreparing } =
        useDebateList(initialData);
    const [expanded, setExpanded] = useState(false);
    const [opinions, setOpinions] = useState<Record<string, DebateOpinion>>({});
    const {
        listOpen,
        setListOpen,
        openSearch,
        triggerRef,
        searchTriggerRef,
        sheetCloseRef,
        searchRef,
    } = useMobileDebateList({
        suggestSeats:
            !hasLiveOrPreparing && selected?.status === "WAITING_FOR_OPPONENT",
        query: list.query,
        onQueryChange: list.onQueryChange,
    });

    const handleSelect = (id: string) => {
        selection.select(id);
        setListOpen(false);
    };

    const handleReturn = () => {
        if (window.innerWidth < 1024) {
            window.scrollTo({ top: 0 });
            setListOpen(true);
        } else {
            setExpanded(false);
            requestAnimationFrame(() => {
                document.getElementById(`agora-tab-rail-${list.tab}`)?.focus();
            });
        }
    };

    const listProps = {
        ...list,
        selectedId: selection.selectedId,
        onSelect: handleSelect,
    };

    return (
        <>
            <div className="@container/header bg-inherit max-lg:sticky max-lg:top-0 max-lg:z-50">
                <Header username={username} authenticated={authenticated}>
                    <button
                        ref={searchTriggerRef}
                        type="button"
                        aria-label={t("agora.search")}
                        aria-haspopup="dialog"
                        aria-expanded={listOpen && list.query !== null}
                        onClick={openSearch}
                        className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
                    >
                        <Search aria-hidden size={21} />
                    </button>
                    <CreateDebateButton authenticated={authenticated} />
                </Header>
            </div>
            <main className="mx-auto flex w-full max-w-312 flex-1 flex-col px-0 md:px-6 lg:mt-5.5 lg:px-8">
                <button
                    ref={triggerRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={listOpen}
                    onClick={() => setListOpen(true)}
                    className="flex h-11.5 w-full flex-none items-center justify-center gap-2 rounded-md text-[16px] font-medium leading-5.5 text-foreground hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
                >
                    <List aria-hidden="true" className="h-4 w-4" />
                    {t("nav.all")}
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
                    <div className="flex min-w-0 w-full flex-1 flex-col md:mx-auto md:max-w-196.5">
                        {selection.retry && (
                            <p
                                role="alert"
                                className="flex items-center justify-center gap-3 p-3 text-sm"
                            >
                                {t("agora.detailError")}
                                <button
                                    type="button"
                                    className="font-semibold underline"
                                    onClick={selection.retry}
                                >
                                    {t("common.retry")}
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
                                {t("agora.missing")}
                            </p>
                        ) : selected ? (
                            <DebateViewer
                                debate={selected}
                                details={selection.details}
                                viewerId={viewerId}
                                key={selected.id}
                                agora={{
                                    expanded,
                                    onToggleExpand: () =>
                                        setExpanded((v) => !v),
                                    opinion:
                                        opinions[selected.id] ?? EMPTY_OPINION,
                                    onOpinionChange: (opinion) =>
                                        setOpinions((previous) => ({
                                            ...previous,
                                            [selected.id]: opinion,
                                        })),
                                    onReturn: handleReturn,
                                    onChange: selection.update,
                                }}
                            />
                        ) : (
                            <section
                                data-ui="stage"
                                className="rounded-none border-0 bg-card px-4.5 py-16 md:rounded-[24px] md:border md:border-muted md:px-6 lg:px-9"
                            >
                                <p className="text-center text-[15px] leading-5.25 text-muted-foreground">
                                    {t("agora.empty")}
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
                    aria-label={t("agora.title")}
                    data-sheet="true"
                    className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-y-contain bg-card px-4.5 pt-17 pb-4.5 lg:hidden"
                >
                    <div className="flex h-17 flex-none items-center justify-between">
                        <h2 className="font-heading text-balance text-[30px] font-bold leading-8.5 tracking-[-0.039em]">
                            {t("agora.title")}
                        </h2>
                        <button
                            ref={sheetCloseRef}
                            type="button"
                            aria-label={t("agora.close")}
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
                        className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
                    />
                </div>
            ) : null}
        </>
    );
}
