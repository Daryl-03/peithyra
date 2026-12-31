import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function useMobileDebateList({
    suggestSeats,
    searchOpen,
    onQueryChange,
}: {
    suggestSeats: boolean;
    searchOpen: boolean;
    onQueryChange: (query: string | null) => void;
}) {
    const [listOpen, setListOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const backRef = useRef<HTMLButtonElement>(null);
    const returnFocusRef = useRef<HTMLButtonElement | null>(null);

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
            // The list can also be opened from the end of an archived debate.
            returnFocusRef.current =
                document.activeElement instanceof HTMLButtonElement
                    ? document.activeElement
                    : triggerRef.current;
            backRef.current?.focus({ preventScroll: true });
        } else if (returnFocusRef.current) {
            const trigger = returnFocusRef.current.isConnected
                ? returnFocusRef.current
                : triggerRef.current;
            trigger?.focus({ preventScroll: true });
            returnFocusRef.current = null;
        }
    }, [listOpen]);

    useEffect(() => {
        if (!listOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            if (searchOpen) onQueryChange(null);
            else setListOpen(false);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [listOpen, searchOpen, onQueryChange]);

    function closeList() {
        onQueryChange(null);
        setListOpen(false);
    }

    return {
        listOpen,
        openList: () => setListOpen(true),
        closeList,
        triggerRef,
        backRef,
    };
}
