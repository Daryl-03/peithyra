import { useLocale } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { reportReadFailure } from "@/features/debates/api/read-diagnostics";
import type { DebateDetails } from "@/features/debates/model/debate-details";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { getPathname } from "@/i18n/navigation";
import type { AgoraData } from "../model/agora-data";

type Selection =
    | { status: "loading" | "error" | "missing"; id: string; details?: never }
    | { status: "ready"; id: string; details: DebateDetails };

export function useDebateSelection(
    initialData: AgoraData,
    onResult: (id: string, debate: DebateDetails | null) => void,
) {
    const locale = useLocale();
    const initial = initialData.selectedDebate;
    const [selection, setSelection] = useState<Selection | null>(null);
    const pending = useRef<AbortController | null>(null);
    const selectedId = selection?.id ?? initial?.id ?? null;
    const initialDetails = initial && "format" in initial ? initial : null;
    const failed = selection
        ? selection.status === "error"
        : initial && !initialDetails;

    async function load(id: string) {
        pending.current?.abort();
        const controller = new AbortController();
        pending.current = controller;
        const { signal } = controller;
        setSelection({ status: "loading", id });
        let response: Response | undefined;
        try {
            response = await fetch(
                `/api/agora/debates/${encodeURIComponent(id)}`,
                { signal },
            );
            if (signal.aborted) return;
            if (response.status === 404 || response.status === 410) {
                onResult(id, null);
                setSelection({ status: "missing", id });
                return;
            }
            if (!response.ok) throw new Error("Debate unavailable");
            const detail: DebateDetails = await response.json();
            if (signal.aborted) return;
            if (detail.id !== id) throw new Error("Unexpected debate");
            onResult(id, detail);
            setSelection({ status: "ready", id, details: detail });
        } catch {
            if (signal.aborted) return;
            reportReadFailure("selection", id, response);
            setSelection({ status: "error", id });
        }
    }

    function select(id: string) {
        if (id === selectedId) return;
        const url = new URL(window.location.href);
        url.searchParams.set("debate", id);
        // Keep the server-rendered list mounted when only the selection changes.
        window.history.pushState(null, "", url);
        void load(id);
    }

    const restore = useEffectEvent(() => {
        if (
            window.location.pathname !== getPathname({ locale, href: "/agora" })
        )
            return;
        const requested = new URLSearchParams(window.location.search).get(
            "debate",
        );
        const parsed = debateIdSchema.safeParse(requested).data;
        const id =
            !parsed || parsed === initialData.requestedDebateId
                ? initial?.id
                : parsed;
        if (id && id !== selectedId) void load(id);
    });

    useEffect(() => {
        // Next may remount cached server data after navigating away from the Agora.
        // In that case the popstate event already fired before this listener existed.
        restore();
        const onPopState = () => restore();
        window.addEventListener("popstate", onPopState);
        return () => {
            window.removeEventListener("popstate", onPopState);
            pending.current?.abort();
        };
    }, []);

    return {
        selectedId,
        select,
        update: (next: DebateDetails) => {
            if (next.id !== selectedId) return;
            const missing = next.status === "CANCELED";
            onResult(next.id, missing ? null : next);
            if (missing) setSelection({ status: "missing", id: next.id });
        },
        details: selection ? (selection.details ?? null) : initialDetails,
        loading: selection?.status === "loading",
        missing: selection?.status === "missing",
        notice: selection ? null : initialData.notice,
        retry: selectedId && failed ? () => void load(selectedId) : null,
    };
}
