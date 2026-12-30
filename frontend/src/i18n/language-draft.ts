"use client";

import { useLocale } from "next-intl";
import { useEffectEvent, useLayoutEffect } from "react";
import type { Locale } from "./routing";

let generation = 0;
let pending: { to: Locale; drafts: Map<string, unknown> } | undefined;

// Only an explicit language switch transfers drafts. They never leave this
// document. Expire unclaimed data if the destination cannot render the form.
export function beginLanguageChange(to: Locale) {
    const id = ++generation;
    pending = { to, drafts: new Map() };
    window.setTimeout(() => {
        if (generation === id) pending = undefined;
    }, 30_000);
}

export function useLanguageDraft<T>(
    key: string,
    read: () => T,
    restore: (value: T) => void,
) {
    const locale = useLocale();
    const snapshot = useEffectEvent(read);
    const apply = useEffectEvent(restore);

    useLayoutEffect(() => {
        const mounted = generation;
        if (pending?.to === locale && pending.drafts.has(key)) {
            const value = pending.drafts.get(key) as T;
            pending.drafts.delete(key);
            apply(value);
        }

        // Only transfer a form that was mounted when the switch started.
        // Reading at unmount includes edits and sends during navigation.
        return () => {
            if (mounted !== generation && pending && pending.to !== locale)
                pending.drafts.set(key, snapshot());
        };
    }, [key, locale]);
}
