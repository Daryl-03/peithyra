import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { render } from "@/test/render";
import type { DebateDetails } from "../../model/debate-details";
import { DebateViewer } from "../viewer/debate-viewer";

const { ready, leave, refresh, listen } = vi.hoisted(() => ({
    ready: vi.fn(),
    leave: vi.fn(),
    refresh: vi.fn(),
    listen: vi.fn(),
}));
vi.mock("../../actions/set-ready", () => ({ setReadyAction: ready }));
vi.mock("../../actions/leave-debate", () => ({ leaveDebate: leave }));
vi.mock("next/navigation", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/navigation")>()),
    useRouter: () => ({ refresh }),
    usePathname: () => "/fr/agora",
}));
vi.mock("../../hooks/use-debate-events", () => ({ useDebateEvents: listen }));

const debate: DebateDetails = {
    id: "00000000-0000-4000-8000-000000000001",
    proposition: "La ville doit-elle rendre les transports gratuits ?",
    creatorId: "alice",
    description: "Un contexte.",
    createdAt: "2026-01-01",
    status: "WAITING_FOR_READY",
    format: { numberOfTurns: 4, turnTimeLimitSeconds: 90 },
    participants: [
        { id: "bob", username: "Bob", side: "AGAINST", isReady: false },
        { id: "alice", username: "Alice", side: "FOR", isReady: true },
    ],
};
const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
});

test("l’ordre des camps est stable et la durée vient du débat", () => {
    render(<DebateViewer details={debate} viewerId="bob" />);
    expect(
        screen
            .getByText("Alice")
            .compareDocumentPosition(screen.getByText("Bob")) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText(/1 minute et 30 secondes/)).toBeTruthy();
    expect(screen.getByText("Prêt")).toBeTruthy();
    expect(screen.getByText("En attente")).toBeTruthy();
    expect(
        screen
            .getByRole("link", { name: /retour à la proposition/ })
            .getAttribute("href"),
    ).toBe(`/fr/debates/${debate.id}`);
});

test("confirmer, recevoir une mise à jour et changer d’avis sans recharger la salle", async () => {
    listen.mockReturnValue(true);
    ready.mockResolvedValue({ data: { success: true } });
    render(<DebateViewer details={debate} viewerId="bob" />);
    click("Je suis prêt");
    expect(
        await screen.findByText("Vous êtes prêts tous les deux"),
    ).toBeTruthy();
    expect(screen.queryByText(/Début dans/)).toBeNull();
    expect(ready.mock.calls[0][0]).toEqual({
        debateId: debate.id,
        ready: true,
    });
    const [id, update] = listen.mock.lastCall ?? [];
    expect(id).toBe(debate.id);
    act(() =>
        update({
            type: "participant_ready_changed",
            debateId: id,
            participantId: "alice",
            isReady: false,
        }),
    );
    expect(screen.getByText("Ta présence est confirmée")).toBeTruthy();
    click("Je ne suis plus prêt");
    await screen.findByRole("button", { name: "Je suis prêt" });
    expect(ready.mock.calls[1][0]).toEqual({
        debateId: debate.id,
        ready: false,
    });
    expect(refresh).not.toHaveBeenCalled();
});

test("un refus conserve l’état précédent et autorise une nouvelle tentative", async () => {
    ready.mockResolvedValueOnce({ serverError: "Échec de la confirmation." });
    render(<DebateViewer details={debate} viewerId="bob" />);
    click("Je suis prêt");
    expect(await screen.findByText("Échec de la confirmation.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Je suis prêt" })).toHaveProperty(
        "disabled",
        false,
    );
    expect(refresh).not.toHaveBeenCalled();
});

