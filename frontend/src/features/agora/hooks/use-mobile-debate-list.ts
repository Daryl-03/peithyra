import { useEffect, useRef, useState } from "react";

export function useMobileDebateList({
    suggestSeats,
    query,
    onQueryChange,
}: {
    suggestSeats: boolean;
    query: string | null;
    onQueryChange: (query: string) => void;
}) {
    const searchOpen = query !== null;
    const [listOpen, setListOpen] = useState(false);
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
        if (window.innerWidth < 1024 && suggestSeats) {
            setListOpen(true);
        }
    }, [suggestSeats]);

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
        onQueryChange(query ?? "");
        setListOpen(true);
    };

    return {
        listOpen,
        setListOpen,
        openSearch,
        triggerRef,
        sheetCloseRef,
        searchRef,
    };
}
