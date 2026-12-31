import { useEffect, useLayoutEffect, useRef, useState } from "react";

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
    const openedFromSearch = useRef(false);

    const searchTriggerRef = useRef<HTMLButtonElement>(null);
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

    useLayoutEffect(() => {
        if (listOpen) {
            if (openedFromSearch.current && searchOpen) {
                searchRef.current?.focus({ preventScroll: true });
            } else {
                sheetCloseRef.current?.focus({ preventScroll: true });
            }
        } else if (sheetWasOpenRef.current) {
            const trigger = openedFromSearch.current
                ? searchTriggerRef
                : triggerRef;
            trigger.current?.focus({ preventScroll: true });
            openedFromSearch.current = false;
        }
        sheetWasOpenRef.current = listOpen;
    }, [listOpen, searchOpen]);

    useEffect(() => {
        if (!listOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            setListOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [listOpen]);

    const openSearch = () => {
        openedFromSearch.current = true;
        if (searchRef.current) {
            searchRef.current.focus({ preventScroll: true });
            return;
        }
        onQueryChange(query ?? "");
        setListOpen(true);
    };

    return {
        listOpen,
        setListOpen,
        openSearch,
        triggerRef,
        searchTriggerRef,
        sheetCloseRef,
        searchRef,
    };
}
