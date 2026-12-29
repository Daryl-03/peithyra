import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "@/test/render";
import { MessageComposer } from "./message-composer";

const { sendMessage, endTurn } = vi.hoisted(() => ({
    sendMessage: vi.fn(),
    endTurn: vi.fn(),
}));
vi.mock("../../actions/live-debate", () => ({ sendMessage, endTurn }));

function setup() {
    const turn = {
        turnNumber: 2,
        interventionNumber: 2,
        startedAt: new Date().toISOString(),
    };
    const onHandover = vi.fn();
    const onSent = vi.fn();
    const view = render(
        <MessageComposer
            debateId="id"
            turn={turn}
            deadline={Date.now() + 1000}
            offset={0}
            expired={false}
            onSent={onSent}
            onHandover={onHandover}
        />,
    );
    return {
        ...view,
        onHandover,
        onSent,
        write: (value: string) =>
            fireEvent.change(screen.getByRole("textbox"), {
                target: { value },
            }),
        pass: screen.getByRole("button", { name: "Passer la parole" }),
        send: screen.getByRole("button", { name: "Envoyer" }),
    };
}
beforeEach(() => {
    vi.useFakeTimers();
    sendMessage.mockResolvedValue({ data: { success: true } });
    endTurn.mockResolvedValue({ data: { success: true } });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.resetAllMocks();
});

test("un brouillon bloque le passage de parole puis part une seule fois à zéro", async () => {
    const { write, pass, onSent } = setup();
    write("  dernière réponse  ");
    expect(pass).toHaveProperty("disabled", true);
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(sendMessage).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
        debateId: "id",
        content: "dernière réponse",
    });
    expect(onSent).toHaveBeenCalledTimes(1);
});

test("plusieurs messages peuvent partir dans la même intervention, puis le passage identifie ce tour", async () => {
    const { write, pass, send, onHandover } = setup();
    for (const text of ["Un", "Deux"]) {
        write(text);
        await act(async () => {
            fireEvent.click(send);
        });
    }
    await act(async () => {
        fireEvent.click(pass);
    });
    expect(endTurn).toHaveBeenCalledExactlyOnceWith({
        debateId: "id",
        turnNumber: 2,
        interventionNumber: 2,
    });
    expect(onHandover).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(sendMessage).toHaveBeenCalledTimes(2);
});

test("une requête manuelle encore en vol à zéro ne part pas en double", async () => {
    sendMessage.mockReturnValue(new Promise(() => {}));
    const { write, send } = setup();
    write("Réponse");
    fireEvent.click(send);
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});

test("un onglet réveillé après la fenêtre de grâce ne renvoie pas son brouillon", async () => {
    const { write } = setup();
    write("Réponse");
    vi.setSystemTime(Date.now() + 3000);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(sendMessage).not.toHaveBeenCalled();
});

test("une tentative manuelle non confirmée n’est pas répétée à l’échéance", async () => {
    sendMessage.mockRejectedValueOnce(new Error("network"));
    const { write, send } = setup();
    write("Message");
    await act(async () => {
        fireEvent.click(send);
    });
    expect(screen.getByRole("alert").textContent).toContain("non confirmé");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(sendMessage).toHaveBeenCalledTimes(1);
});
