import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { getDebatesPage } from "@/features/debates/api/api";
import { consumeCreationIntent } from "@/features/debates/components/creation/debate-creation-intent";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { render } from "@/test/render";
import { FeaturedDebate } from "./featured-debate";

vi.mock("@/features/debates/api/api", () => ({
    getDebatesPage: vi.fn(),
}));

const live: DebateSummary = {
    id: "00000000-0000-4000-8000-000000000001",
    createdAt: "2026-12-01T10:00:00Z",
    proposition: "Les bibliothèques devraient ouvrir le dimanche.",
    status: "ONGOING",
    participants: [
        { id: "a", side: "FOR", username: "Maël" },
        { id: "b", side: "AGAINST", username: "Jeanne" },
    ],
};
const waiting: DebateSummary = {
    ...live,
    id: "00000000-0000-4000-8000-000000000002",
    participants: live.participants.slice(0, 1),
    status: "WAITING_FOR_OPPONENT",
};
const done: DebateSummary = {
    ...live,
    id: "00000000-0000-4000-8000-000000000003",
    status: "DONE",
};

async function show(...feed: DebateSummary[]) {
    vi.mocked(getDebatesPage).mockResolvedValueOnce({
        feed,
        total: feed.length,
        nextPageIndex: null,
    });
    render(await FeaturedDebate());
}
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

test("shows one direct link for the most recent complete pair", async () => {
    await show(
        done,
        waiting,
        { ...live, id: "older", createdAt: "2026-11-02T10:00:00Z" },
        live,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByText("Maël et Jeanne")).toBeTruthy();
    expect(
        screen.getByRole("link", { name: "Regarder" }).getAttribute("href"),
    ).toBe(`/fr/agora?debate=${live.id}`);
});

test("offers an open seat before an archive and keeps participation on the protected route", async () => {
    await show(done, waiting);
    expect(
        screen
            .getByRole("link", { name: "Rejoindre Maël" })
            .getAttribute("href"),
    ).toBe(`/fr/debates/${waiting.id}`);
});
test("links to a finished debate when there is no direct or seat", async () => {
    await show(done);
    expect(
        screen
            .getByRole("link", { name: "Voir le débat" })
            .getAttribute("href"),
    ).toBe(`/fr/agora?debate=${done.id}`);
});
test("offers a suggested topic without inventing a live debate", async () => {
    await show({ ...live, status: "CANCELED" });
    expect(screen.queryByText("En direct")).toBeNull();
    const link = screen.getByRole("link", { name: "Lancer ce débat" });
    expect(link.getAttribute("href")).toBe("/api/auth/login?lang=fr");
    expect(consumeCreationIntent()).toBeNull();
    document.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
    });
    fireEvent.click(link);
    expect(consumeCreationIntent()?.proposition).toBe(
        screen.getByRole("heading").textContent,
    );
});
test("distinguishes an unavailable service from an empty feed", async () => {
    vi.mocked(getDebatesPage).mockRejectedValueOnce(new Error("offline"));
    render(await FeaturedDebate());
    expect(
        screen
            .getByRole("link", { name: "Réessayer dans l’Agora" })
            .getAttribute("href"),
    ).toBe("/fr/agora");
    expect(screen.queryByText("Une idée pour commencer")).toBeNull();
});

test("a preparing pair is linked without suggesting the debate has started", async () => {
    await show({ ...live, status: "WAITING_FOR_READY" }, waiting, done);
    expect(screen.getByText("En préparation")).toBeTruthy();
    expect(screen.queryByText("En direct")).toBeNull();
    expect(
        screen
            .getByRole("link", { name: "Voir le débat" })
            .getAttribute("href"),
    ).toBe(`/fr/agora?debate=${live.id}`);
});