test("un spectateur ne peut ni confirmer ni quitter le débat", () => {
    render(<DebateViewer details={debate} viewerId="eve" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Le débat se prépare")).toBeTruthy();
});

test("le créateur doit confirmer l’annulation du débat", async () => {
    leave.mockResolvedValue({ serverError: "Impossible de quitter." });
    render(<DebateViewer details={debate} viewerId="alice" />);
    click("Quitter le débat");
    expect(screen.getByText(/annulé pour vous deux/)).toBeTruthy();
    click("Rester");
    expect(leave).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    click("Quitter le débat");
    click("Annuler le débat");
    expect(await screen.findByText("Impossible de quitter.")).toBeTruthy();
    expect(leave.mock.calls[0][0]).toEqual({ debateId: debate.id });
});

test("une nouvelle fiche serveur actualise les confirmations", () => {
    const { rerender } = render(
        <DebateViewer details={debate} viewerId="bob" />,
    );
    rerender(
        <DebateViewer
            details={{
                ...debate,
                participants: debate.participants.map((person) => ({
                    ...person,
                    isReady: true,
                })),
            }}
            viewerId="bob"
        />,
    );
    expect(screen.getByText("Vous êtes prêts tous les deux")).toBeTruthy();
});

test("le compte à rebours verrouille la salle, puis le même fil suit la parole jusqu’à la fin", async () => {
    vi.useFakeTimers();
    const fetch = vi
        .fn()
        .mockImplementation(async () =>
            Response.json({ messages: [], nextCursor: null }),
        );
    vi.stubGlobal("fetch", fetch);
    try {
        render(<DebateViewer details={debate} viewerId="bob" />);
        const [debateId, update] = listen.mock.lastCall ?? [];
        const first = {
            type: "active_turn_changed",
            debateId,
            turnNumber: 1,
            interventionNumber: 1,
            startedAt: new Date(Date.now() + 5000).toISOString(),
        };
        act(() => update(first));
        expect(screen.getByText("Début dans 5 secondes")).toBeTruthy();
        expect(
            screen.queryByRole("button", { name: /prêt|Quitter le débat/ }),
        ).toBeNull();
        await act(() => vi.advanceTimersByTimeAsync(5010));
        expect(screen.getByText("Alice a la parole")).toBeTruthy();
        expect(screen.queryByRole("textbox")).toBeNull();
        expect(screen.getByRole("timer").textContent).toBe("01:30");
        const message = {
            type: "message_sent",
            debateId,
            messageId: "msg",
            userId: "alice",
            createdAt: new Date().toISOString(),
            content: "Premier argument",
        };
        act(() => {
            update(message);
            update({
                ...first,
                interventionNumber: 2,
                startedAt: new Date().toISOString(),
            });
            update(first);
            update(message);
        });
        expect(screen.getByRole("textbox")).toBeTruthy();
        expect(screen.getByText(message.content)).toBeTruthy();
        act(() =>
            update({
                type: "debate_status_changed",
                debateId,
                newStatus: "DONE",
                changedAt: new Date().toISOString(),
            }),
        );
        expect(screen.queryByRole("timer")).toBeNull();
        expect(screen.queryByRole("textbox")).toBeNull();
        expect(
            screen.getByRole("heading", { name: /Le débat est terminé/ }),
        ).toBeTruthy();
        expect(
            screen.getByText("Merci d’avoir débattu avec Alice."),
        ).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Retour à l’agora" }),
        ).toBeTruthy();
        expect(screen.getByText(message.content)).toBeTruthy();
        expect(listen.mock.lastCall?.[0]).toBeNull();
    } finally {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    }
});

test("une fin suivie en spectateur remercie les deux participants, une archive ne rejoue pas la scène", () => {
    const live: DebateDetails = { ...debate, status: "ONGOING" };
    const screenLive = render(<DebateViewer details={live} />);
    const [, update] = listen.mock.lastCall ?? [];
    act(() =>
        update({
            type: "debate_status_changed",
            debateId: debate.id,
            newStatus: "DONE",
            changedAt: new Date().toISOString(),
        }),
    );
    expect(
        screen.getByText("Merci d’avoir suivi l’échange entre Alice et Bob."),
    ).toBeTruthy();
    expect(screen.getByText("4 tours")).toBeTruthy();
    expect(
        screen.getByRole("button", { name: "Voir les autres débats" }),
    ).toBeTruthy();
    screenLive.unmount();
    render(<DebateViewer details={{ ...debate, status: "DONE" }} />);
    expect(
        screen.queryByRole("heading", { name: /Le débat est terminé/ }),
    ).toBeNull();
    expect(screen.getByText("Fin du débat")).toBeTruthy();
});
