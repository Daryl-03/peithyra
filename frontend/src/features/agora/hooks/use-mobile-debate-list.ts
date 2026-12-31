import { useEffect, useRef, useState } from "react";

// Keep this in sync with Tailwind's lg breakpoint.
const DESKTOP = "(min-width: 64rem)";

export function isAgoraDesktop() {
    return window.matchMedia(DESKTOP).matches;
}

export function useMobileDebateList({
    suggestSeats,
    onQueryChange,
}: {
    suggestSeats: boolean;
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
        if (suggestSeats && !isAgoraDesktop()) {
            setListOpen(true);
        }
    }, [suggestSeats]);

    useEffect(() => {
        if (!listOpen) return;
        const desktop = window.matchMedia(DESKTOP);
        const dismissOnDesktop = () => {
            // The desktop rail takes over the current tab and query.
            if (desktop.matches) setListOpen(false);
        };
        dismissOnDesktop();
        desktop.addEventListener("change", dismissOnDesktop);
        return () => desktop.removeEventListener("change", dismissOnDesktop);
    }, [listOpen]);

    function openList() {
        // The list can also be opened from the end of an archived debate.
        returnFocusRef.current =
            document.activeElement instanceof HTMLButtonElement
                ? document.activeElement
                : triggerRef.current;
        setListOpen(true);
    }

    function closeList() {
        onQueryChange(null);
        setListOpen(false);
    }

    function finalFocus() {
        if (isAgoraDesktop()) {
            return document.querySelector<HTMLElement>(
                '[data-ui="rail"] input[type="search"], [data-ui="rail"] [aria-selected="true"]',
            );
        }
        return returnFocusRef.current?.isConnected
            ? returnFocusRef.current
            : triggerRef.current;
    }

    return { listOpen, openList, closeList, triggerRef, backRef, finalFocus };
}
