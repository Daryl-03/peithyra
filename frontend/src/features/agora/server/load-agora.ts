import "server-only";

import { getTranslations } from "next-intl/server";
import { fetchDebate, getDebatesPage } from "@/features/debates/api/api";
import { toDebateSummary } from "@/features/debates/api/debate-mapper";
import { debateIdSchema } from "@/features/debates/model/debate-id";
import { mergeDebates, selectDebate } from "@/features/debates/model/feed";
import { ApiError } from "@/lib/apis/api-error";
import type { AgoraData } from "../model/agora-data";

const notices = {
    missing: "agora.requestedMissing",
    canceled: "agora.requestedCanceled",
    error: "agora.requestedError",
} as const;

// An unavailable debate must not prevent browsing the other debates.
async function readDetail(id: string) {
    try {
        const debate = await fetchDebate(id);
        return debate.status === "CANCELED" ? "canceled" : debate;
    } catch (error) {
        return error instanceof ApiError && error.status === 404
            ? "missing"
            : "error";
    }
}

export async function loadAgora(
    preferredId?: string | null,
): Promise<AgoraData> {
    const requested = debateIdSchema.safeParse(preferredId).data ?? null;
    // A direct link makes it possible to request the detail without waiting for the list.
    const pending = requested ? readDetail(requested) : null;
    const { feed: rows, total, nextPageIndex } = await getDebatesPage();
    const feed = mergeDebates([], rows);
    let selectedId: string | null =
        requested ?? selectDebate(feed, null)?.id ?? null;
    let notice: string | null = null;
    let selectedDebate: AgoraData["selectedDebate"] = null;

    // If the topic is gone, try at most one other debate.
    for (let attempt = 0; selectedId && attempt < 2; attempt++) {
        const result = await (attempt === 0 && pending
            ? pending
            : readDetail(selectedId));
        const index = feed.findIndex((debate) => debate.id === selectedId);
        if (typeof result !== "string") {
            const summary = toDebateSummary(result);
            if (index === -1) feed.unshift(summary);
            else feed[index] = summary;
            selectedDebate = result;
            break;
        }
        const t = await getTranslations();
        if (
            result === "error" &&
            index >= 0 &&
            feed[index].status !== "CANCELED"
        ) {
            selectedDebate = feed[index];
            notice = t("agora.detailError");
            break;
        }
        notice = t(notices[result]);
        if (index >= 0) feed.splice(index, 1);
        selectedId = selectDebate(feed, null)?.id ?? null;
    }

    return {
        debates: feed,
        requestedDebateId: requested,
        total,
        nextPageIndex,
        selectedDebate:
            selectedDebate ?? feed.find((row) => row.id === selectedId) ?? null,
        notice,
    };
}
