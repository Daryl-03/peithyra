import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { render } from "@/test/render";
import type { DebateDetails } from "../../model/debate-details";
import { DebateProposal } from "./debate-proposal";

const { join, leave, refresh } = vi.hoisted(() => ({
    join: vi.fn(),
    leave: vi.fn(),
    refresh: vi.fn(),
}));
vi.mock("../../hooks/use-debate-events", () => ({
    useDebateEvents: () => false,
}));
vi.mock("../../actions/join-debate", () => ({ joinDebate: join }));
vi.mock("../../actions/leave-debate", () => ({ leaveDebate: leave }));
vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    useRouter: () => ({ refresh }),
    usePathname: () => "/fr/agora",
}));

const open: DebateDetails = {
    id: "00000000-0000-4000-8000-000000000001",
    proposition: "Les musées devraient être gratuits.",
    creatorId: "alice",
    description: "Le contexte.",
    createdAt: "2026-01-01",
    status: "WAITING_FOR_OPPONENT",
    format: { numberOfTurns: 4, turnTimeLimitSeconds: 90 },
    participants: [
        { id: "alice", username: "Alice", side: "FOR", isReady: false },
    ],
};

const pair: DebateDetails = {
    ...open,
    status: "WAITING_FOR_READY",
    participants: [
        ...open.participants,
        { id: "bob", username: "Bob", side: "AGAINST", isReady: true },
    ],
};

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.unstubAllGlobals();
});

test.each([
    ["FOR", "AGAINST", "contester"],
    ["AGAINST", "FOR", "défendre"],
] as const)("si le camp %s est pris, le clic propose uniquement %s", async (taken, side, verb) => {
    join.mockResolvedValue({ serverError: "Place déjà prise." });
    const debate = {
        ...open,
        participants: [{ ...open.participants[0], side: taken }],
    };
    render(<DebateProposal debate={debate} viewerId="bob" />);
    expect(screen.getByText("1 minute et 30 secondes")).toBeTruthy();
    expect(screen.getByText(new RegExp(verb))).toBeTruthy();
    const button = screen.getByRole("button", { name: "Rejoindre le débat" });
    fireEvent.click(button);
    expect(await screen.findByText("Place déjà prise.")).toBeTruthy();
    expect(join.mock.calls[0][0]).toEqual({ debateId: open.id, side });
    expect(button).toHaveProperty("disabled", false);
});

test("le créateur attend puis entre dans la salle sans confirmer sa présence", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json(pair));
    vi.stubGlobal("fetch", fetch);
    render(<DebateProposal debate={open} viewerId="alice" />);
    expect(screen.queryByText("Rejoindre le débat")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Actualiser" }));
    await screen.findByRole("link", { name: "Entrer dans la salle" });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
        `/api/agora/debates/${open.id}`,
        expect.anything(),
    );
    expect(refresh).not.toHaveBeenCalled();
    expect(
        screen
            .getByRole("link", { name: "Entrer dans la salle" })
            .getAttribute("href"),
    ).toBe(`/fr/debates/${pair.id}/live`);
    expect(screen.queryByText("Je suis prêt")).toBeNull();
    const quit = screen.getByRole("button", { name: "Quitter le débat" });
    await waitFor(() => expect(quit).toHaveProperty("disabled", false));
    fireEvent.click(quit);
    expect(
        screen.getByRole("button", { name: "Annuler le débat" }),
    ).toBeTruthy();
    expect(leave).not.toHaveBeenCalled();
    expect(join).not.toHaveBeenCalled();
});

test("un spectateur ne peut ni entrer dans la salle ni quitter le débat", () => {
    render(<DebateProposal debate={pair} viewerId="eve" />);
    expect(screen.getByText("Le débat se prépare")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
});

test.each([
    "ONGOING",
    "DONE",
] as const)("la fiche %s renvoie le participant vers son débat", (status) => {
    render(<DebateProposal debate={{ ...pair, status }} viewerId="bob" />);
    expect(screen.getByRole("link").getAttribute("href")).toBe(
        status === "ONGOING"
            ? `/fr/debates/${pair.id}/live`
            : `/fr/agora?debate=${pair.id}`,
    );
    expect(screen.queryByRole("button")).toBeNull();
});
