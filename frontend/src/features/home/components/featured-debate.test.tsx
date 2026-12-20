import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { readPublicFeed } from "@/features/debates/api/public-feed";
import type { DebateSummary } from "@/features/debates/model/debate-summary";
import { FeaturedDebate } from "./featured-debate";

vi.mock("@/features/debates/api/public-feed", () => ({
    readPublicFeed: vi.fn(),
}));
vi.mock("@kinde-oss/kinde-auth-nextjs/components", () => ({
    LoginLink: ({
        children,
        postLoginRedirectURL,
    }: {
        children: ReactNode;
        postLoginRedirectURL: string;
    }) => <a href={postLoginRedirectURL}>{children}</a>,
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
    vi.mocked(readPublicFeed).mockResolvedValueOnce({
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
    ).toBe(`/agora?debate=${live.id}`);
});

test("offers an open seat before an archive and keeps participation on the protected route", async () => {
    await show(done, waiting);
    expect(
        screen
            .getByRole("link", { name: "Rejoindre Maël" })
            .getAttribute("href"),
    ).toBe(`/debates/${waiting.id}`);
});
test("links to a finished debate when there is no direct or seat", async () => {
    await show(done);
    expect(
        screen
            .getByRole("link", { name: "Voir le débat" })
            .getAttribute("href"),
    ).toBe(`/agora?debate=${done.id}`);
});
test("offers a suggested topic without inventing a live debate", async () => {
    await show({ ...live, status: "CANCELED" });
    expect(screen.queryByText("En direct")).toBeNull();
    expect(
        screen
            .getByRole("link", { name: "Lancer ce débat" })
            .getAttribute("href"),
    ).toBe("/agora?create=musees");
});
test("distinguishes an unavailable service from an empty feed", async () => {
    vi.mocked(readPublicFeed).mockRejectedValueOnce(new Error("offline"));
    render(await FeaturedDebate());
    expect(
        screen
            .getByRole("link", { name: "Réessayer dans l’Agora" })
            .getAttribute("href"),
    ).toBe("/agora");
    expect(screen.queryByText("Une idée pour commencer")).toBeNull();
});
